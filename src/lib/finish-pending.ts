import { db } from "@/lib/db";
import {
  ensureResultColumns,
  splitQuestions,
  mcqContrib,
  applyOverrides,
  sumMax,
  gradeWritingDecisive
} from "@/lib/regrade-core";
import { resolveQuestionsForStudent } from "@/lib/exam-models";
import { notifyStudent } from "@/lib/notify";
import { notifyParentsOfResult } from "@/lib/parent-notify";
var _healNotified = {};
async function healNotifyHomework(res, hwTitle, finalScore, finalMax, mergedVerdicts, allWriting) {
  try {
    var key = "hw:" + String(res.id);
    if (_healNotified[key]) return;
    var stillPending = allWriting.some(function(it) {
      var v = mergedVerdicts.find(function(g) {
        return g && g.origIdx === it.origIdx;
      });
      return verdictNeedsWork(v);
    });
    if (stillPending) return;
    _healNotified[key] = true;
    var sid = String(res.studentId || "");
    var t = String(hwTitle || "\u0648\u0627\u062C\u0628");
    var s = Number(finalScore) || 0;
    var m = Number(finalMax) || 0;
    var pct = m > 0 ? Math.round(s / m * 100) : 0;
    await notifyStudent(sid, "homework_result", "\u2705 \u0646\u062A\u064A\u062C\u0629 \u0648\u0627\u062C\u0628\u0643 \u0638\u0647\u0631\u062A", "\u0648\u0627\u062C\u0628 \xAB" + t + "\xBB \u2014 \u062F\u0631\u062C\u062A\u0643: " + s + " \u0645\u0646 " + m + " (" + pct + "%) \u2014 \u0627\u0641\u062A\u062D \u062A\u0627\u0628 \u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A \u0648\u0634\u0648\u0641 \u062A\u0641\u0627\u0635\u064A\u0644 \u0625\u062C\u0627\u0628\u0627\u062A\u0643");
    await notifyParentsOfResult({ studentId: sid, kind: "homework", title: t, score: s, maxScore: m });
  } catch (e) {
    console.error("[finish-pending] hw heal notify error (ignored):", e);
  }
}
async function healNotifyExam(res, exTitle, finalScore, finalMax, mergedVerdicts, allWriting) {
  try {
    var key = "ex:" + String(res.id);
    if (_healNotified[key]) return;
    var stillPending = allWriting.some(function(it) {
      var v = mergedVerdicts.find(function(g) {
        return g && g.origIdx === it.origIdx;
      });
      return verdictNeedsWork(v);
    });
    if (stillPending) return;
    _healNotified[key] = true;
    var sid = String(res.studentId || "");
    var t = String(exTitle || "\u0627\u0645\u062A\u062D\u0627\u0646");
    var s = Number(finalScore) || 0;
    var m = Number(finalMax) || 0;
    var pct = m > 0 ? Math.round(s / m * 100) : 0;
    await notifyStudent(sid, "exam_result", "\u{1F3AF} \u0646\u062A\u064A\u062C\u0629 \u0627\u0645\u062A\u062D\u0627\u0646\u0643 \u0638\u0647\u0631\u062A", "\u0627\u0645\u062A\u062D\u0627\u0646 \xAB" + t + "\xBB \u2014 \u062F\u0631\u062C\u062A\u0643: " + s + " \u0645\u0646 " + m + " (" + pct + "%) \u2014 \u0627\u0641\u062A\u062D \u062A\u0627\u0628 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0648\u0634\u0648\u0641 \u062A\u0641\u0627\u0635\u064A\u0644 \u0625\u062C\u0627\u0628\u0627\u062A\u0643");
    await notifyParentsOfResult({ studentId: sid, kind: "exam", title: t, score: s, maxScore: m });
  } catch (e) {
    console.error("[finish-pending] exam heal notify error (ignored):", e);
  }
}
export function verdictNeedsWork(v) {
  if (!v) return true;
  if (v.gradingStatus !== "graded") return true;
  if (v.needsGrading === true) return true;
  if (v.awardedPoints === void 0 || v.awardedPoints === null) return true;
  var ans = String(v.answer || "");
  if (ans.indexOf("[\u{1F4F7}") !== -1) {
    var fb = String(v.aiFeedback || v.feedback || "");
    if (!fb) return true;
  }
  return false;
}
var inFlight = {};
function parseVerdicts(raw) {
  try {
    var parsed = raw ? typeof raw === "string" ? JSON.parse(raw) : raw : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}
function parseAnswers(raw) {
  try {
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}
function computeScore(parts, mergedVerdicts, answers, overridesJson, fallbackMax) {
  var mcqResult = mcqContrib(parts.mcq, answers);
  var overrideContrib = applyOverrides(mergedVerdicts, overridesJson, parts.all, 5);
  var contrib = Object.assign({}, mcqResult.contrib);
  mergedVerdicts.forEach(function(g) {
    if (g && g.origIdx !== void 0) contrib[String(g.origIdx)] = Number(g.awardedPoints) || 0;
  });
  Object.keys(overrideContrib).forEach(function(k) {
    contrib[k] = overrideContrib[k];
  });
  var score = 0;
  Object.keys(contrib).forEach(function(k) {
    score += contrib[k] || 0;
  });
  var maxScore = sumMax(parts.all, parts.mcq.length, mergedVerdicts);
  if (!maxScore) maxScore = fallbackMax || 1;
  return { score, maxScore };
}
export async function finishPendingForHomeworkResult(resultId) {
  var lock = "hw:" + resultId;
  if (inFlight[lock]) return null;
  inFlight[lock] = true;
  try {
    await ensureResultColumns();
    var rows = await db.$queryRawUnsafe(
      "SELECT id, homeworkId, studentId, score, maxScore, answers, writingResults, gradeOverrides FROM HomeworkResult WHERE id = ? LIMIT 1",
      resultId
    );
    if (!rows || rows.length === 0) return null;
    var res = rows[0];
    var hwRows = await db.$queryRawUnsafe(
      "SELECT id, title, questions FROM Homework WHERE id = ? LIMIT 1",
      res.homeworkId
    );
    if (!hwRows || hwRows.length === 0) return null;
    var rawQ = [];
    try {
      rawQ = typeof hwRows[0].questions === "string" ? JSON.parse(hwRows[0].questions) : hwRows[0].questions;
      if (!Array.isArray(rawQ)) rawQ = [];
    } catch (e) {
      rawQ = [];
    }
    var parts = splitQuestions(rawQ);
    if (parts.writing.length === 0) return null;
    var answers = parseAnswers(res.answers);
    var verdicts = parseVerdicts(res.writingResults);
    var byIdx = {};
    verdicts.forEach(function(v2) {
      if (v2 && v2.origIdx !== void 0) byIdx[String(v2.origIdx)] = v2;
    });
    var pendingItems = parts.writing.filter(function(it) {
      return verdictNeedsWork(byIdx[String(it.origIdx)]);
    });
    if (pendingItems.length === 0) return { graded: 0, score: Number(res.score) || 0 };
    var gradedCount = 0;
    for (var i = 0; i < pendingItems.length; i++) {
      var item = pendingItems[i];
      try {
        var one = await gradeWritingDecisive([item], answers);
        var v = one && one.verdicts && one.verdicts[0] ? one.verdicts[0] : null;
        if (v) {
          if (v.origIdx === void 0) v.origIdx = item.origIdx;
          byIdx[String(item.origIdx)] = v;
          gradedCount++;
        }
      } catch (e) {
        console.error("[finish-pending] hw grade one error:", e);
      }
      var merged = parts.writing.map(function(it) {
        return byIdx[String(it.origIdx)];
      }).filter(Boolean);
      var sc = computeScore(parts, merged, answers, res.gradeOverrides, res.maxScore);
      try {
        await db.$executeRawUnsafe(
          "UPDATE HomeworkResult SET score = ?, maxScore = ?, writingResults = ? WHERE id = ?",
          sc.score,
          sc.maxScore,
          JSON.stringify(merged),
          resultId
        );
      } catch (pErr) {
        console.error("[finish-pending] hw persist error:", pErr);
      }
    }
    var finalRows = await db.$queryRawUnsafe(
      "SELECT score FROM HomeworkResult WHERE id = ? LIMIT 1",
      resultId
    );
    if (gradedCount > 0) {
      var mergedAll = parts.writing.map(function(it) {
        return byIdx[String(it.origIdx)];
      }).filter(Boolean);
      var finalSc = finalRows && finalRows.length ? Number(finalRows[0].score) || 0 : 0;
      await healNotifyHomework(res, String(hwRows[0].title || ""), finalSc, Number(res.maxScore) || 0, mergedAll, parts.writing);
    }
    return { graded: gradedCount, score: finalRows && finalRows.length ? Number(finalRows[0].score) || 0 : 0 };
  } catch (e) {
    console.error("[finish-pending] hw error:", e);
    return null;
  } finally {
    delete inFlight[lock];
  }
}
export async function finishPendingForExamResult(resultId) {
  var lock = "ex:" + resultId;
  if (inFlight[lock]) return null;
  inFlight[lock] = true;
  try {
    await ensureResultColumns();
    var rows = await db.$queryRawUnsafe(
      "SELECT id, examId, studentId, score, maxScore, answers, writingGrades, writingResults, gradeOverrides FROM ExamResult WHERE id = ? LIMIT 1",
      resultId
    );
    if (!rows || rows.length === 0) return null;
    var res = rows[0];
    var examRows = await db.$queryRawUnsafe(
      "SELECT id, title, questions, models, modelMode, fixedModel FROM Exam WHERE id = ? LIMIT 1",
      res.examId
    );
    if (!examRows || examRows.length === 0) return null;
    var rawQ = resolveQuestionsForStudent(examRows[0], res.studentId, res.examId);
    var parts = splitQuestions(rawQ);
    if (parts.writing.length === 0) return null;
    var answers = parseAnswers(res.answers);
    var verdicts = parseVerdicts(res.writingGrades);
    if (verdicts.length === 0) verdicts = parseVerdicts(res.writingResults);
    var byIdx = {};
    verdicts.forEach(function(v2) {
      if (v2 && v2.origIdx !== void 0) byIdx[String(v2.origIdx)] = v2;
    });
    var pendingItems = parts.writing.filter(function(it) {
      return verdictNeedsWork(byIdx[String(it.origIdx)]);
    });
    if (pendingItems.length === 0) return { graded: 0, score: Number(res.score) || 0 };
    var gradedCount = 0;
    for (var i = 0; i < pendingItems.length; i++) {
      var item = pendingItems[i];
      try {
        var one = await gradeWritingDecisive([item], answers);
        var v = one && one.verdicts && one.verdicts[0] ? one.verdicts[0] : null;
        if (v) {
          if (v.origIdx === void 0) v.origIdx = item.origIdx;
          byIdx[String(item.origIdx)] = v;
          gradedCount++;
        }
      } catch (e) {
        console.error("[finish-pending] exam grade one error:", e);
      }
      var merged = parts.writing.map(function(it) {
        return byIdx[String(it.origIdx)];
      }).filter(Boolean);
      var sc = computeScore(parts, merged, answers, res.gradeOverrides, res.maxScore);
      try {
        await db.$executeRawUnsafe(
          "UPDATE ExamResult SET score = ?, maxScore = ?, writingGrades = ?, writingResults = ? WHERE id = ?",
          sc.score,
          sc.maxScore,
          JSON.stringify(merged),
          JSON.stringify(merged),
          resultId
        );
      } catch (pErr) {
        console.error("[finish-pending] exam persist error:", pErr);
      }
    }
    var finalRows = await db.$queryRawUnsafe(
      "SELECT score FROM ExamResult WHERE id = ? LIMIT 1",
      resultId
    );
    if (gradedCount > 0) {
      var mergedAllEx = parts.writing.map(function(it) {
        return byIdx[String(it.origIdx)];
      }).filter(Boolean);
      var finalScEx = finalRows && finalRows.length ? Number(finalRows[0].score) || 0 : 0;
      await healNotifyExam(res, String(examRows[0].title || ""), finalScEx, Number(res.maxScore) || 0, mergedAllEx, parts.writing);
    }
    return { graded: gradedCount, score: finalRows && finalRows.length ? Number(finalRows[0].score) || 0 : 0 };
  } catch (e) {
    console.error("[finish-pending] exam error:", e);
    return null;
  } finally {
    delete inFlight[lock];
  }
}
export async function homeworkResultHasPending(resultId) {
  try {
    var rows = await db.$queryRawUnsafe(
      "SELECT writingResults FROM HomeworkResult WHERE id = ? LIMIT 1",
      resultId
    );
    if (!rows || rows.length === 0) return false;
    var verdicts = parseVerdicts(rows[0].writingResults);
    if (verdicts.length === 0) return false;
    for (var i = 0; i < verdicts.length; i++) {
      if (verdictNeedsWork(verdicts[i])) return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}
export async function firstPendingExamResultId(resultIds) {
  if (!resultIds || resultIds.length === 0) return null;
  try {
    var placeholders = resultIds.map(function() {
      return "?";
    }).join(",");
    var rows = await db.$queryRawUnsafe(
      "SELECT id, writingGrades FROM ExamResult WHERE id IN (" + placeholders + ")",
      resultIds
    );
    for (var i = 0; i < (rows || []).length; i++) {
      var verdicts = parseVerdicts(rows[i].writingGrades);
      for (var j = 0; j < verdicts.length; j++) {
        if (verdictNeedsWork(verdicts[j])) return String(rows[i].id);
      }
    }
  } catch (e) {
  }
  return null;
}
export async function firstPendingHomeworkResultId(resultIds) {
  if (!resultIds || resultIds.length === 0) return null;
  try {
    var placeholders = resultIds.map(function() {
      return "?";
    }).join(",");
    var rows = await db.$queryRawUnsafe(
      "SELECT id, writingResults FROM HomeworkResult WHERE id IN (" + placeholders + ")",
      resultIds
    );
    for (var i = 0; i < (rows || []).length; i++) {
      var verdicts = parseVerdicts(rows[i].writingResults);
      for (var j = 0; j < verdicts.length; j++) {
        if (verdictNeedsWork(verdicts[j])) return String(rows[i].id);
      }
    }
  } catch (e) {
  }
  return null;
}
