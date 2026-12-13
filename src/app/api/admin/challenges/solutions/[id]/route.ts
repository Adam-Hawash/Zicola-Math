import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { isAdmin } from "@/lib/video-guard";
export const dynamic = "force-dynamic";
export async function GET(request, { params }) {
  const adminId = new URL(request.url).searchParams.get("adminId");
  if (!await isAdmin(adminId)) {
    return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
  }
  try {
    const { id } = await params;
    const rows = await db.challengeSolution.findMany({
      where: { challengeId: id },
      orderBy: { createdAt: "asc" }
    });
    return NextResponse.json({
      solutions: rows.map((s) => ({
        id: s.id,
        studentName: s.studentName,
        phone: s.phone,
        content: s.content,
        createdAt: s.createdAt
      }))
    });
  } catch (e) {
    return NextResponse.json({ solutions: [], error: e?.message });
  }
}
export async function DELETE(request, { params }) {
  const adminId = new URL(request.url).searchParams.get("adminId");
  if (!await isAdmin(adminId)) {
    return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
  }
  try {
    const { id } = await params;
    await safeWrite(() => db.challengeSolution.delete({ where: { id } }));
    return NextResponse.json({ message: "\u0627\u0644\u062D\u0644 \u0627\u062A\u0645\u0633\u062D \u2705" });
  } catch (e) {
    return NextResponse.json({ error: "\u0641\u0634\u0644 \u0627\u0644\u0645\u0633\u062D \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A", detail: e?.message }, { status: 500 });
  }
}
