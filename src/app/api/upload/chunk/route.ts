// @ts-nocheck
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-session";
import { rateLimitRequest, clientIp } from "@/lib/rate-limit";
var CHUNK_ROW_CATEGORY = "__upload-chunk__";
var MAX_CHUNK_BYTES = 6 * 1024 * 1024;
/* (و150 التحصين) حدود الحجم لكل ملف — فيديوهات الأدمن 200 ميجا وباقي التصنيفات 25 ميجا */
var MAX_VIDEO_TOTAL_BYTES = 200 * 1024 * 1024;
var MAX_DEFAULT_TOTAL_BYTES = 25 * 1024 * 1024;
var MAX_TOTAL_CHUNKS = 128;
var CHUNK_ASSEMBLY_FALLBACK_LIMIT = 24 * 1024 * 1024;
var SAFE_CATEGORY = /^[a-z0-9-]{1,40}$/;
function totalLimit(category) {
  return String(category || "") === "videos" ? MAX_VIDEO_TOTAL_BYTES : MAX_DEFAULT_TOTAL_BYTES;
}
function safeName(name) {
  var s = String(name || "file");
  s = s.replace(/[\\/:*?"<>|\r\n]+/g, "_");
  /* (و150) تنظيف أحكم التحكم ومسارات التخزين من اسم الملف المخزّن */
  s = s.replace(/[\u0000-\u001f\u007f]/g, "");
  return s.slice(0, 120) || "file";
}
function extType(fileName, blobType) {
  if (blobType && blobType.indexOf("/") > 0 && blobType !== "application/octet-stream") return blobType;
  var n = String(fileName || "").toLowerCase();
  if (n.indexOf(".pdf") > 0) return "application/pdf";
  if (n.indexOf(".png") > 0) return "image/png";
  if (n.indexOf(".jpg") > 0 || n.indexOf(".jpeg") > 0) return "image/jpeg";
  if (n.indexOf(".webp") > 0) return "image/webp";
  if (n.indexOf(".gif") > 0) return "image/gif";
  if (n.indexOf(".mp4") > 0) return "video/mp4";
  if (n.indexOf(".webm") > 0) return "video/webm";
  if (n.indexOf(".m4v") > 0) return "video/mp4";
  if (n.indexOf(".mov") > 0) return "video/quicktime";
  if (n.indexOf(".mp3") > 0) return "audio/mpeg";
  if (n.indexOf(".wav") > 0) return "audio/wav";
  return "application/octet-stream";
}
function b64Bytes(b64) {
  var s = String(b64 || "");
  var len = s.length;
  if (!len) return 0;
  var pads = 0;
  if (s.charAt(len - 1) === "=") pads++;
  if (s.charAt(len - 2) === "=") pads++;
  return Math.max(0, Math.floor(len * 3 / 4) - pads);
}
function b64ToBytes(b64) {
  var bin = atob(String(b64 || ""));
  var out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64(bytes) {
  var bin = "";
  var step = 32768;
  for (var i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, Math.min(i + step, bytes.length))));
  }
  return btoa(bin);
}
/* ============================================================
   (و150 التحصين) بصمة الملف الحقيقية من أول البايتات — HTML وSVG
   وأي ملف تنفيذي (MZ/PE، ELF، شيبانج) مرفوض مهما كانت الحيلة:
   أي حد كان يقدر يرفع HTML/SVG بكود خبيث ويجيله لينك /api/files/...
   يفتح على دومين المنصة ويشتغل كأنه المنصة نفسها — أخطر ثغرة.
   ============================================================ */
