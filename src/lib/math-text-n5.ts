var LATEX_KEEP_RE = /(\\(?:dfrac|tfrac|frac|cbrt|sqrt|times|div|text|left|right|beta|boxed|theta|therefore|thereis|binom|overline|underline|underbrace|vec|hat|widetilde|alpha|beta|gamma|delta|Delta|lambda|mu|rho|sigma|phi|omega|pi|pm|mp|le|ge|neq|nabla|notin|not|quad|approx|equiv|angle|circ|degree|cdot|infty|perp|parallel|triangle|sum|prod|int|lim))(?![a-zA-Z])/g;
export function cleanEscapeGarbage(input) {
  if (!input) return input;
  var s = String(input);
  var hasBackslash = s.indexOf("\\") !== -1;
  var hasMarker = s.indexOf("") !== -1;
  var hasFusedN = !hasBackslash && !hasMarker && (/([0-9a-zA-Z])n([a-hA-H][).:\-–])/.test(s) || /(\s)n([a-hA-H][).:\-–])/.test(s));
  if (!hasBackslash && !hasMarker && !hasFusedN) return input;
  s = s.replace(/\\u([0-9a-fA-F]{4})/g, function(_m, hex) {
    return String.fromCharCode(parseInt(hex, 16));
  });
  var kept = [];
  s = s.replace(LATEX_KEEP_RE, function(m) {
    kept.push(m);
    return "" + (kept.length - 1) + "";
  });
  s = s.replace(/\\r\\n/g, "\n");
  s = s.replace(/\\n/g, "\n");
  s = s.replace(/\\r/g, "\n");
  s = s.replace(/\\t/g, " ");
  s = s.replace(/\\([a-zA-Z])/g, "$1");
  var fusedN = s.match(/([0-9a-zA-Z])n([a-hA-H][).:\-–])/g);
  if (fusedN && fusedN.length >= 2) {
    s = s.replace(/([0-9a-zA-Z])n([a-hA-H][).:\-–])/g, "$1\n$2");
  }
  var fusedN2 = s.match(/\s?n([a-hA-H][).:\-–])/g);
  if (fusedN2 && fusedN2.length >= 2) {
    s = s.replace(/\s?n([a-hA-H][).:\-–])/g, "\n$1");
  }
  s = s.replace(/\\\\/g, "\n");
  s = s.replace(/\\([^\\])/g, "$1");
  s = s.replace(/\\+/g, "");
  s = s.replace(/\u0001(\d+)\u0001/g, function(_m, i) {
    return kept[Number(i)] || "";
  });
  s = s.replace(/\n{3,}/g, "\n\n");
  return s;
}
export function cleanTextDeep(node) {
  if (node == null) return { val: node, changed: false };
  if (typeof node === "string") {
    var cleaned = cleanEscapeGarbage(node);
    return { val: cleaned, changed: cleaned !== node };
  }
  if (Array.isArray(node)) {
    var arr = [];
    var ch = false;
    for (var i = 0; i < node.length; i++) {
      var r = cleanTextDeep(node[i]);
      arr.push(r.val);
      if (r.changed) ch = true;
    }
    return { val: arr, changed: ch };
  }
  if (typeof node === "object") {
    var out = {};
    var ch2 = false;
    for (var k in node) {
      if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
      var r2 = cleanTextDeep(node[k]);
      out[k] = r2.val;
      if (r2.changed) ch2 = true;
    }
    return { val: out, changed: ch2 };
  }
  return { val: node, changed: false };
}
