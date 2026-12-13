import { NextResponse } from "next/server";
import { finishPendingForHomeworkResult, finishPendingForExamResult } from "@/lib/finish-pending";
export const runtime = "nodejs";
export const maxDuration = 300;
export async function POST(req) {
  try {
    var body = null;
    try {
      body = await req.json();
    } catch (e) {
    }
    var kind = String(body && body.kind || "homework");
    var resultId = String(body && body.resultId || "").trim();
    if (!resultId) return NextResponse.json({ error: "resultId \u0645\u0637\u0644\u0648\u0628" }, { status: 400 });
    var out = kind === "exam" ? await finishPendingForExamResult(resultId) : await finishPendingForHomeworkResult(resultId);
    if (!out) return NextResponse.json({ ok: false, skipped: true });
    return NextResponse.json({ ok: true, graded: out.graded, score: out.score });
  } catch (error) {
    console.error("finish-pending error:", error);
    return NextResponse.json({ error: "\u062D\u0635\u0644 \u062E\u0637\u0623 \u0641\u064A \u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u0627\u0644\u062A\u0635\u062D\u064A\u062D" }, { status: 500 });
  }
}
