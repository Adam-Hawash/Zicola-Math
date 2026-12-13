export function hasVisualOptions(q) {
  if (!q || typeof q !== "object") return false;
  if (!Array.isArray(q.optionFigures)) return false;
  return q.optionFigures.some(function(of) {
    return of && typeof of === "object" && (of.url || of.bbox);
  });
}
export function isWritingQuestion(q) {
  if (!q || typeof q !== "object") return true;
  if (hasVisualOptions(q)) return false;
  if (Array.isArray(q.options) && q.options.length > 0) {
    var allNA = q.options.every(function(o) {
      return !o || o === "N/A" || o === "\u0644\u0627 \u064A\u0648\u062C\u062F" || String(o).trim() === "";
    });
    return allNA;
  }
  return true;
}
var OPT_FAMILIES = [
  {
    name: "latin",
    re: /(?:^|[\n\s(•\-–—])(([a-hA-H])\s*[).:\-–\]]\s*)/g,
    order: function(s) {
      return "abcdefgh".indexOf(String(s).toLowerCase());
    }
  },
  {
    name: "arabic",
    re: /(?:^|[\n\s(•\-–—])(([أ-ه])\s*[).:\-–]\s*)/g,
    order: function(s) {
      return "\u0623\u0628\u062C\u062F\u0647".indexOf(String(s));
    }
  },
  {
    name: "digit",
    re: /(?:^|[\n\s(•\-–—])(([1-6])\s*[).:\-–\]]\s*)/g,
    order: function(s) {
      return parseInt(String(s), 10) - 1;
    }
  }
];
function findOptionRun(text) {
  var best = null;
  for (var fi = 0; fi < OPT_FAMILIES.length; fi++) {
    var fam = OPT_FAMILIES[fi];
    fam.re.lastIndex = 0;
    var all = [];
    var m;
    while ((m = fam.re.exec(text)) !== null) {
      var full = m[1];
      var sym = m[2];
      var ord = fam.order(sym);
      if (ord < 0) continue;
      var idx = m.index + m[0].indexOf(full);
      all.push({ idx, len: full.length, sym, order: ord });
      if (m[0].length === 0) fam.re.lastIndex++;
    }
    if (all.length < 2) continue;
    all.sort(function(a, b) {
      return a.idx - b.idx;
    });
    var run = [];
    var bestRun = [];
    for (var i = 0; i < all.length; i++) {
      if (run.length === 0 || all[i].order === run[run.length - 1].order + 1) {
        run.push(all[i]);
        if (run.length > bestRun.length) bestRun = run.slice();
      } else if (all[i].order === run[run.length - 1].order) {
        continue;
      } else {
        run = [all[i]];
      }
    }
    if (bestRun.length >= 2) {
      var latW = fam.name === "latin" ? 1 : 0;
      var better = !best || bestRun.length > best.marks.length || bestRun.length === best.marks.length && fam.name === "latin" && best.family !== "latin";
      if (better) best = { family: fam.name, first: bestRun[0], marks: bestRun };
      void latW;
    }
  }
  return best;
}
export function splitEmbeddedOptions(q) {
  try {
    if (!q || typeof q !== "object") return q;
    var hasRealOpts = Array.isArray(q.options) && q.options.some(function(o) {
      return String(o == null ? "" : o).trim() !== "";
    });
    if (hasRealOpts) return q;
    if (hasVisualOptions(q)) return q;
    var text = String(q.question || q.q || "");
    if (text.length < 12) return q;
    var run = findOptionRun(text);
    if (!run || run.marks.length < 2) return q;
    var stem = text.substring(0, run.first.idx).trim();
    if (stem.length < 6) return q;
    var segs = [];
    for (var i = 0; i < run.marks.length; i++) {
      var start = run.marks[i].idx + run.marks[i].len;
      var end = i + 1 < run.marks.length ? run.marks[i + 1].idx : text.length;
      segs.push(text.substring(start, end).replace(/[\n\r]+/g, " ").trim());
    }
    if (segs.length > 8) segs = segs.slice(0, 8);
    var anySeg = segs.some(function(s) {
      return s !== "";
    });
    if (!anySeg && !q.figure) return q;
    var out = Object.assign({}, q);
    out.question = stem;
    out.options = segs;
    out.type = "mcq";
    var corr = typeof q.correct === "number" ? q.correct : parseInt(String(q.correct), 10) || -1;
    out.correct = corr >= 0 && corr < segs.length ? corr : -1;
    if (Array.isArray(q.optionFigures) && q.optionFigures.length > 0) {
      var ofs = q.optionFigures.slice(0, segs.length);
      while (ofs.length < segs.length) ofs.push(null);
      out.optionFigures = ofs;
    } else if (q.figure && q.figure.bbox) {
      out._figureSplitPending = segs.length;
    }
    return out;
  } catch (e) {
    return q;
  }
}
