import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { isAdmin } from "@/lib/video-guard";
export const dynamic = "force-dynamic";
export async function PUT(request, { params }) {
  const body = await request.json().catch(() => null);
  if (!await isAdmin(body?.adminId)) {
    return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
  }
  try {
    const { id } = await params;
    const data = {};
    if (typeof body.title === "string" && body.title.trim()) data.title = body.title.trim();
    if (typeof body.description === "string") data.description = body.description.trim();
    if (typeof body.videoUrl === "string" && body.videoUrl.trim()) data.videoUrl = body.videoUrl.trim();
    if (body.videoType === "file" || body.videoType === "youtube") data.videoType = body.videoType;
    if (typeof body.active === "boolean") data.active = body.active;
    if (data.active === true) {
      await safeWrite(() => db.challenge.updateMany({ data: { active: false } }));
    }
    await safeWrite(() => db.challenge.update({ where: { id }, data }));
    return NextResponse.json({ message: "\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u2705" });
  } catch (e) {
    return NextResponse.json({ error: "\u0641\u0634\u0644 \u0627\u0644\u062D\u0641\u0638 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A", detail: e?.message }, { status: 500 });
  }
}
export async function DELETE(request, { params }) {
  const adminId = new URL(request.url).searchParams.get("adminId");
  if (!await isAdmin(adminId)) {
    return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
  }
  try {
    const { id } = await params;
    await safeWrite(() => db.challengeSolution.deleteMany({ where: { challengeId: id } }));
    await safeWrite(() => db.challenge.delete({ where: { id } }));
    return NextResponse.json({ message: "\u0627\u0644\u062A\u062D\u062F\u064A \u0627\u062A\u0645\u0633\u062D \u2705" });
  } catch (e) {
    return NextResponse.json({ error: "\u0641\u0634\u0644 \u0627\u0644\u0645\u0633\u062D \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A", detail: e?.message }, { status: 500 });
  }
}
