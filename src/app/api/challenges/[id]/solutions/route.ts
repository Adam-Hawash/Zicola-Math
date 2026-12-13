import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const studentName = String(body.studentName || "").trim();
    const phone = String(body.phone || "").trim();
    const content = String(body.content || "").trim();
    if (!studentName || studentName.length < 2) {
      return NextResponse.json({ error: "\u0627\u0643\u062A\u0628 \u0627\u0633\u0645\u0643 \u0627\u0644\u0623\u0648\u0644" }, { status: 400 });
    }
    if (!content) {
      return NextResponse.json({ error: "\u0627\u0643\u062A\u0628 \u062D\u0644\u0643 \u0627\u0644\u0623\u0648\u0644" }, { status: 400 });
    }
    if (content.length > 4e3) {
      return NextResponse.json({ error: "\u0627\u0644\u062D\u0644 \u0637\u0648\u064A\u0644 \u062C\u062F\u064B\u0627 (\u0627\u0644\u062D\u062F 4000 \u062D\u0631\u0641)" }, { status: 400 });
    }
    const challenge = await db.challenge.findUnique({ where: { id } });
    if (!challenge || !challenge.active) {
      return NextResponse.json({ error: "\u0627\u0644\u062A\u062D\u062F\u064A \u0645\u0642\u0641\u0648\u0644 \u0623\u0648 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F" }, { status: 404 });
    }
    const count = await db.challengeSolution.count({ where: { challengeId: id } });
    const created = await safeWrite(
      () => db.challengeSolution.create({
        data: { challengeId: id, studentName: studentName.slice(0, 80), phone: phone.slice(0, 30), content }
      })
    );
    return NextResponse.json(
      {
        message: "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u062D\u0644\u0643 \u2705",
        order: count + 1,
        solution: {
          id: created?.id || null,
          studentName: studentName.slice(0, 80),
          content,
          createdAt: created?.createdAt || (/* @__PURE__ */ new Date()).toISOString()
        }
      },
      { status: 201 }
    );
  } catch (e) {
    return NextResponse.json({ error: "\u062D\u0635\u0644\u062A \u0645\u0634\u0643\u0644\u0629 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A", detail: e?.message }, { status: 500 });
  }
}
