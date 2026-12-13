// @ts-nocheck
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cropFiguresServerSide } from "@/lib/server-figures";
export const runtime = "nodejs";
export const maxDuration = 120;
function countMissing(qs) {
  var n = 0;
  if (!Array.isArray(qs)) return 0;
  qs.forEach(function(q) {
    if (!q) return;
    if (q.figure && q.figure.bbox && !q.figure.url) n++;
    if (Array.isArray(q.optionFigures)) q.optionFigures.forEach(function(of) {
      if (of && of.bbox && !of.url) n++;
    });
  });
  return n;
}
export async function POST(request) {
  try {
    var contentType = request.headers.get("content-type") || "";
    var questions = [];
    var cropSrc = null;
    if (contentType.indexOf("multipart/form-data") !== -1) {
      var fd = await request.formData();
      var qRaw = fd.get("questions");
      try {
        var parsed = JSON.parse(String(qRaw || "[]"));
        questions = Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        questions = [];
      }
      var file = fd.get("file");
      if (file && file.size > 0) {
        var ab = await file.arrayBuffer();
        var buf = Buffer.from(new Uint8Array(ab));
        var fname = String(file.name || "source");
        var ftype = String(file.type || "");
        var isPdf = ftype.indexOf("pdf") !== -1 || /\.pdf$/i.test(fname);
        cropSrc = { buffer: buf, name: fname, mime: isPdf ? "application/pdf" : ftype || "image/jpeg" };
      }
    } else {
      var body = await request.json().catch(function() {
        return null;
      });
      if (!body || !Array.isArray(body.questions)) {
        return NextResponse.json({ error: "questions \u0645\u0637\u0644\u0648\u0628\u0629" }, { status: 400 });
      }
      questions = body.questions;
      var mid = String(body.sourceMediaId || "");
      if (!mid) return NextResponse.json({ error: "sourceMediaId \u0645\u0637\u0644\u0648\u0628" }, { status: 400 });
      var media = await db.media.findUnique({ where: { id: mid } });
      if (!media || !media.data) {
        return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0623\u0635\u0644\u064A \u0645\u0634 \u0645\u062A\u062E\u0632\u0646 \u2014 \u0627\u0633\u062A\u062E\u0631\u062C \u062A\u0627\u0646\u064A \u0623\u0648 \u0627\u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641" }, { status: 404 });
      }
      var isPdfM = (media.fileType || "").indexOf("pdf") !== -1 || /\.pdf$/i.test(media.filename || "");
      cropSrc = { base64: media.data, name: media.filename || "source", mime: isPdfM ? "application/pdf" : media.fileType || "image/jpeg" };
    }
    if (questions.length === 0) return NextResponse.json({ error: "\u0645\u0641\u064A\u0634 \u0623\u0633\u0626\u0644\u0629" }, { status: 400 });
    if (!cropSrc) return NextResponse.json({ error: "\u0645\u0641\u064A\u0634 \u0645\u0644\u0641 \u0645\u0635\u062F\u0631" }, { status: 400 });
    var before = countMissing(questions);
    if (before === 0) {
      return NextResponse.json({ success: true, questions, figuresCrop: { cropped: 0, failed: 0, total: 0 }, message: "\u0643\u0644 \u0627\u0644\u0631\u0633\u0645\u0627\u062A \u0638\u0627\u0647\u0631\u0629 \u0628\u0627\u0644\u0641\u0639\u0644" });
    }
    var cropRes = await cropFiguresServerSide(cropSrc, questions);
    var after = countMissing(questions);
    console.log("[Crop Figures] before=" + before + " crop=" + JSON.stringify(cropRes) + " after=" + after);
    return NextResponse.json({ success: true, questions, figuresCrop: cropRes, stillMissing: after });
  } catch (error) {
    console.error("crop-figures error:", error);
    return NextResponse.json({ error: "Error: " + (error.message || "Unknown") }, { status: 500 });
  }
}