function looksDangerous(buf, blobType) {
  try {
    var t = String(blobType || "").toLowerCase();
    if (t.indexOf("svg") !== -1) return true;
    if (!buf || buf.length < 4) return false;
    /* تخطّي BOM والمسافات البيضاء من الأول */
    var off = 0;
    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) off = 3;
    while (off < buf.length && (buf[off] === 0x20 || buf[off] === 0x09 || buf[off] === 0x0a || buf[off] === 0x0d)) off++;
    if (buf.length - off < 4) return false;
    var asciiHead = "";
    var max = Math.min(buf.length, off + 64);
    for (var i = off; i < max; i++) asciiHead += String.fromCharCode(buf[i]);
    var head = asciiHead.toLowerCase();
    /* HTML */
    if (head.indexOf("<!doctype") === 0 || head.indexOf("<html") === 0) return true;
    /* SVG */
    if (head.indexOf("<svg") === 0) return true;
    /* تنفيذية: MZ/PE وELF وشيبانج #! */
    if (buf[off] === 0x4d && buf[off + 1] === 0x5a) return true;
    if (buf[off] === 0x7f && buf[off + 1] === 0x45 && buf[off + 2] === 0x4c && buf[off + 3] === 0x46) return true;
    if (buf[off] === 0x23 && buf[off + 1] === 0x21) return true;
    return false;
  } catch (e) {
    return false;
  }
}
/* هل الطالب ده مسجل فعلًا في الداتا؟ — رفع حل الواجبات بيرتبط برقم موجود */
async function studentPhoneOk(phone) {
  var p = String(phone || "").trim();
  if (!p || p.length < 6 || p.length > 20) return false;
  try {
    var rows = await db.$queryRawUnsafe("SELECT id FROM Student WHERE phone = ? LIMIT 1", p);
    return !!(rows && rows.length);
  } catch (e) {
    return false;
  }
}
/* (و150) التصريح قبل حفظ أي بايت: كل تصنيفات لوحة الأدمن = جلسة أدمن موقّعة،
   وحل الواجبات (homework-answers) = رقم طالب مسجل في الهيدر X-My-Phone */
