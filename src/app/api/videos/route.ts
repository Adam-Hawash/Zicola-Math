import { NextResponse } from "next/server";
import { notifyStudents } from "@/lib/notify";
import { notifyParentsOfNewContent } from "@/lib/parent-notify";
import { gradeWhere, storeGrade } from "@/lib/grade-names";
import { db, safeWrite } from "@/lib/db";
import { isAdmin, getStudentAnyStatus, safeThumb, getYouTubeId, mediaIdFromPath, ensureVideoTable } from "@/lib/video-guard";
export const dynamic = "force-dynamic";
function isDirectMedia(u) {
  if (!u) return false;
  const s = String(u).trim();
  if (!/^https?:\/\//i.test(s) && !s.startsWith("/")) return false;
  return /\.(mp4|webm|m3u8|mov|ogg|ogv)(\?.*)?$/i.test(s);
}
function stripVideo(v) {
  const kind = getYouTubeId(v.url || "") ? "youtube" : mediaIdFromPath(v.filePath || "") ? "file" : isDirectMedia(v.url) ? "file" : v.url ? "link" : "none";
  return { ...v, url: "", filePath: "", kind, thumb: safeThumb(v) };
}
export async function GET(request) {
  try {
    await ensureVideoTable();
    const { searchParams } = new URL(request.url);
    const grade = searchParams.get("grade");
    const keyword = searchParams.get("keyword");
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");
    const adminId = searchParams.get("adminId");
    const studentId = searchParams.get("studentId");
    const admin = await isAdmin(adminId);
    const studentIdSent = Boolean(String(studentId || "").trim());
    const student = admin ? null : await getStudentAnyStatus(studentId);
    if (studentIdSent && !admin && !student) {
      console.warn("[videos] studentId=" + String(studentId).slice(0, 10) + "\u2026 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0627\u0644\u0642\u0627\u0639\u062F\u0629 \u2014 \u0627\u0644\u0639\u0631\u0636 \u0645\u0627\u0634\u064A \u0628\u0634\u062E\u0635\u064A\u0629 \u0637\u0627\u0644\u0628 \u0628\u0644\u0627 \u0623\u064A \u0625\u062E\u0641\u0627\u0621 (\u064810: \u0643\u0644 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0644\u0643\u0644 \u0627\u0644\u0637\u0644\u0627\u0628)");
    }
    const studentContext = Boolean(admin || student || studentIdSent);
    const where = {};
    if (grade) where.grade = gradeWhere(grade);
    if (keyword) {
      where.OR = [
        { title: { contains: keyword } }
      ];
    }
    if (!admin && !studentContext) {
      where.price = 0;
      if (!studentId) {
        where.AND = [
          { title: { not: { contains: "private" } } },
          { title: { not: { contains: "\u0628\u0631\u0627\u064A\u0641\u062A" } } },
          { title: { not: { contains: "\u0628\u0631\u064A\u0641\u062A" } } }
        ];
      }
    }
    const [videos, total] = await Promise.all([
      db.video.findMany({
        where,
        /* (2026-ص) الترتيب اليدوي أولاً (لو المستر رتب الدروس ب▲▼)، وبعدها
           السلوك القديم زي ما هو: الأحدث أولًا. */
        orderBy: [{ sortIndex: "asc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      db.video.count({ where })
    ]);
    let visibleVideos = videos;
    if (!admin && student) {
      try {
        var schedRows = await db.$queryRawUnsafe("SELECT videoId, groupId, unlockAt FROM VideoGroupSchedule");
        if (schedRows && schedRows.length > 0) {
          var plansByVideo = {};
          for (var ri = 0; ri < schedRows.length; ri++) {
            var row = schedRows[ri];
            var vid = String(row.videoId || "");
            if (!plansByVideo[vid]) plansByVideo[vid] = [];
            plansByVideo[vid].push({ groupId: String(row.groupId || ""), unlockAt: row.unlockAt || null });
          }
          var myGroup = String(student.groupId || "");
          var nowMs = Date.now();
          visibleVideos = visibleVideos.filter(function(v) {
            var plans = plansByVideo[v.id];
            if (!plans || plans.length === 0) return true;
            if (!myGroup) return false;
            for (var pi = 0; pi < plans.length; pi++) {
              if (plans[pi].groupId !== myGroup) continue;
              if (!plans[pi].unlockAt) return true;
              var t = new Date(plans[pi].unlockAt).getTime();
              if (isNaN(t)) return true;
              if (nowMs >= t) return true;
              return false;
            }
            return false;
          });
        }
      } catch (gErr) {
        console.error("Videos group-schedule filter error:", gErr);
      }
    }
    try {
      const missingDur = visibleVideos.filter(function(v) {
        return !v.durationSec;
      }).map(function(v) {
        return v.id;
      });
      if (missingDur.length > 0) {
        const progs = await db.videoProgress.findMany({
          where: { videoId: { in: missingDur }, totalSeconds: { gt: 9, lt: 36e3 } },
          select: { videoId: true, totalSeconds: true }
        });
        const bestDur = {};
        for (const p of progs) {
          const s = Math.round(Number(p.totalSeconds) || 0);
          if (s > (bestDur[p.videoId] || 0)) bestDur[p.videoId] = s;
        }
        const durIds = Object.keys(bestDur);
        if (durIds.length > 0) {
          await Promise.all(durIds.map(function(id) {
            return db.video.updateMany({ where: { id, durationSec: { lt: bestDur[id] } }, data: { durationSec: bestDur[id] } }).catch(function() {
            });
          }));
          for (const v of visibleVideos) {
            if (bestDur[v.id]) v.durationSec = bestDur[v.id];
          }
        }
      }
    } catch (durErr) {
      console.error("Videos duration backfill error:", durErr);
    }
    const safeVideos = admin ? visibleVideos : visibleVideos.map(stripVideo);
    return NextResponse.json({
      videos: safeVideos,
      total: admin ? total : visibleVideos.length,
      page,
      pageSize,
      totalPages: Math.ceil((admin ? total : visibleVideos.length) / pageSize),
      /* (و10) تشخيص صريح بشخصية العارض — عشان أي بلاغ جاي يتبص عليه فورًا:
         admin = لوحة الأدمن / student = طالب بالجلسة أو حتى بجلسة مرفوتة
         (العرض كامل بلا إخفاء) / guest = زائر حقيقي من غير studentId */
      viewerMode: admin ? "admin" : student || studentIdSent ? "student" : "guest"
    });
  } catch (error) {
    console.error("Videos fetch error:", error);
    return NextResponse.json({ error: "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0645\u0627 \u0642\u062F\u0631\u062A\u0634 \u062A\u062A\u062D\u0645\u0644 \u2014 \u0627\u0644\u0633\u0628\u0628 \u0627\u0644\u062A\u0642\u0646\u064A: " + String(error && error.message || error).slice(0, 160) }, { status: 500 });
  }
}
export async function POST(request) {
  const errOut = (msg, status = 500) => NextResponse.json({ error: msg }, { status });
  try {
    const body = await request.json();
    const { title, url, grade, filePath, fileType, thumbnail, price, adminId } = body;
    if (!await isAdmin(adminId)) {
      return errOut("\u0645\u0633\u0645\u0648\u062D \u0644\u0644\u0623\u062F\u0645\u0646 \u0628\u0633 \u2014 \u0633\u062C\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0646 \u0627\u0644\u0623\u0648\u0644", 401);
    }
    if (!title || !String(title).trim()) {
      return errOut("\u0644\u0627\u0632\u0645 \u062A\u0643\u062A\u0628 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u062F\u0631\u0633 \u0627\u0644\u0623\u0648\u0644", 400);
    }
    if (!grade) {
      return errOut("\u0644\u0627\u0632\u0645 \u062A\u062E\u062A\u0627\u0631 \u0627\u0644\u0635\u0641 \u0627\u0644\u062F\u0631\u0627\u0633\u064A \u0627\u0644\u0623\u0648\u0644", 400);
    }
    const finalUrl = String(url || "").trim();
    if (!finalUrl && !filePath) {
      return errOut("\u0644\u0627\u0632\u0645 \u0644\u064A\u0646\u0643 \u0641\u064A\u062F\u064A\u0648 (\u064A\u0648\u062A\u064A\u0648\u0628 \u0623\u0648 \u0623\u064A \u0645\u0648\u0642\u0639) \u0623\u0648 \u0645\u0644\u0641 \u0641\u064A\u062F\u064A\u0648 \u0645\u0631\u0641\u0648\u0639 \u2014 \u062F\u0648\u0633 \u0648\u0627\u062D\u062F\u0629 \u0645\u0646\u0647\u0645 \u0627\u0644\u0623\u0648\u0644", 400);
    }
    let finalGroupKey = String(body.groupKey || "").trim().slice(0, 80);
    let isMulti = false;
    if (!finalGroupKey && body.isMulti) {
      finalGroupKey = "les_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      isMulti = true;
    }
    let finalOrder = 0;
    if (finalGroupKey) {
      const aggOrder = await db.video.aggregate({ _max: { orderIndex: true }, where: { groupKey: finalGroupKey } });
      const maxOrder = Number(aggOrder._max && aggOrder._max.orderIndex || 0);
      finalOrder = maxOrder + 1;
    }
    let newSortIndex = 0;
    try {
      let inherited = false;
      if (finalGroupKey && !isMulti) {
        const grpPart = await db.video.findFirst({
          where: { groupKey: finalGroupKey },
          orderBy: { sortIndex: "asc" },
          select: { sortIndex: true }
        });
        if (grpPart && Number(grpPart.sortIndex) !== 0) {
          newSortIndex = Number(grpPart.sortIndex) || 0;
          inherited = true;
        }
      }
      if (!inherited) {
        const agg = await db.video.aggregate({ _min: { sortIndex: true }, where: { grade: String(grade) } });
        const minSort = Number(agg._min && agg._min.sortIndex || 0);
        newSortIndex = minSort - 1;
      }
    } catch {
    }
    let finalThumb = String(thumbnail || "").trim();
    if (!finalThumb) {
      const ytId = getYouTubeId(finalUrl);
      if (ytId) finalThumb = "https://i.ytimg.com/vi/" + ytId + "/hqdefault.jpg";
    }
    await ensureVideoTable();
    let video = null;
    try {
      video = await safeWrite(function() {
        return db.video.create({
          data: {
            title: String(title).trim(),
            url: finalUrl,
            grade: storeGrade(grade),
            filePath: filePath || "",
            fileType: fileType || "",
            thumbnail: finalThumb,
            price: Number(price) || 0,
            groupKey: finalGroupKey,
            orderIndex: finalOrder,
            sortIndex: newSortIndex
          }
        });
      });
    } catch (createErr) {
      const code = String(createErr && createErr.code ? createErr.code : "");
      const raw = String(createErr && createErr.message || createErr || "");
      console.error("Video create error:", raw);
      if (code === "P2021") {
        return errOut("\u062C\u062F\u0648\u0644 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0645\u0634 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u2014 \u062F\u0648\u0633 \u062D\u0641\u0638 \u062A\u0627\u0646\u064A \u0628\u0639\u062F \u062B\u0627\u0646\u064A\u0629 (\u0627\u0644\u062A\u0631\u0645\u064A\u0645 \u0627\u0644\u0623\u0648\u062A\u0648\u0645\u0627\u062A\u064A\u0643 \u0647\u064A\u0634\u062A\u063A\u0644)\u060C \u0648\u0644\u0648 \u0641\u0636\u0644\u062A \u0627\u0644\u0645\u0634\u0643\u0644\u0629 \u0643\u0644\u0645\u0646\u064A", 500);
      }
      if (code === "P2022" || raw.indexOf("no such column") !== -1) {
        return errOut("\u0641\u064A \u0639\u0645\u0648\u062F \u0646\u0627\u0642\u0635 \u0641\u064A \u062C\u062F\u0648\u0644 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0628\u0627\u0644\u0642\u0627\u0639\u062F\u0629 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A \u0628\u0639\u062F \u062B\u0627\u0646\u064A\u0629 (\u0627\u0644\u062A\u0631\u0645\u064A\u0645 \u0627\u0644\u0623\u0648\u062A\u0648\u0645\u0627\u062A\u064A\u0643 \u0628\u064A\u062A\u0643\u0641\u0644)\u060C \u0648\u0644\u0648 \u0641\u0636\u0644\u062A \u0627\u0644\u0645\u0634\u0643\u0644\u0629 \u0643\u0644\u0645\u0646\u064A", 500);
      }
      if (raw.indexOf("database is locked") !== -1 || raw.indexOf("SQLITE_BUSY") !== -1) {
        return errOut("\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0643\u0627\u0646\u062A \u0645\u0634\u063A\u0648\u0644\u0629 \u0644\u062D\u0638\u0629 \u0627\u0644\u062D\u0641\u0638 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A \u0643\u0627\u0645 \u062B\u0627\u0646\u064A\u0629 \u0648\u0647\u062A\u0646\u062C\u062D", 503);
      }
      return errOut("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0645\u0627 \u0627\u062A\u0636\u0627\u0641\u0634 \u2014 \u0627\u0644\u0633\u0628\u0628 \u0627\u0644\u062A\u0642\u0646\u064A: " + (raw.slice(0, 160) || "\u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641"), 500);
    }
    try {
      await notifyStudents({ grade: String(grade || ""), type: "video", title: "\u{1F3AC} \u0641\u064A\u062F\u064A\u0648 \u062C\u062F\u064A\u062F: " + String(title).trim(), body: "\u0627\u062A\u0636\u0627\u0641 \u0641\u064A\u062F\u064A\u0648 \u062C\u062F\u064A\u062F \u0644\u0635\u0641\u0643 \u2014 \u0627\u0644\u062D\u0642 \u0627\u062A\u0641\u0631\u062C \u0639\u0644\u064A\u0647 \u0645\u0646 \u062A\u0627\u0628 \u0627\u0644\u062F\u0631\u0648\u0633" });
      await notifyParentsOfNewContent({ grade: String(grade || ""), kind: "video", title: String(title).trim(), body: "\u0646\u0632\u0644 \u0641\u064A\u062F\u064A\u0648 \u062C\u062F\u064A\u062F \u0644\u0635\u0641 \u0627\u0628\u0646\u0643 \u2014 \u0634\u0648\u0641\u0647 \u0645\u0646 \u0634\u0627\u0634\u0629 \u0648\u0644\u064A \u0627\u0644\u0623\u0645\u0631" });
    } catch (nE) {
    }
    return NextResponse.json({ message: "Video added", video }, { status: 201 });
  } catch (error) {
    const raw = String(error && error.message || error || "");
    console.error("Video create error:", raw);
    if (raw.indexOf("JSON") !== -1 || raw.indexOf("json") !== -1) {
      return errOut("\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062A\u0628\u0639\u062A\u0629 \u0645\u0634 \u0633\u0644\u064A\u0645\u0629 \u2014 \u062C\u0631\u0628 \u062A\u062D\u0645\u0651\u0644 \u0627\u0644\u0635\u0641\u062D\u0629 \u062A\u0627\u0646\u064A \u0648\u062A\u0639\u0628\u0651\u064A \u0627\u0644\u0641\u0648\u0631\u0645 \u0645\u0646 \u0627\u0644\u0623\u0648\u0644", 400);
    }
    return errOut("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0645\u0627 \u0627\u062A\u0636\u0627\u0641\u0634 \u2014 \u0627\u0644\u0633\u0628\u0628 \u0627\u0644\u062A\u0642\u0646\u064A: " + raw.slice(0, 160), 500);
  }
}
