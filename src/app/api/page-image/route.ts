// @ts-nocheck
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/video-guard";
var NAPI_CANVAS = ["@napi-rs", "canvas"].join("/");
var PDFJS_MAIN = ["pdfjs-dist", "legacy/build/pdf.mjs"].join("/");
var PDFJS_WORKER = ["pdfjs-dist", "legacy/build/pdf.worker.mjs"].join("/");
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request) {
  try {
    var sp = new URL(request.url).searchParams;
    var adminId = sp.get("adminId") || "";
    var mediaId = sp.get("mediaId") || "";
    var pageNo = parseInt(String(sp.get("page") || "1"), 10);
    if (isNaN(pageNo) || pageNo < 1) pageNo = 1;
    if (!await isAdmin(adminId)) {
      return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
    }
    if (!mediaId) {
      return NextResponse.json({ error: "mediaId \u0645\u0637\u0644\u0648\u0628" }, { status: 400 });
    }
    var media = await db.media.findUnique({ where: { id: mediaId } });
    if (!media || !media.data) {
      return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0623\u0635\u0644\u064A \u0645\u0634 \u0645\u062A\u062E\u0632\u0646" }, { status: 404 });
    }
    var buf = Buffer.from(String(media.data), "base64");
    if (!buf || buf.length < 32) {
      return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0623\u0635\u0644\u064A \u0641\u0627\u0636\u064A \u0623\u0648 \u062A\u0627\u0644\u0641" }, { status: 404 });
    }
    var isPdf = String(media.fileType || "").indexOf("pdf") !== -1 || /\.pdf$/i.test(String(media.filename || "")) || buf.length > 4 && buf[0] === 37 && buf[1] === 80 && buf[2] === 68 && buf[3] === 70;
    if (!isPdf) {
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: { "Content-Type": media.fileType || "image/jpeg", "Cache-Control": "no-store" }
      });
    }
    var { createCanvas, DOMMatrix, Path2D, ImageData } = await import(NAPI_CANVAS);
    if (!globalThis.DOMMatrix) globalThis.DOMMatrix = DOMMatrix;
    if (!globalThis.Path2D) globalThis.Path2D = Path2D;
    if (!globalThis.ImageData) globalThis.ImageData = ImageData;
    try {
      var wmod = await import(PDFJS_WORKER);
      if (wmod && !globalThis.pdfjsWorker) globalThis.pdfjsWorker = wmod;
    } catch (eW) {
    }
    var pdfjs = await import(PDFJS_MAIN);
    var pathMod = await import("path");
    var fsMod = await import("fs");
    var standardFonts = "";
    try {
      var pkgJson = "node_modules/pdfjs-dist/standard_fonts/";
      if (fsMod.existsSync(pkgJson)) standardFonts = pathMod.resolve(pkgJson);
    } catch (eF) {
      standardFonts = "";
    }
    var doc = null;
    try {
      doc = await pdfjs.getDocument({
        data: new Uint8Array(buf),
        isEvalSupported: false,
        useSystemFonts: true,
        standardFontDataUrl: standardFonts || void 0
      }).promise;
    } catch (eOpen) {
      return NextResponse.json({ error: "\u0645\u0642\u062F\u0631\u062A\u0634 \u0623\u0641\u062A\u062D \u0645\u0644\u0641 \u0627\u0644\u0640 PDF \u0639\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631: " + String(eOpen && eOpen.message || eOpen) }, { status: 422 });
    }
    try {
      var numPages = Number(doc.numPages) || 1;
      var n = Math.min(Math.max(1, pageNo), numPages);
      var page = await doc.getPage(n);
      var base = page.getViewport({ scale: 1 });
      var longest = Math.max(base.width, base.height) || 1600;
      var scale = Math.min(4, 2e3 / longest);
      var vp = page.getViewport({ scale });
      var canvas = createCanvas(Math.max(1, Math.ceil(vp.width)), Math.max(1, Math.ceil(vp.height)));
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      page.cleanup();
      var outJpeg = await canvas.encode("jpeg", 90);
      return new NextResponse(new Uint8Array(outJpeg), {
        status: 200,
        headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store" }
      });
    } finally {
      try {
        doc.destroy();
      } catch (eD) {
      }
    }
  } catch (e) {
    console.error("[page-image] error:", e);
    return NextResponse.json({ error: "\u0641\u0634\u0644 \u0631\u0646\u062F\u0631 \u0627\u0644\u0635\u0641\u062D\u0629 \u0639\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631: " + String(e && e.message || e) }, { status: 500 });
  }
}
