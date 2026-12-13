import { db } from "@/lib/db";
import { splitMergedRegion } from "@/lib/figure-demerger";
import { snapCropFromPx } from "@/lib/figure-locator";
var NAPI_CANVAS = ["@napi-rs", "canvas"].join("/");
var PDFJS_MAIN = ["pdfjs-dist", "legacy/build/pdf.mjs"].join("/");
var PDFJS_WORKER = ["pdfjs-dist", "legacy/build/pdf.worker.mjs"].join("/");
function smartBbox(bbox) {
  if (!bbox || typeof bbox !== "object") return null;
  var g = function(v) {
    var n = Number(v);
    return isFinite(n) ? n : NaN;
  };
  var x = g(bbox.x), y = g(bbox.y), w = g(bbox.w), h = g(bbox.h);
  if ([x, y, w, h].some(function(n) {
    return isNaN(n);
  })) return null;
  var maxV = Math.max(x, y, w, h);
  if (maxV > 1.5) {
    x = x / 1e3;
    y = y / 1e3;
    w = w / 1e3;
    h = h / 1e3;
  }
  if ((w <= 0 || w > 1.5) && x >= 0 && x <= 1 && w > x) {
    var w2 = w / 1e3;
    if (w2 > 0 && w2 <= 1) {
      w = w2 - x;
    }
  }
  if ((h <= 0 || h > 1.5) && y >= 0 && y <= 1 && h > y) {
    var h2 = h / 1e3;
    if (h2 > 0 && h2 <= 1) {
      h = h2 - y;
    }
  }
  x = Math.min(1, Math.max(0, x));
  y = Math.min(1, Math.max(0, y));
  w = Math.min(1, Math.max(0, w));
  h = Math.min(1, Math.max(0, h));
  if (w <= 5e-3 || h <= 5e-3) return null;
  if (x + w > 1) w = Math.max(0.01, 1 - x);
  if (y + h > 1) h = Math.max(0.01, 1 - y);
  return { x, y, w, h };
}
function collectTargets(questions) {
  var targets = [];
  if (!Array.isArray(questions)) return targets;
  questions.forEach(function(q) {
    if (!q) return;
    if (q.figure && q.figure.bbox && !q.figure.url) targets.push({ q, kind: "q", oi: -1 });
    if (Array.isArray(q.optionFigures)) {
      q.optionFigures.forEach(function(of, oi) {
        if (of && of.bbox && !of.url) targets.push({ q, kind: "of", oi });
      });
    }
  });
  return targets;
}
async function saveFigure(buf) {
  var media = await db.media.create({
    data: {
      filename: "figure-" + Date.now() + ".jpg",
      filePath: "exam-figures/" + Date.now() + "_server-crop.jpg",
      fileType: "image/jpeg",
      fileSize: String(buf.length),
      data: buf.toString("base64"),
      category: "exam-figures"
    }
  });
  return "/api/files/" + media.id;
}
function toBuffer(src) {
  if (src.buffer) return src.buffer;
  return Buffer.from(src.base64 || "", "base64");
}
function refineByContent(canvas, sx, sy, sw, sh) {
  var fallback = { x: sx, y: sy, w: sw, h: sh };
  try {
    var ctx = canvas.getContext("2d");
    if (!ctx || sw < 16 || sh < 16) return fallback;
    var img = ctx.getImageData(sx, sy, sw, sh);
    var d = img.data;
    var rowHas = new Uint8Array(sh);
    var colHas = new Uint8Array(sw);
    var step = sw > 1e3 ? 2 : 1;
    for (var y = 0; y < sh; y++) {
      var base = y * sw * 4;
      for (var x = 0; x < sw; x += step) {
        var i = base + x * 4;
        var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum < 236) {
          rowHas[y] = 1;
          colHas[x] = 1;
        }
      }
    }
    var top = -1, bottom = -1, left = -1, right = -1;
    for (var y2 = 0; y2 < sh; y2++) if (rowHas[y2]) {
      if (top < 0) top = y2;
      bottom = y2;
    }
    for (var x2 = 0; x2 < sw; x2++) if (colHas[x2]) {
      if (left < 0) left = x2;
      right = x2;
    }
    if (top < 0 || left < 0 || bottom < top || right < left) return fallback;
    var mX = Math.max(10, Math.round(0.015 * sw));
    var mY = Math.max(10, Math.round(0.015 * sh));
    var rx = Math.max(sx, sx + left - mX);
    var ry = Math.max(sy, sy + top - mY);
    var rEx = Math.min(sx + sw, sx + right + 1 + mX);
    var rEy = Math.min(sy + sh, sy + bottom + 1 + mY);
    var rw = rEx - rx, rh = rEy - ry;
    if (rw < 8 || rh < 8) return fallback;
    return { x: rx, y: ry, w: rw, h: rh };
  } catch (eR) {
    return fallback;
  }
}
export async function cropFiguresServerSide(src, questions) {
  var result = { cropped: 0, failed: 0, total: 0 };
  try {
    var targets = collectTargets(questions);
    result.total = targets.length;
    if (targets.length === 0) return result;
    if (Array.isArray(src.pages) && src.pages.length > 0) {
      var canvasByPage = {};
      var { createCanvas: cc1 } = await import(NAPI_CANVAS);
      for (var pi = 0; pi < src.pages.length; pi++) {
        var pg = src.pages[pi];
        if (!pg || typeof pg.n !== "number" || !pg.base64) continue;
        try {
          var pbuf = Buffer.from(pg.base64, "base64");
          if (!pbuf || pbuf.length === 0) continue;
          var { loadImage: li1 } = await import(NAPI_CANVAS);
          var pimg = await li1(pbuf);
          var pc = cc1(pimg.width, pimg.height);
          var pctx = pc.getContext("2d");
          pctx.fillStyle = "#ffffff";
          pctx.fillRect(0, 0, pc.width, pc.height);
          pctx.drawImage(pimg, 0, 0);
          canvasByPage[pg.n] = pc;
        } catch (eP) {
        }
      }
      var getFromPages = async function(pageNo) {
        return canvasByPage[pageNo] || null;
      };
      for (var tpi = 0; tpi < targets.length; tpi++) {
        var okP = await cropOne(targets[tpi], getFromPages);
        if (okP) result.cropped++;
        else result.failed++;
      }
      return result;
    }
    var buf = toBuffer(src);
    if (!buf || buf.length === 0) {
      result.failed = targets.length;
      return result;
    }
    var mime = String(src.mime || "");
    var name = String(src.name || "");
    var isPdf = mime.indexOf("pdf") !== -1 || /\.pdf$/i.test(name);
    if (!isPdf) {
      var imgCanvas = await imageToCanvas(buf);
      if (!imgCanvas) {
        result.failed = targets.length;
        return result;
      }
      for (var ti = 0; ti < targets.length; ti++) {
        var ok = await cropOne(targets[ti], async function() {
          return imgCanvas;
        });
        if (ok) result.cropped++;
        else result.failed++;
      }
      return result;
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
      result.failed = targets.length;
      return result;
    }
    try {
      var numPages = Number(doc.numPages) || 0;
      var pageCache = {};
      var getPage = async function(pageNo) {
        if (pageCache[pageNo]) return pageCache[pageNo];
        var n = pageNo;
        if (n < 1) n = 1;
        if (numPages > 0 && n > numPages) n = numPages;
        try {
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
          pageCache[pageNo] = canvas;
          return canvas;
        } catch (ePage) {
          return null;
        }
      };
      for (var i = 0; i < targets.length; i++) {
        var ok2 = await cropOne(targets[i], getPage);
        if (ok2) result.cropped++;
        else result.failed++;
      }
    } finally {
      try {
        doc.destroy();
      } catch (eD) {
      }
    }
    return result;
  } catch (eAll) {
    result.failed = result.total - result.cropped;
    return result;
  }
}
async function cropOne(tgt, getPageCanvas) {
  try {
    var q = tgt.q;
    var fig = tgt.kind === "q" ? q.figure : q.optionFigures[tgt.oi] || null;
    var bbox = smartBbox(fig && fig.bbox);
    if (!bbox) return false;
    var page = parseInt(String(fig && fig.page || q.sourcePage || 1), 10) || 1;
    var pageCanvas = await getPageCanvas(page);
    if (!pageCanvas) return false;
    var { createCanvas } = await import(NAPI_CANVAS);
    var padFrac = tgt.kind === "q" ? 0.025 : 0.012;
    var pW = pageCanvas.width, pH = pageCanvas.height;
    var sx = Math.max(0, Math.floor((bbox.x - padFrac) * pW));
    var sy = Math.max(0, Math.floor((bbox.y - padFrac) * pH));
    var ex = Math.min(pW, Math.ceil((bbox.x + bbox.w + padFrac) * pW));
    var ey = Math.min(pH, Math.ceil((bbox.y + bbox.h + padFrac) * pH));
    var sw = ex - sx, sh = ey - sy;
    if (sw < 8 || sh < 8) return false;
    var reg = refineByContent(pageCanvas, sx, sy, sw, sh);
    var regD = splitMergedRegion(function(gx, gy, gw, gh) {
      try {
        var gctx = pageCanvas.getContext("2d");
        if (!gctx) return null;
        var gimg = gctx.getImageData(gx, gy, gw, gh);
        return { d: gimg.data, w: gimg.width, h: gimg.height };
      } catch (eG) {
        return null;
      }
    }, reg, { x0: bbox.x * pW, y0: bbox.y * pH, x1: (bbox.x + bbox.w) * pW, y1: (bbox.y + bbox.h) * pH });
    sx = regD.x;
    sy = regD.y;
    sw = regD.w;
    sh = regD.h;
    if (sw < 8 || sh < 8) return false;
    try {
      var { createCanvas: ccA } = await import(NAPI_CANVAS);
      var longestA = Math.max(pageCanvas.width, pageCanvas.height) || 1;
      var scaleA = Math.min(1, 760 / longestA);
      var wA = Math.max(8, Math.round(pageCanvas.width * scaleA));
      var hA = Math.max(8, Math.round(pageCanvas.height * scaleA));
      var cA = ccA(wA, hA);
      var ctxA = cA.getContext("2d");
      ctxA.fillStyle = "#ffffff";
      ctxA.fillRect(0, 0, wA, hA);
      ctxA.drawImage(pageCanvas, 0, 0, wA, hA);
      var imgA = ctxA.getImageData(0, 0, wA, hA);
      var snapS = snapCropFromPx({ d: imgA.data, w: wA, h: hA }, bbox, { x: sx, y: sy, w: sw, h: sh });
      if (snapS) {
        sx = snapS.x;
        sy = snapS.y;
        sw = snapS.w;
        sh = snapS.h;
      }
    } catch (eInkS) {
    }
    var scale = Math.min(1, 1600 / Math.max(sw, sh));
    var outW = Math.max(8, Math.round(sw * scale));
    var outH = Math.max(8, Math.round(sh * scale));
    var out = createCanvas(outW, outH);
    var octx = out.getContext("2d");
    octx.fillStyle = "#ffffff";
    octx.fillRect(0, 0, outW, outH);
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.drawImage(pageCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
    var outBuf = out.toBuffer("image/jpeg", 0.92);
    if (!outBuf || outBuf.length < 100) return false;
    var url = await saveFigure(outBuf);
    if (tgt.kind === "q") {
      q.figure = Object.assign({}, q.figure, { url });
    } else {
      var ofs = Array.isArray(q.optionFigures) ? q.optionFigures : [];
      while (ofs.length <= tgt.oi) ofs.push(null);
      ofs[tgt.oi] = Object.assign({}, ofs[tgt.oi] || {}, { url, bbox: fig.bbox, page: fig.page || q.sourcePage || 1 });
      q.optionFigures = ofs;
    }
    return true;
  } catch (e1) {
    return false;
  }
}
async function imageToCanvas(buf) {
  try {
    var { createCanvas, loadImage } = await import(NAPI_CANVAS);
    var img = await loadImage(buf);
    var canvas = createCanvas(img.width, img.height);
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return canvas;
  } catch (e) {
    return null;
  }
}
