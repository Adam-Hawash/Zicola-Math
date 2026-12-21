// @ts-nocheck
import { NextResponse } from "next/server";
import { callGemini as callGeminiCentral, hasGeminiKey } from "@/lib/gemini";
import { repairCorruptMath } from "@/lib/math-text";
import { parseAIJsonArrayRobust } from "@/lib/ai-json";
import { isWritingQuestion } from "@/lib/question-figures";
import { cleanTextDeep } from "@/lib/math-text-n5";
import { splitEmbeddedOptions } from "@/lib/question-split";
import { verifyAdminRequest } from "@/lib/admin-session";
export const runtime = "nodejs";
export const maxDuration = 180;
var MAX_PAGES_PER_REQUEST = 30;
var BATCH_SIZE = 5;
function normalizeMath(s) {
  if (!s) return s;
  var out = repairCorruptMath(String(s));
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, "$1").replace(/\$([^$\n]+?)\$/g, "$1");
  out = out.replace(/\\left\s*/g, "").replace(/\\right\s*/g, "");
  out = out.replace(/\\frac\s*\{\s*\(([^{}]*)\)\s*\}\s*\{\s*\(([^{}]*)\)\s*\}/g, "\\frac{$1}{$2}");
  return out;
}
function parseAIJsonArray(text) {
  return parseAIJsonArrayRobust(text);
}
function stripDataUrl(img) {
  return String(img || "").replace(/^data:[^;]+;base64,/, "");
}
function buildPagesPrompt(pageNumbers, mode, count) {
  var lines = [];
  var pagesLabel = pageNumbers.join(", ");
  lines.push("You are an expert math teacher reading PHOTOGRAPHED PAGES of a printed textbook/workbook.");
  lines.push("\u0633\u0648\u0641 \u0623\u0639\u0637\u064A\u0643 \u0635\u0648\u0631\u0627\u064B \u0644\u0635\u0641\u062D\u0627\u062A \u0645\u0646 \u0643\u062A\u0627\u0628 \u0645\u062F\u0631\u0633\u064A \u0645\u0637\u0628\u0648\u0639. \u0627\u0633\u062A\u062E\u0631\u062C \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0645\u0637\u0628\u0648\u0639\u0629 \u0643\u0645\u0627 \u0647\u064A \u062A\u0645\u0627\u0645\u0627\u064B.");
  lines.push("The images below are pages: " + pagesLabel + " \u2014 each image is labeled \xAB\u0635\u0641\u062D\u0629 N / Page N\xBB.");
  if (mode === "top") {
    lines.push("TASK: From THESE pages extract only the MOST IMPORTANT, exam-typical questions (about " + count + " across the whole book \u2014 so from these pages pick the best ones), in the original book order.");
    lines.push("\u0627\u0644\u0645\u0637\u0644\u0648\u0628: \u0623\u0647\u0645 \u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0641\u064A \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u062F\u064A \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628.");
  } else {
    lines.push("TASK: Extract EVERY question printed on these pages, EXACTLY as printed, in the ORIGINAL BOOK ORDER (page by page, top to bottom).");
    lines.push("\u0627\u0644\u0645\u0637\u0644\u0648\u0628: \u0643\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0644\u064A \u0641\u064A \u0627\u0644\u0635\u0641\u062D\u0627\u062A \u062F\u064A \u0628\u0627\u0644\u0638\u0628\u0637 \u0648\u0628\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0643\u062A\u0627\u0628.");
  }
  lines.push("");
  lines.push("HARD RULES (follow exactly):");
  lines.push("- Extract ONLY questions that actually exist on the pages. Do NOT invent, add, solve-as-new, or rephrase questions.");
  lines.push('- MCQ: the page shows answer CHOICES under the question. Options must be the option TEXT ONLY \u2014 no letter prefixes (no "A)", no "(1)", no numbering). "correct" = the 0-based index of the correct option. If the correct answer is NOT printed anywhere on these pages set correct: -1 and write the full solution in modelAnswer.');
  lines.push('- WRITING: no choices printed under the question. Set type "writing", options [], correct: -1, modelAnswer = complete step-by-step solution, acceptedAnswers = array of acceptable final answers.');
  lines.push("- IGNORE page headers, footers, page numbers, logos, advertisements, and decorations.");
  lines.push('- A question that spans two pages = ONE question; set "sourcePage" to the FIRST page it appears on.');
  lines.push('- EVERY question object MUST include "sourcePage": the page number the question appears on (from the labels).');
  lines.push("");
  lines.push("WORKSHEET STRUCTURE (very important \u2014 many worksheet questions contain TABLES and GRAPHS):");
  lines.push('- TABLES: if a question shows a printed table, return "table" reproducing it EXACTLY: {"headers":["x","f(x)","(x, f(x))"],"rows":[[{"t":"-2"},{"t":"","blank":true},{"t":"","blank":true}]]}.');
  lines.push('  * Printed cells \u2192 {"t":"<exact printed text>"}. Cells the STUDENT must fill \u2192 {"t":"","blank":true}.');
  lines.push("  * Do NOT blank printed cells, and do NOT fill the blank cells \u2014 the student writes inside them.");
  lines.push('  * HARD RULE (2026-\u064855): the table must look EXACTLY like the printed page. Any cell that is EMPTY in the source MUST be {"t":"","blank":true}. You are FORBIDDEN to solve the table or write computed values into empty cells \u2014 the answers belong ONLY in modelAnswer (e.g. "f(-1)=5, f(0)=3"). A table where every cell has a value while the printed one had empty cells is a CRITICAL error.');
  lines.push('HARD RULE \u2014 FIGURES: for EVERY question (and every MCQ option) that contains or depends on any drawing, graph, plotted curve, geometric shape, diagram, chart, or image-based table: you MUST return figure/optionFigures data: question-level "figure":{"page":N,"bbox":{"x":..,"y":..,"w":..,"h":..}} and option-level "optionFigures":[{"page":N,"bbox":{"x":..,"y":..,"w":..,"h":..}} or null, ...] aligned with the options array.');
  lines.push("bbox = tight rectangle around the drawing INCLUDING its axes/labels, as FRACTIONS of the whole page image (each value 0..1, x/y = top-left corner, w/h = size of the rectangle).");
  lines.push('NEVER convert a drawing into text: do NOT describe the graph, do NOT write coordinate tables or step-by-step plotting inside question text or modelAnswer. modelAnswer = concise final results only (example: "axis of symmetry: x = 3, maximum value = 4").');
  lines.push("If unsure whether something is a figure, treat it AS a figure. Options that are pure images get empty string text plus their optionFigures entry.");
  lines.push('IMAGE-CHOICE RULE (2026-W45 \u2014 mandatory): a question whose choices are PICTURES / FIGURES (not text) is STILL "mcq" \u2014 NEVER "writing". Return "options" as empty strings with the SAME length as the picture-choices and put each picture in "optionFigures" aligned by index.');
  lines.push('- modelAnswer must include the expected table values when applicable (e.g. "f(-1)=5, f(0)=3 \u2192 points (-1,5), (0,3)").');
  lines.push("- MATH FORMAT (the platform renders it as real math): powers as x^2; EVERY fraction as \\frac{numerator}{denominator} (NEVER a/b, and do NOT wrap the whole numerator/denominator in parentheses); square root \u221A, cube root \u221B, \xD7 \xF7 \u03C0 \u2264 \u2265 \u2260 \u2248 \u2220 \xB0. No $ signs, no other LaTeX, no markdown.");
  lines.push("- ALL output text in English (same as the rest of the platform).");
  lines.push("");
  lines.push("Return ONE single valid JSON array \u2014 no text before or after, no markdown fences. Shape:");
  lines.push('[{"type":"mcq","question":"...","options":["opt1","opt2","opt3","opt4"],"optionFigures":[null,null,{"page":' + (pageNumbers[0] || 1) + ',"bbox":{"x":0.1,"y":0.2,"w":0.2,"h":0.15}},null],"correct":0,"points":1,"modelAnswer":"step by step solution","sourcePage":' + (pageNumbers[0] || 1) + '},{"type":"writing","question":"...","options":[],"correct":-1,"points":5,"modelAnswer":"full solution","acceptedAnswers":["5","x=5"],"sourcePage":' + (pageNumbers[0] || 1) + ',"table":{"headers":["x","f(x)"],"rows":[[{"t":"-1"},{"t":"","blank":true}]]},"figure":{"page":' + (pageNumbers[0] || 1) + ',"bbox":{"x":0.05,"y":0.3,"w":0.4,"h":0.35}}}]');
  return lines.join("\n");
}
function buildSelectTopPrompt(count) {
  var lines = [];
  lines.push('You are an exam editor. Below is a JSON array of math questions extracted from a textbook IN ORIGINAL BOOK ORDER (each may carry "sourcePage").');
  lines.push("TASK: select the " + count + " MOST IMPORTANT, exam-typical questions from the array and return ONLY those, as a JSON array, PRESERVING the original book order and the ORIGINAL objects EXACTLY (pure selection/filter \u2014 do NOT rewrite, rename fields, translate, or add anything).");
  lines.push("\u0627\u062E\u062A\u0631 \u0623\u0647\u0645 \u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0641\u0642\u0637 \u2014 \u0628\u0646\u0641\u0633 \u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0643\u062A\u0627\u0628 \u2014 \u0645\u0646 \u063A\u064A\u0631 \u0623\u064A \u062A\u0639\u062F\u064A\u0644 \u0639\u0644\u0649 \u0627\u0644\u0646\u0635\u0648\u0635.");
  lines.push("If the array has fewer than " + count + " questions, return the whole array unchanged.");
  lines.push("Return ONE single valid JSON array \u2014 no text before or after, no markdown fences.");
  return lines.join("\n");
}
async function callGeminiParts(parts) {
  var result = await callGeminiCentral({
    parts,
    /* (و51) JSON mode — منع أي JSON مكسور من المصدر */
    /* (Z-40b) 65536 بدل 16384 — التشغيلات الغنية بالأسئلة كانت بتفصل الـ JSON
       فيفشل التحليل ويتعاد النداء كله = ضعف الوقت. thinking متلمسش زي ما Z-40 ثبّتها */
    generationConfig: { temperature: 0.1, maxOutputTokens: 65536, response_mime_type: "application/json" },
    timeoutMs: 9e4
  });
  if (result.ok) return { ok: true, text: result.text };
  console.error("[AI Extract Pages] Gemini failed:", result.error);
  return { ok: false, error: result.error || "unknown" };
}
function finalizeQuestion(q) {
  if (!q || typeof q !== "object") return null;
  q = splitEmbeddedOptions(q);
  var qText = normalizeMath(q.question || q.q || "");
  if (!qText || !String(qText).trim()) return null;
  var sourcePage = typeof q.sourcePage === "number" ? q.sourcePage : parseInt(String(q.sourcePage), 10) || 0;
  var ws = {};
  if (q.srcName && String(q.srcName).trim()) ws.srcName = String(q.srcName).trim();
  if (q.table && Array.isArray(q.table.rows)) ws.table = q.table;
  if (q.figure && q.figure.bbox) ws.figure = q.figure;
  if (Array.isArray(q.optionFigures)) ws.optionFigures = q.optionFigures;
  if (q._figureSplitPending) ws._figureSplitPending = q._figureSplitPending;
  var isWriting = isWritingQuestion(q);
  if (isWriting) {
    return Object.assign({
      type: "writing",
      question: qText,
      options: [],
      correct: -1,
      points: typeof q.points === "number" && q.points > 0 ? q.points : 5,
      modelAnswer: normalizeMath(q.modelAnswer || q.answer || ""),
      acceptedAnswers: (Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : []).map(function(a) {
        return normalizeMath(String(a));
      }),
      sourcePage
    }, ws);
  }
  var hasOf = Array.isArray(q.optionFigures) && q.optionFigures.length > 0;
  var opts = (q.options || []).map(function(o) {
    return normalizeMath(String(o == null ? "" : o));
  });
  if (!hasOf) {
    opts = opts.filter(function(o) {
      return o.trim() !== "";
    });
  }
  if (opts.length === 0 && hasOf) {
    for (var oiE = 0; oiE < q.optionFigures.length; oiE++) opts.push("");
  }
  opts = opts.slice(0, 8);
  var correct = typeof q.correct === "number" ? q.correct : parseInt(String(q.correct), 10) || -1;
  if (correct >= opts.length) correct = -1;
  return Object.assign({
    type: "mcq",
    question: qText,
    options: opts,
    correct,
    points: typeof q.points === "number" && q.points > 0 ? q.points : 1,
    modelAnswer: normalizeMath(q.modelAnswer || ""),
    sourcePage
  }, ws);
}
async function extractBatch(pages, mode, count) {
  var pageNumbers = pages.map(function(p) {
    return p.n;
  });
  var parts = [{ text: buildPagesPrompt(pageNumbers, mode, count) }];
  for (var i = 0; i < pages.length; i++) {
    parts.push({ text: "\u0635\u0641\u062D\u0629 " + pages[i].n + " / Page " + pages[i].n + ":" });
    parts.push({ inlineData: { mimeType: "image/jpeg", data: stripDataUrl(pages[i].image) } });
  }
  for (var attempt = 0; attempt < 2; attempt++) {
    var res = await callGeminiParts(parts);
    if (res.ok && res.text) {
      var arr = parseAIJsonArray(res.text);
      if (arr && arr.length >= 0) {
        var finalized = [];
        for (var qi = 0; qi < arr.length; qi++) {
          var fq = finalizeQuestion(arr[qi]);
          if (fq) fq = splitEmbeddedOptions(cleanTextDeep(fq).val);
          if (fq) finalized.push(fq);
        }
        return { questions: finalized, ok: true, crop: null };
      }
    }
    if (attempt === 0) await new Promise(function(r) {
      setTimeout(r, 1200);
    });
  }
  return { questions: [], ok: false };
}
export async function POST(request) {
  /* (و150 التحصين) بوابة الأدمن — العملية دي إدارية: من غير جلسة أدمن حقيقية (كوكي موقّع) مرفوضة فورًا */
  try {
    var _aidAdmin = await verifyAdminRequest();
    if (!_aidAdmin) return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  } catch (_eGate) {
    return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  }
  try {
    if (!hasGeminiKey()) {
      return NextResponse.json({ error: "\u0645\u0641\u062A\u0627\u062D Gemini \u0645\u0634 \u0645\u062A\u0638\u0628\u0637 \u2014 \u0636\u064A\u0641\u0647 \u0641\u064A Environment Variables" }, { status: 500 });
    }
    var body = await request.json();
    if (body && body.selectTop) {
      var selQs = body.selectTop.questions;
      var selCount = parseInt(String(body.selectTop.count || 10), 10) || 10;
      if (!Array.isArray(selQs) || selQs.length === 0) {
        return NextResponse.json({ success: true, extracted: { title: "", content: "", questions: [], answerKey: "", stats: { mcq: 0, writing: 0, total: 0, batches: 0, pages: 0, skippedBatches: 0, topSelected: false } } });
      }
      if (selCount >= selQs.length) {
        return NextResponse.json({ success: true, extracted: { title: "", content: "", questions: selQs, answerKey: "", stats: { mcq: 0, writing: 0, total: selQs.length, batches: 0, pages: 0, skippedBatches: 0, topSelected: false } } });
      }
      var textParts = [{ text: buildSelectTopPrompt(selCount) + "\n\nQUESTIONS JSON:\n" + JSON.stringify(selQs) }];
      var selRes = await callGeminiParts(textParts);
      var selected = selRes.ok && selRes.text ? parseAIJsonArray(selRes.text) : null;
      if (selected && selected.length > 0) {
        var byKey = {};
        for (var si = 0; si < selQs.length; si++) {
          var k = String(selQs[si].question || "").trim().toLowerCase().substring(0, 80);
          if (k) byKey[k] = selQs[si];
        }
        var safeSelected = [];
        for (var di = 0; di < selected.length && safeSelected.length < selCount; di++) {
          var dk = String(selected[di] && selected[di].question || "").trim().toLowerCase().substring(0, 80);
          if (dk && byKey[dk]) safeSelected.push(byKey[dk]);
        }
        if (safeSelected.length > 0) {
          return NextResponse.json({ success: true, extracted: { title: "", content: "", questions: safeSelected, answerKey: "", stats: { mcq: 0, writing: 0, total: safeSelected.length, batches: 0, pages: 0, skippedBatches: 0, topSelected: true } } });
        }
      }
      return NextResponse.json({ success: true, extracted: { title: "", content: "", questions: selQs.slice(0, selCount), answerKey: "", stats: { mcq: 0, writing: 0, total: Math.min(selCount, selQs.length), batches: 0, pages: 0, skippedBatches: 0, topSelected: false } } });
    }
    var pages = body && Array.isArray(body.pages) ? body.pages : [];
    var mode = body.mode === "top" ? "top" : "all";
    var count = parseInt(String(body.count || 10), 10) || 10;
    var bookTitle = String(body.bookTitle || "").trim();
    pages = pages.filter(function(p) {
      return p && typeof p.n === "number" && p.n > 0 && p.image;
    }).slice(0, MAX_PAGES_PER_REQUEST);
    pages.sort(function(a, b2) {
      return a.n - b2.n;
    });
    if (pages.length === 0) {
      return NextResponse.json({ error: "\u0645\u0641\u064A\u0634 \u0635\u0641\u062D\u0627\u062A \u0635\u0627\u0644\u062D\u0629 \u0641\u064A \u0627\u0644\u0637\u0644\u0628" }, { status: 400 });
    }
    var batches = [];
    for (var b = 0; b < pages.length; b += BATCH_SIZE) {
      batches.push(pages.slice(b, b + BATCH_SIZE));
    }
    var allQuestions = [];
    var skippedBatches = 0;
    var cropAgg = { cropped: 0, failed: 0, total: 0 };
    for (var bi = 0; bi < batches.length; bi++) {
      var batchRes = await extractBatch(batches[bi], mode, count);
      if (!batchRes.ok) {
        skippedBatches++;
        continue;
      }
      if (batchRes.crop && typeof batchRes.crop.total === "number" && batchRes.crop.total > 0) {
        cropAgg.cropped += batchRes.crop.cropped || 0;
        cropAgg.failed += Math.max(0, batchRes.crop.failed || 0);
        cropAgg.total += batchRes.crop.total;
      }
      for (var qj = 0; qj < batchRes.questions.length; qj++) allQuestions.push(batchRes.questions[qj]);
    }
    var topSelected = false;
    if (mode === "top" && batches.length > 1 && allQuestions.length > count) {
      var topRes = await callGeminiParts([{ text: buildSelectTopPrompt(count) + "\n\nQUESTIONS JSON:\n" + JSON.stringify(allQuestions) }]);
      var topArr = topRes.ok && topRes.text ? parseAIJsonArray(topRes.text) : null;
      if (topArr && topArr.length > 0) {
        var byText = {};
        for (var ai2 = 0; ai2 < allQuestions.length; ai2++) {
          var k2 = String(allQuestions[ai2].question || "").trim().toLowerCase().substring(0, 80);
          if (k2) byText[k2] = allQuestions[ai2];
        }
        var safeTop = [];
        for (var ti = 0; ti < topArr.length && safeTop.length < count; ti++) {
          var tk = String(topArr[ti] && topArr[ti].question || "").trim().toLowerCase().substring(0, 80);
          if (tk && byText[tk]) safeTop.push(byText[tk]);
        }
        if (safeTop.length > 0) {
          allQuestions = safeTop;
          topSelected = true;
        }
      }
      if (!topSelected) allQuestions = allQuestions.slice(0, count);
    }
    var mcqCount = allQuestions.filter(function(q) {
      return q.type === "mcq";
    }).length;
    var writingCount = allQuestions.filter(function(q) {
      return q.type === "writing";
    }).length;
    var firstPage = pages[0].n;
    var lastPage = pages[pages.length - 1].n;
    return NextResponse.json({
      success: true,
      extracted: {
        title: bookTitle || "\u0643\u062A\u0627\u0628 \u2014 \u0635\u0641\u062D\u0627\u062A " + firstPage + "\u2013" + lastPage,
        content: "",
        questions: allQuestions,
        answerKey: "",
        /* (و50) إحصائية القص السيرفري في الرد — الفشل ميبقاش صامت أبدًا */
        figuresCrop: cropAgg.total > 0 ? cropAgg : null,
        stats: {
          mcq: mcqCount,
          writing: writingCount,
          total: allQuestions.length,
          batches: batches.length,
          pages: pages.length,
          skippedBatches,
          topSelected
        }
      }
    });
  } catch (error) {
    console.error("AI extract pages error:", error);
    return NextResponse.json({ error: "Error: " + (error.message || "Unknown") }, { status: 500 });
  }
}
