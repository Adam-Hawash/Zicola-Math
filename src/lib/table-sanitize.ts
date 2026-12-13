function isBlankCell(cell) {
  return !!(cell && typeof cell === "object" && cell.blank === true);
}
export function tableIsFullyAnswered(table) {
  var t = table;
  if (!t || !Array.isArray(t.rows)) return false;
  var anyCell = false;
  for (var r = 0; r < t.rows.length; r++) {
    var row = t.rows[r];
    if (!Array.isArray(row)) continue;
    for (var c = 0; c < row.length; c++) {
      var cell = row[c];
      var txt = cell && typeof cell === "object" ? String(cell.t || "") : String(cell || "");
      if (isBlankCell(cell) || txt.trim() === "") return false;
      anyCell = true;
    }
  }
  return anyCell;
}
export function blankOutTable(table) {
  var t = table;
  var rows = Array.isArray(t.rows) ? t.rows : [];
  return {
    headers: t.headers,
    rows: rows.map(function(row) {
      var arr = Array.isArray(row) ? row : [];
      return arr.map(function() {
        return { t: "", blank: true };
      });
    })
  };
}
export function sanitizeTableForStudent(table) {
  if (tableIsFullyAnswered(table)) return blankOutTable(table);
  return table;
}
export function sanitizeQuestionsForStudent(questions) {
  if (!Array.isArray(questions)) return questions;
  return questions.map(function(q) {
    if (!q || typeof q !== "object") return q;
    var qq = q;
    if (!qq.table) return q;
    return Object.assign({}, qq, { table: sanitizeTableForStudent(qq.table) });
  });
}
export function questionsJsonForStudent(raw) {
  if (raw === null || raw === void 0) return raw;
  var str = typeof raw === "string" ? raw : String(raw);
  if (!str.trim()) return raw;
  try {
    var parsed = JSON.parse(str);
    return JSON.stringify(sanitizeQuestionsForStudent(parsed));
  } catch (e) {
    return raw;
  }
}
