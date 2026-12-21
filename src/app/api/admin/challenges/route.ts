import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { isAdmin } from "@/lib/video-guard";
import { verifyAdminRequest } from "@/lib/admin-session";
export const dynamic = "force-dynamic";
export async function GET(request) {
  const adminId = new URL(request.url).searchParams.get("adminId");
  if (!await isAdmin(adminId)) {
    return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
  }
  try {
    const rows = await db.challenge.findMany({ orderBy: { createdAt: "desc" } });
    const counts = await db.challengeSolution.groupBy({ by: ["challengeId"], _count: { _all: true } });
    const countMap = {};
    for (const c of counts) countMap[c.challengeId] = c._count._all;
    return NextResponse.json({
      challenges: rows.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        videoUrl: r.videoUrl,
        videoType: r.videoType === "file" ? "file" : "youtube",
        active: Boolean(r.active),
        solutionsCount: countMap[r.id] || 0,
        createdAt: r.createdAt
      }))
    });
  } catch (e) {
    return NextResponse.json({ challenges: [], error: e?.message }, { status: 200 });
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
  const body = await request.json().catch(() => null);
  const adminId = body?.adminId;
  if (!await isAdmin(adminId)) {
    return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
  }
  try {
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const videoUrl = String(body.videoUrl || "").trim();
    const videoType = body.videoType === "file" ? "file" : "youtube";
    const activate = Boolean(body.active);
    if (!title) return NextResponse.json({ error: "\u0627\u0643\u062A\u0628 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u062A\u062D\u062F\u064A" }, { status: 400 });
    if (!videoUrl) return NextResponse.json({ error: "\u062D\u0637 \u0644\u064A\u0646\u0643 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0623\u0648 \u0627\u0631\u0641\u0639 \u0645\u0644\u0641" }, { status: 400 });
    if (activate) {
      await safeWrite(() => db.challenge.updateMany({ data: { active: false } }));
    }
    const created = await safeWrite(
      () => db.challenge.create({
        data: { title, description, videoUrl, videoType, active: activate }
      })
    );
    return NextResponse.json({ message: activate ? "\u0627\u0644\u062A\u062D\u062F\u064A \u0627\u062A\u0639\u0645\u0644 \u0648\u0627\u062A\u0641\u0639\u0644 \u2705" : "\u0627\u0644\u062A\u062D\u062F\u064A \u0627\u062A\u0639\u0645\u0644 (\u0645\u0634 \u0645\u0641\u0639\u0651\u0644) \u2705", challenge: { id: created.id } }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: "\u0641\u0634\u0644 \u0627\u0644\u062D\u0641\u0638 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A", detail: e?.message }, { status: 500 });
  }
}
