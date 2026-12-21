import { NextResponse } from "next/server";
import { makeLibsqlClient, ensureSchema } from "@/lib/ensure-schema";
import { verifyAdminRequest } from "@/lib/admin-session";
export async function GET() {
  /* (و150 التحصين) بوابة الأدمن — العملية دي إدارية: من غير جلسة أدمن حقيقية (كوكي موقّع) مرفوضة فورًا */
  try {
    var _aidAdmin = await verifyAdminRequest();
    if (!_aidAdmin) return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  } catch (_eGate) {
    return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  }
  try {
    var client = makeLibsqlClient();
    if (!client) return NextResponse.json({ ok: false, error: "DATABASE_URL not set" }, { status: 500 });
    var outcome = await ensureSchema(client, { force: true });
    try {
      await client.close();
    } catch (e) {
    }
    var progress = outcome && outcome.repairProgress || null;
    return NextResponse.json({
      ok: true,
      missing: outcome.missing,
      results: outcome.results,
      skipped: !!(outcome && outcome.skipped),
      repairProgress: progress,
      hint: progress && !progress.completed ? "\u0627\u0644\u062A\u0631\u0645\u064A\u0645 \u0627\u0644\u0645\u0631\u062D\u0644\u064A: " + progress.done + "/" + progress.total + " \u2014 \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u062F\u064A \u062A\u0627\u0646\u064A \u0639\u0634\u0627\u0646 \u062A\u0643\u0645\u0651\u0644 \u0627\u0644\u0645\u0631\u062D\u0644\u0629 \u0627\u0644\u062C\u0627\u064A\u0629" : void 0
    });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error.message || String(error) }, { status: 500 });
  }
}
export async function POST() {
  /* (و150 التحصين) بوابة الأدمن — العملية دي إدارية: من غير جلسة أدمن حقيقية (كوكي موقّع) مرفوضة فورًا */
  try {
    var _aidAdmin = await verifyAdminRequest();
    if (!_aidAdmin) return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  } catch (_eGate) {
    return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  }
  return GET();
}
