import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin, verifyVideoToken } from "@/lib/video-guard";
export async function DELETE(request, { params }) {
  try {
    var { id } = await params;
    const { searchParams } = new URL(request.url);
    const adminOk = await isAdmin(searchParams.get("adminId"));
    if (!adminOk) {
      return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 403 });
    }
    var removed = await db.media.delete({ where: { id } }).catch(function(e) {
      return null;
    });
    if (!removed) {
      return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, deleted: id });
  } catch (error) {
    console.error("File delete error:", error);
    return NextResponse.json({ error: "\u062D\u0630\u0641 \u0627\u0644\u0645\u0644\u0641 \u0641\u0634\u0644" }, { status: 500 });
  }
}
export async function GET(request, { params }) {
  try {
    var { id } = await params;
    const { searchParams } = new URL(request.url);
    if (searchParams.get("meta") === "1") {
      const adminOkMeta = await isAdmin(searchParams.get("adminId"));
      if (!adminOkMeta) {
        return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 403 });
      }
      var metaRowsOnly = await db.$queryRawUnsafe(
        "SELECT id, filename, fileType, fileSize, category, createdAt FROM Media WHERE id = ? LIMIT 1",
        id
      );
      var metaOnly = metaRowsOnly && metaRowsOnly[0];
      if (!metaOnly) {
        return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F" }, { status: 404 });
      }
      return NextResponse.json({
        id: metaOnly.id,
        filename: metaOnly.filename || "",
        fileType: metaOnly.fileType || "",
        fileSize: Number(metaOnly.fileSize || 0),
        category: metaOnly.category || "",
        createdAt: metaOnly.createdAt || null
      });
    }
    var edgeCache = null;
    try {
      edgeCache = globalThis.caches && globalThis.caches.default || null;
    } catch (e) {
    }
    var isRangeReq = !!request.headers.get("range");
    if (edgeCache && !isRangeReq) {
      try {
        var edgeHit = await edgeCache.match(request);
        if (edgeHit) return edgeHit;
      } catch (e) {
      }
    }
    var metaRows = await db.$queryRawUnsafe(
      "SELECT length(data) AS L, substr(data, length(data) - 3, 4) AS tail, fileType, filename, category FROM Media WHERE id = ? LIMIT 1",
      id
    );
    var meta = metaRows && metaRows[0];
    if (!meta || !Number(meta.L)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    var dataLen = Number(meta.L);
    var tail64 = String(meta.tail || "");
    var padCount = 0;
    for (var pi = tail64.length - 1; pi >= 0 && tail64[pi] === "="; pi--) padCount++;
    var totalBytes = Math.max(0, Math.floor(dataLen / 4) * 3 - padCount);
    var contentType = meta.fileType || "application/octet-stream";
    var fileName = meta.filename || "download";
    /* (و150 التحصين) النوع الفعلي المسموح — الـ Content-Type المخزّن كان
       بيتخزن زي ما العميل بعتّه، فمكن حد يرفع HTML/SVG/JS وييجي يفتح لينكه
       على دومين المنصة = ثغرة سرقة جلسة الأدمن. القاعدة: الأنواع المعروفة
       الآمنة (صور/فيديو/PDF/صوت) بس هي اللي بتتفتح inline، وأي حاجة تانية
       (نص أو مجهولة) بتتنزّل attachment بصيغة ثنائية عشوائية — ومستحيل
       تتنفّذ كصفحة. والرد كله واقي بـ CSP sandbox + nosniff. */
    var SAFE_INLINE = { "image/jpeg": 1, "image/png": 1, "image/webp": 1, "image/gif": 1, "video/mp4": 1, "video/webm": 1, "video/quicktime": 1, "application/pdf": 1, "audio/mpeg": 1, "audio/wav": 1 };
    var EXT_MAP = { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", m4v: "video/mp4", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", pdf: "application/pdf", mp3: "audio/mpeg", wav: "audio/wav", txt: "application/octet-stream", md: "application/octet-stream", csv: "application/octet-stream" };
    var rawType = String(contentType || "").toLowerCase().split(";")[0].trim();
    var ext = String(meta.filename || "").toLowerCase().split(".").pop() || "";
    var finalType = SAFE_INLINE[rawType] ? rawType : (EXT_MAP[ext] || "application/octet-stream");
    var forceDownload = finalType === "application/octet-stream";
    const wantDownload = searchParams.get("dl") === "1";
    const safeFileName = (fileName || "download").replace(/[\r\n"\\]/g, "_");
    const asciiFallback = safeFileName.replace(/[^\x20-\x7E]/g, "_") || "download";
    var disposition = ((wantDownload || forceDownload) ? "attachment" : "inline") + '; filename="' + asciiFallback + '"';
    if (safeFileName !== asciiFallback) {
      try {
        disposition += "; filename*=UTF-8''" + encodeURIComponent(safeFileName);
      } catch (e) {
      }
    }
    if (String(contentType).startsWith("video/") && meta.category !== "gallery") {
      const token = searchParams.get("token");
      const reqId = searchParams.get("req") || "";
      const adminId = searchParams.get("adminId") || "";
      const tokenOk = token ? await verifyVideoToken(token, id, reqId) : false;
      const adminOk = adminId ? await isAdmin(adminId) : false;
      var isPublicConfigVideo = false;
      try {
        var pubRows = await db.$queryRawUnsafe(
          "SELECT value FROM SiteConfig WHERE key IN ('intro_video_url', 'teacher_video_url')"
        );
        for (var ri = 0; ri < pubRows.length; ri++) {
          var pubVal = String(pubRows[ri].value || "");
          if (pubVal && pubVal.indexOf(id) !== -1) {
            isPublicConfigVideo = true;
            break;
          }
        }
      } catch (e) {
      }
      if (!tokenOk && !adminOk && !isPublicConfigVideo) {
        return NextResponse.json(
          { error: "\u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D \u2014 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0628\u064A\u062A\u0634\u063A\u0644 \u0645\u0646 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0646\u0635\u0629 \u0628\u0633" },
          { status: 403 }
        );
      }
    }
    const rangeHeader = request.headers.get("range");
    if (rangeHeader) {
      const m = rangeHeader.match(/bytes=(\d*)-(\d*)/);
      if (m) {
        var rStart = m[1] ? parseInt(m[1], 10) : 0;
        var rEndReq = m[2] ? parseInt(m[2], 10) : totalBytes - 1;
        if (isNaN(rStart) || rStart < 0) rStart = 0;
        if (isNaN(rEndReq) || rEndReq >= totalBytes) rEndReq = totalBytes - 1;
        if (rStart >= totalBytes || rStart > rEndReq) {
          return new NextResponse(null, {
            status: 416,
            headers: { "Content-Range": "bytes */" + totalBytes }
          });
        }
        var rEnd = Math.min(rEndReq, rStart + 4 * 1024 * 1024 - 1);
        var b64Start = Math.floor(rStart / 3) * 4;
        var b64End = Math.min(dataLen, Math.ceil((rEnd + 1) / 3) * 4);
        var partRows = await db.$queryRawUnsafe(
          "SELECT substr(data, ?, ?) AS part FROM Media WHERE id = ? LIMIT 1",
          b64Start + 1,
          b64End - b64Start,
          id
        );
        var part64 = partRows && partRows[0] ? String(partRows[0].part || "") : "";
        var decodedBuf = Buffer.from(part64, "base64");
        var innerOffset = rStart % 3;
        var len = rEnd - rStart + 1;
        var bytes = new Uint8Array(decodedBuf.subarray(innerOffset, innerOffset + len));
        return new NextResponse(bytes, {
          status: 206,
          headers: {
            "Content-Type": finalType,
            "Content-Disposition": disposition,
            "Content-Range": "bytes " + rStart + "-" + rEnd + "/" + totalBytes,
            "Accept-Ranges": "bytes",
            "Content-Length": String(len),
            "Cache-Control": "private, no-store",
            "Content-Security-Policy": "sandbox",
            "X-Content-Type-Options": "nosniff"
          }
        });
      }
    }
    var fullRows = await db.$queryRawUnsafe(
      "SELECT data FROM Media WHERE id = ? LIMIT 1",
      id
    );
    var full64 = fullRows && fullRows[0] ? String(fullRows[0].data || "") : "";
    if (!full64) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    var bytes = new Uint8Array(Buffer.from(full64, "base64"));
    var finalFile = new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": finalType,
        "Content-Disposition": disposition,
        // الفيديو محمي فمفيش كاش عام عليه — الصور تنكاش عادي
        "Cache-Control": String(finalType).startsWith("video/") ? "private, no-store" : "public, max-age=31536000, immutable",
        "Accept-Ranges": "bytes",
        "Content-Security-Policy": "sandbox",
        "X-Content-Type-Options": "nosniff"
      }
    });
    if (edgeCache && !String(finalType).startsWith("video/")) {
      try {
        var opennextApi = await import("@opennextjs/cloudflare");
        var cfCtx = opennextApi.getCloudflareContext();
        cfCtx.ctx.waitUntil(edgeCache.put(request, finalFile.clone()));
      } catch (e) {
      }
    }
    return finalFile;
  } catch (error) {
    console.error("File serve error:", error);
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
