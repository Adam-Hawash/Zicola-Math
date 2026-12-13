// @ts-nocheck
import { NextResponse } from "next/server";
import { directDownloadCandidates, isHtmlContentType, extractDriveFileId, buildConfirmedDriveUrl } from "@/lib/drive-url";
var MAX_BYTES = 250 * 1024 * 1024;
function isBlockedHost(hostname) {
  var h = String(hostname || "").toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  var m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    var a = parseInt(m[1], 10);
    var b = parseInt(m[2], 10);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}
function filenameFromDisposition(cd) {
  var s = String(cd || "");
  if (!s) return "";
  var mStar = s.match(/filename\*=(?:UTF-8|utf-8)''([^;]+)/);
  if (mStar && mStar[1]) {
    try {
      return decodeURIComponent(String(mStar[1]).trim().replace(/^"|"$/g, ""));
    } catch (eD) {
    }
  }
  var m = s.match(/filename="?([^";]+)"?/);
  if (m && m[1]) {
    var raw = String(m[1]).trim();
    try {
      return decodeURIComponent(raw);
    } catch (eP) {
      return raw;
    }
  }
  return "";
}
export async function GET(request) {
  try {
    var sp = new URL(request.url).searchParams;
    var url = sp.get("url") || "";
    var asDownload = sp.get("dl") === "1";
    if (!/^https?:\/\//i.test(url)) {
      return NextResponse.json({ error: "\u0644\u064A\u0646\u0643 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" }, { status: 400 });
    }
    var candidates = directDownloadCandidates(url);
    var lastStatus = 0;
    var htmlBlocked = false;
    for (var ci = 0; ci < candidates.length; ci++) {
      var parsed = new URL(candidates[ci]);
      if (isBlockedHost(parsed.hostname)) {
        return NextResponse.json({ error: "\u0627\u0644\u0644\u064A\u0646\u0643 \u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D" }, { status: 400 });
      }
      var upstream = null;
      try {
        upstream = await fetch(parsed.toString(), {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (ZicolaBooksProxy)",
            "Accept": "*/*"
          },
          redirect: "follow",
          cache: "no-store"
        });
      } catch (eFetch) {
        lastStatus = 0;
        continue;
      }
      lastStatus = upstream.status;
      if (!upstream.ok || !upstream.body) continue;
      var ct = String(upstream.headers.get("content-type") || "");
      if (isHtmlContentType(ct)) {
        htmlBlocked = true;
        if (ci < candidates.length - 1 || extractDriveFileId(url)) {
          try {
            var htmlText = "";
            if (upstream.body) {
              var cloned = upstream.clone();
              var ab = await cloned.arrayBuffer();
              if (ab && ab.byteLength <= 512 * 1024) htmlText = new TextDecoder("utf-8", { fatal: false }).decode(ab);
            }
            var confUrl = htmlText ? buildConfirmedDriveUrl(htmlText, extractDriveFileId(url) || "") : null;
            if (confUrl) {
              var upstream2 = null;
              try {
                upstream2 = await fetch(confUrl, {
                  headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (ZicolaBooksProxy)",
                    "Accept": "*/*"
                  },
                  redirect: "follow",
                  cache: "no-store"
                });
              } catch (eC) {
                upstream2 = null;
              }
              if (upstream2 && upstream2.ok && upstream2.body) {
                var ct2 = String(upstream2.headers.get("content-type") || "");
                if (!isHtmlContentType(ct2)) {
                  var len2 = parseInt(String(upstream2.headers.get("content-length") || ""), 10);
                  if (!isNaN(len2) && len2 > MAX_BYTES) {
                    return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D (250MB)" }, { status: 413 });
                  }
                  var fname2 = filenameFromDisposition(String(upstream2.headers.get("content-disposition") || ""));
                  return streamPdfResponse(upstream2, ct2, len2, fname2, asDownload);
                }
              }
            }
          } catch (eConfirm) {
          }
        }
        continue;
      }
      var len = parseInt(String(upstream.headers.get("content-length") || ""), 10);
      if (!isNaN(len) && len > MAX_BYTES) {
        return NextResponse.json({ error: "\u0627\u0644\u0645\u0644\u0641 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D (250MB)" }, { status: 413 });
      }
      var fname = filenameFromDisposition(String(upstream.headers.get("content-disposition") || ""));
      return streamPdfResponse(upstream, ct, len, fname, asDownload);
    }
    if (htmlBlocked) {
      return NextResponse.json({ error: "\u062C\u0648\u062C\u0644 \u062F\u0631\u0627\u064A\u0641 \u0631\u062C\u0651\u0639 \u0635\u0641\u062D\u0629 \u0645\u0634 \u0627\u0644\u0645\u0644\u0641 \u2014 \u0627\u062A\u0623\u0643\u062F \u0625\u0646 \u0645\u0634\u0627\u0631\u0643\u0629 \u0627\u0644\u0645\u0644\u0641 \xAB\u0623\u064A \u0634\u062E\u0635 \u0644\u062F\u064A\u0647 \u0627\u0644\u0631\u0627\u0628\u0637\xBB \u0648\u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A" }, { status: 422 });
    }
    return NextResponse.json({ error: "\u0645\u0642\u062F\u0631\u062A\u0634 \u0623\u062C\u064A\u0628 \u0627\u0644\u0645\u0644\u0641 \u0645\u0646 \u0627\u0644\u0644\u064A\u0646\u0643" + (lastStatus ? " (" + lastStatus + ")" : "") }, { status: 502 });
  } catch (e) {
    console.error("[books-proxy] error:", e);
    return NextResponse.json({ error: "\u0641\u0634\u0644 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u0644\u0641 \u0645\u0646 \u0627\u0644\u0644\u064A\u0646\u0643" }, { status: 500 });
  }
}
function streamPdfResponse(upstream, ct, len, fname, asDownload) {
  var headers = new Headers();
  headers.set("Content-Type", ct || "application/pdf");
  if (!isNaN(len) && len > 0) headers.set("Content-Length", String(len));
  headers.set("Cache-Control", "no-store");
  var safeName = String(fname || "").replace(/[\\/:*?"<>|\r\n]/g, " ").trim() || "book.pdf";
  headers.set("Content-Disposition", (asDownload ? "attachment" : "inline") + "; filename*=UTF-8''" + encodeURIComponent(safeName));
  headers.set("X-Proxy-Filename", encodeURIComponent(safeName));
  return new NextResponse(upstream.body, { status: 200, headers });
}
