// @ts-nocheck
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
var CHUNK_ROW_CATEGORY = "__upload-chunk__";
var MAX_CHUNK_BYTES = 6 * 1024 * 1024;
var MAX_TOTAL_BYTES = 50 * 1024 * 1024;
var MAX_TOTAL_CHUNKS = 32;
var CHUNK_ASSEMBLY_FALLBACK_LIMIT = 24 * 1024 * 1024;
var SAFE_CATEGORY = /^[a-z0-9-]{1,40}$/;
function safeName(name) {
  var s = String(name || "file");
  s = s.replace(/[\\/:*?"<>|\r\n]+/g, "_");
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
    if (!Number.isFinite(chunkIndex) || !Number.isFinite(totalChunks) || totalChunks < 1 || totalChunks > MAX_TOTAL_CHUNKS) {
      return NextResponse.json({ error: "\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u063A\u0644\u0637" }, { status: 400 });
    }
    if (chunkIndex < 0 || chunkIndex >= totalChunks) {
      return NextResponse.json({ error: "\u0631\u0642\u0645 \u0627\u0644\u062C\u0632\u0621 \u0628\u0631\u0647 \u0627\u0644\u062D\u062F\u0648\u062F" }, { status: 400 });
    }
    if (file.size > MAX_CHUNK_BYTES) {
      return NextResponse.json({ error: "\u0627\u0644\u062C\u0632\u0621 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D (6MB)" }, { status: 413 });
    }
    if (file.size * totalChunks > MAX_TOTAL_BYTES + MAX_CHUNK_BYTES) {
      return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D (50MB)" }, { status: 413 });
    }
    var buf = Buffer.from(await file.arrayBuffer());
    if (!buf.length) return NextResponse.json({ error: "\u0627\u0644\u062C\u0632\u0621 \u0641\u0627\u0636\u064A" }, { status: 400 });
    var b64 = buf.toString("base64");
    var finalType = extType(fileName, String(file.type || ""));
    if (totalChunks === 1) {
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
    if (totalB64 > MAX_TOTAL_BYTES * 4 / 3 + 4096) {
      return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D" }, { status: 413 });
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