async function authorize(category, request) {
  var cat = String(category || "");
  if (cat === "homework-answers") {
    var ph = "";
    try {
      ph = request.headers.get("x-my-phone") || "";
    } catch (eH) {
      ph = "";
    }
    if (!(await studentPhoneOk(ph))) return { ok: false, error: "غير مصرح — افتح المنصة وسجّل دخول الطالب الأول", status: 403 };
    var blocked = rateLimitRequest(request, {
      key: "up-hw:" + ph,
      limit: 40,
      message: "رفع كتير أوي — استنى دقيقة وجرّب تاني"
    });
    if (blocked) return { ok: false, blocked };
    return { ok: true };
  }
  var aid = await verifyAdminRequest();
  if (!aid) return { ok: false, error: "غير مصرح — رفع الملفات دي للأدمن بس", status: 401 };
  return { ok: true };
}
function tooLarge(limit) {
  return NextResponse.json({ error: "الملف أكبر من الحد المسموح (" + Math.round(limit / (1024 * 1024)) + "MB)" }, { status: 413 });
}
async function sweepStaleChunks() {
  try {
    await db.media.deleteMany({
      where: { category: CHUNK_ROW_CATEGORY, createdAt: { lt: new Date(Date.now() - 24 * 3600 * 1e3) } }
    });
  } catch (e) {
  }
}
export async function POST(req) {
  try {
    /* (و150) حدّ معدل سريع قبل أي قراءة — 300 نداء/دقيقة لكل IP:
       الرفع المجزأ بيبعت أجزاء كتير فالحد ده مريح للاستخدام الطبيعي
       وما يسيبش حد يضغط السيرفر بدفع ملايين الأجزاء */
    var ipBlocked = rateLimitRequest(req, {
      key: "up-ip:" + clientIp(req),
      limit: 300
    });
    if (ipBlocked) return ipBlocked;
    /* (و150) الراوت ده بيقبل multipart/form-data بس — أي حاجة تانية
       مرفوضة 400 فورًا من غير ما نحلل بايتات المُرسل */
    var ctHeader = String(req.headers.get("content-type") || "");
    if (ctHeader.indexOf("multipart/form-data") !== 0) {
      return NextResponse.json({ error: "طلب غير صالح — الرفع لازم multipart/form-data" }, { status: 400 });
    }
    var form = await req.formData();
    var file = form.get("file");
    var uploadId = String(form.get("uploadId") || "").slice(0, 64);
    var chunkIndex = parseInt(String(form.get("chunkIndex") || "0"), 10);
    var totalChunks = parseInt(String(form.get("totalChunks") || "1"), 10);
    var fileName = safeName(String(form.get("fileName") || file && file.name || "file"));
    var category = String(form.get("category") || "general").slice(0, 40);
    if (!file) return NextResponse.json({ error: "\u0645\u0641\u064A\u0634 \u0645\u0644\u0641 \u0641\u064A \u0627\u0644\u0637\u0644\u0628" }, { status: 400 });
    if (!uploadId || !/^[a-zA-Z0-9-]{6,64}$/.test(uploadId)) {
      return NextResponse.json({ error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0631\u0641\u0639 \u0646\u0627\u0642\u0635 \u0623\u0648 \u063A\u0644\u0637" }, { status: 400 });
    }
    if (!SAFE_CATEGORY.test(category)) {
      return NextResponse.json({ error: "\u0641\u0626\u0629 \u0631\u0641\u0639 \u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D\u0629" }, { status: 400 });
    }
    /* (و150) التصريح قبل حفظ أي بايت — جلسة أدمن حقيقية أو هوية طالب مسجل */
    var auth = await authorize(category, req);
    if (!auth.ok) {
      if (auth.blocked) return auth.blocked;
      return NextResponse.json({ error: auth.error }, { status: auth.status || 403 });
    }
    if (!Number.isFinite(chunkIndex) || !Number.isFinite(totalChunks) || totalChunks < 1 || totalChunks > MAX_TOTAL_CHUNKS) {
      return NextResponse.json({ error: "\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u063A\u0644\u0637" }, { status: 400 });
    }
    if (chunkIndex < 0 || chunkIndex >= totalChunks) {
      return NextResponse.json({ error: "\u0631\u0642\u0645 \u0627\u0644\u062C\u0632\u0621 \u0628\u0631\u0647 \u0627\u0644\u062D\u062F\u0648\u062F" }, { status: 400 });
    }
    if (file.size > MAX_CHUNK_BYTES) {
      return NextResponse.json({ error: "\u0627\u0644\u062C\u0632\u0621 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D (6MB)" }, { status: 413 });
    }
    var limit = totalLimit(category);
    if (file.size * totalChunks > limit + MAX_CHUNK_BYTES) {
      return tooLarge(limit);
    }
    var buf = Buffer.from(await file.arrayBuffer());
    if (!buf.length) return NextResponse.json({ error: "\u0627\u0644\u062C\u0632\u0621 \u0641\u0627\u0636\u064A" }, { status: 400 });
    var b64 = buf.toString("base64");
    var finalType = extType(fileName, String(file.type || ""));
    /* (و150) أول جزء = بصمة الملف الحقيقية لازم تبقى نضيفة من أول لحظة */
    if (chunkIndex === 0 && looksDangerous(buf, String(file.type || ""))) {
      return NextResponse.json({ error: "نوع الملف مش مسموح — ملفات HTML/SVG/التنفيذية مرفوضة" }, { status: 400 });
    }
    if (totalChunks === 1) {
      /* (و150) إعادة التصريح على خطوة الإتمام كمان مرة */
      var authFinal1 = await authorize(category, req);
      if (!authFinal1.ok) {
        if (authFinal1.blocked) return authFinal1.blocked;
        return NextResponse.json({ error: authFinal1.error }, { status: authFinal1.status || 403 });
      }
      if (buf.length > limit) return tooLarge(limit);
      var created = await db.media.create({
        data: {
          filename: fileName,
          filePath: "",
          fileType: finalType,
          fileSize: String(buf.length),
          data: b64,
          category
        }
      });
      return NextResponse.json({
        ok: true,
        done: true,
        uploadId,
        filePath: "/api/files/" + created.id,
        fileType: finalType,
        filename: fileName,
        size: buf.length
      });
    }
    var chunkRowId = "chunk-" + uploadId + "-" + String(chunkIndex);
    var chunkData = {
      filename: uploadId + "|" + String(chunkIndex),
      filePath: "__chunk/" + uploadId,
      fileType: finalType,
      fileSize: String(buf.length),
      data: b64,
      category: CHUNK_ROW_CATEGORY
    };
    try {
      await db.media.upsert({ where: { id: chunkRowId }, update: { data: chunkData.data, fileSize: chunkData.fileSize }, create: Object.assign({ id: chunkRowId }, chunkData) });
    } catch (eUp) {
      await db.media.create({ data: Object.assign({ id: chunkRowId }, chunkData) });
    }
    if (Math.random() < 0.08) void sweepStaleChunks();
    if (chunkIndex < totalChunks - 1) {
      return NextResponse.json({ ok: true, done: false, chunkIndex, uploadId });
    }
    /* (و150) إعادة التصريح على الإتمام (تجميع الملف النهائي) كمان مرة */
    var authFinal2 = await authorize(category, req);
    if (!authFinal2.ok) {
      if (authFinal2.blocked) return authFinal2.blocked;
      return NextResponse.json({ error: authFinal2.error }, { status: authFinal2.status || 403 });
    }
    var rows = await db.media.findMany({
      where: { category: CHUNK_ROW_CATEGORY, filename: { startsWith: uploadId + "|" } },
      select: { id: true, filename: true, data: true }
    }) || [];
    rows.sort(function(a2, b) {
      return (parseInt(String(a2.filename || "").split("|")[1], 10) || 0) - (parseInt(String(b.filename || "").split("|")[1], 10) || 0);
    });
    var have = /* @__PURE__ */ new Set();
    for (var i = 0; i < rows.length; i++) have.add(String(rows[i].filename || "").split("|")[1]);
    var missing = [];
    for (var k = 0; k < totalChunks; k++) {
      if (!have.has(String(k))) missing.push(k);
    }
    if (missing.length > 0 || rows.length < totalChunks) {
      return NextResponse.json({ error: "\u0623\u062C\u0632\u0627\u0621 \u0646\u0627\u0642\u0635\u0629 \u0645\u0646 \u0627\u0644\u0631\u0641\u0639 (" + missing.join(",") + ") \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A" }, { status: 500 });
    }
    var totalB64 = 0;
    for (var r = 0; r < rows.length; r++) totalB64 += String(rows[r].data || "").length;
    if (totalB64 > limit * 4 / 3 + 4096) {
      return tooLarge(limit);
    }
    var aligned = true;
    for (var a = 0; a < rows.length; a++) {
      var rowIdx = String(rows[a].filename || "").split("|")[1];
      if (rowIdx !== String(totalChunks - 1) && b64Bytes(rows[a].data) % 3 !== 0) {
        aligned = false;
        break;
      }
    }
    var finalB64 = "";
    if (aligned) {
      var parts = [];
      for (var p = 0; p < rows.length; p++) parts.push(String(rows[p].data || ""));
      finalB64 = parts.join("");
    } else {
      if (totalB64 > CHUNK_ASSEMBLY_FALLBACK_LIMIT) {
        return NextResponse.json({ error: "\u062A\u0639\u0630\u0631 \u062A\u062C\u0645\u064A\u0639 \u0627\u0644\u0645\u0644\u0641 \u0628\u0623\u0645\u0627\u0646 \u2014 \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 (Ctrl+Shift+R) \u0648\u062C\u0631\u0628 \u062A\u0627\u0646\u064A" }, { status: 500 });
      }
      var partsU8 = [];
      var totalLen = 0;
      for (var q = 0; q < rows.length; q++) {
        var u8 = b64ToBytes(rows[q].data);
        partsU8.push(u8);
        totalLen += u8.length;
      }
      var merged = new Uint8Array(totalLen);
      var off = 0;
      for (var m = 0; m < partsU8.length; m++) {
        merged.set(partsU8[m], off);
        off += partsU8[m].length;
      }
      finalB64 = bytesToB64(merged);
    }
    var finalSize = b64Bytes(finalB64);
    if (finalSize > limit) return tooLarge(limit);
    /* (و150) الالتقاط الأخير: بصمة الملف المجمّع الكامل لازم تبقى نضيفة */
    var finalHead = b64ToBytes(finalB64.slice(0, 88));
    if (looksDangerous(finalHead, finalType)) {
      try {
        await db.media.deleteMany({ where: { category: CHUNK_ROW_CATEGORY, filename: { startsWith: uploadId + "|" } } });
      } catch (eDel) {
      }
      return NextResponse.json({ error: "نوع الملف مش مسموح — ملفات HTML/SVG/التنفيذية مرفوضة" }, { status: 400 });
    }
    var finalRow = await db.media.create({
      data: {
        filename: fileName,
        filePath: "",
        fileType: finalType,
        fileSize: String(finalSize),
        data: finalB64,
        category
      }
    });
    try {
      await db.media.deleteMany({ where: { category: CHUNK_ROW_CATEGORY, filename: { startsWith: uploadId + "|" } } });
    } catch (eDel) {
    }
    return NextResponse.json({
      ok: true,
      done: true,
      uploadId,
      filePath: "/api/files/" + finalRow.id,
      fileType: finalType,
      filename: fileName,
      size: finalSize
    });
  } catch (error) {
    console.error("upload/chunk error:", error && error.message || error);
    return NextResponse.json({ error: "\u0641\u0634\u0644 \u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A" }, { status: 500 });
  }
}
