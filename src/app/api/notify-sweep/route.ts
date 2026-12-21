// @ts-nocheck
import { NextResponse } from "next/server";
import { sweepAssignmentNotifications } from "@/lib/assignment-notify";
import { db } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-session";
async function diag() {
  function mask(s) {
    var t = String(s || "");
    if (t.length <= 4) return t ? "\u2022\u2022" : "";
    return t.slice(0, 3) + "\u2022\u2022\u2022" + t.slice(-2);
  }
  var out = { ok: true, at: (/* @__PURE__ */ new Date()).toISOString(), dbUrl: (process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "file").indexOf("libsql://") === 0 ? "turso" : "file" };
  try {
    var tables = {};
    var want = ["parent_notifications", "Notification", "NotifySweepLog", "ParentPushSubscription", "Parent", "ParentStudent", "Student"];
    for (var i = 0; i < want.length; i++) {
      var tname = want[i];
      try {
        var cols = await db.$queryRawUnsafe("PRAGMA table_info(" + tname + ")");
        cols = cols || [];
        if (!cols.length) {
          tables[tname] = { exists: false };
          continue;
        }
        var cnt = await db.$queryRawUnsafe("SELECT COUNT(*) as c FROM " + tname);
        tables[tname] = { exists: true, cols: cols.map(function(c) {
          return String(c.name);
        }), count: Number(cnt[0] && cnt[0].c || 0) };
      } catch (e) {
        tables[tname] = { exists: false, err: String(e && e.message || e).slice(0, 120) };
      }
    }
    out.tables = tables;
    try {
      var st = await db.$queryRawUnsafe("SELECT id, name, parentPhone, grade FROM Student WHERE status IN ('approved','paid') ORDER BY createdAt DESC LIMIT 5");
      out.students = (st || []).map(function(r) {
        return { id: mask(r.id), name: String(r.name || "").slice(0, 10), parentPhone: mask(r.parentPhone), grade: String(r.grade || "") };
      });
    } catch (e) {
      out.students = { err: String(e && e.message || e).slice(0, 120) };
    }
    try {
      var pr = await db.$queryRawUnsafe("SELECT id, phone, studentId FROM Parent ORDER BY createdAt DESC LIMIT 5");
      out.parents = (pr || []).map(function(r) {
        return { id: mask(r.id), phone: mask(r.phone), studentId: mask(r.studentId) };
      });
    } catch (e) {
      out.parents = { err: String(e && e.message || e).slice(0, 120) };
    }
    try {
      var su = await db.$queryRawUnsafe("SELECT parentId, endpoint FROM ParentPushSubscription LIMIT 5");
      out.pushSubs = (su || []).map(function(r) {
        return { parentId: mask(r.parentId), endpoint: String(r.endpoint || "").slice(0, 40) };
      });
    } catch (e) {
      out.pushSubs = { err: String(e && e.message || e).slice(0, 120) };
    }
    try {
      var pn = await db.$queryRawUnsafe("SELECT parent_id, student_name, message, created_at FROM parent_notifications ORDER BY id DESC LIMIT 5");
      out.recentParentNotifs = (pn || []).map(function(r) {
        return { parentId: mask(r.parent_id), student: String(r.student_name || "").slice(0, 10), msg: String(r.message || "").slice(0, 50).replace(/\n/g, " | "), at: String(r.created_at || "") };
      });
    } catch (e) {
      out.recentParentNotifs = { err: String(e && e.message || e).slice(0, 120) };
    }
    try {
      var ex = await db.$queryRawUnsafe("SELECT COUNT(*) as c FROM Exam WHERE createdAt >= datetime('now','-14 days')");
      var hw = await db.$queryRawUnsafe("SELECT COUNT(*) as c FROM Homework WHERE createdAt >= datetime('now','-14 days')");
      out.recentAssignments = { exams14d: Number(ex[0] && ex[0].c || 0), homework14d: Number(hw[0] && hw[0].c || 0) };
    } catch (e) {
      out.recentAssignments = { err: String(e && e.message || e).slice(0, 120) };
    }
  } catch (e) {
    out.ok = false;
    out.err = String(e && e.message || e).slice(0, 200);
  }
  return NextResponse.json(out);
}
export async function GET(request) {
  /* (و150 التحصين) بوابة الأدمن — العملية دي إدارية: من غير جلسة أدمن حقيقية (كوكي موقّع) مرفوضة فورًا */
  try {
    var _aidAdmin = await verifyAdminRequest();
    if (!_aidAdmin) return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  } catch (_eGate) {
    return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  }
  try {
    var url = new URL(request.url);
    if (url.searchParams.get("diag") === "1") {
      var adminDiag = await verifyAdminRequest();
      if (!adminDiag) {
        return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u2014 \u062A\u0633\u062C\u064A\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0623\u062F\u0645\u0646 \u0645\u0637\u0644\u0648\u0628" }, { status: 401 });
      }
      return diag();
    }
    var force = url.searchParams.get("force") === "1";
    var stats = await sweepAssignmentNotifications({ force });
    return NextResponse.json({ ok: true, sweptAt: (/* @__PURE__ */ new Date()).toISOString(), ...stats });
  } catch (e) {
    console.error("[notify-sweep] error:", e);
    return NextResponse.json({ ok: false, error: "sweep failed" }, { status: 500 });
  }
}
export async function POST(request) {
  /* (و150 التحصين) بوابة الأدمن — العملية دي إدارية: من غير جلسة أدمن حقيقية (كوكي موقّع) مرفوضة فورًا */
  try {
    var _aidAdmin = await verifyAdminRequest();
    if (!_aidAdmin) return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  } catch (_eGate) {
    return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  }
  return GET(request);
}
