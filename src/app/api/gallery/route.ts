// @ts-nocheck
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
function ytIdFrom(url) {
  var m = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/|live\/))([\w-]{11})/);
  return m ? m[1] : "";
}
export async function GET() {
  try {
    var images = await db.galleryImage.findMany({ orderBy: { sortOrder: "asc" } });
    var visible = images;
    var missingCount = 0;
    try {
      var fileIds = [];
      for (var gi = 0; gi < images.length; gi++) {
        var fp = String(images[gi].filePath || "");
        if (fp.indexOf("/api/files/") === 0) {
          var fid = fp.slice("/api/files/".length);
          if (fid) fileIds.push(fid);
        }
      }
      var existing = /* @__PURE__ */ new Set();
      if (fileIds.length) {
        var ph = fileIds.map(function() {
          return "?";
        }).join(",");
        var rows = await db.$queryRawUnsafe(
          "SELECT id FROM Media WHERE id IN (" + ph + ")",
          ...fileIds
        );
        for (var ri = 0; ri < rows.length; ri++) existing.add(String(rows[ri].id));
      }
      visible = images.filter(function(g) {
        var fp2 = String(g.filePath || "");
        if (fp2.indexOf("/api/files/") !== 0) return true;
        return existing.has(fp2.slice("/api/files/".length));
      });
      missingCount = images.length - visible.length;
    } catch (filterErr) {
      console.error("Gallery self-heal filter error:", filterErr);
      visible = images;
      missingCount = 0;
    }
    return NextResponse.json(
      { images: visible, missingCount },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Gallery fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch gallery", detail: error.message, code: error.code }, { status: 500 });
  }
}
export async function POST(request) {
  try {
    var body = await request.json();
    var title = body.title || "";
    var type = body.type || "image";
    var filePath = body.filePath || "";
    var videoUrl = body.videoUrl || "";
    var thumbnail = String(body.thumbnail || "").trim();
    if (!thumbnail && type === "video") {
      var ytId = ytIdFrom(videoUrl);
      if (ytId) thumbnail = "https://i.ytimg.com/vi/" + ytId + "/hqdefault.jpg";
    }
    if (type === "video") {
      if (!videoUrl) {
        return NextResponse.json({ error: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0645\u0637\u0644\u0648\u0628" }, { status: 400 });
      }
    } else {
      if (!filePath && !videoUrl) {
        return NextResponse.json({ error: "\u0645\u0633\u0627\u0631 \u0627\u0644\u0635\u0648\u0631\u0629 \u0623\u0648 \u0627\u0644\u0631\u0627\u0628\u0637 \u0645\u0637\u0644\u0648\u0628" }, { status: 400 });
      }
    }
    var count = await db.galleryImage.count();
    var image = await db.galleryImage.create({
      data: { title, filePath, type, videoUrl, thumbnail, sortOrder: body.sortOrder != null ? parseInt(body.sortOrder) : count }
    });
    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    console.error("Gallery create error:", error);
    return NextResponse.json({ error: "Failed to create gallery item", detail: error.message }, { status: 500 });
  }
}
