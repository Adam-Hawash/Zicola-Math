// @ts-nocheck
import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
export const runtime = "nodejs";
export async function POST(request) {
  try {
    let serverHasVisualOptions = function(q) {
      if (!q || typeof q !== "object" || !Array.isArray(q.optionFigures)) return false;
      return q.optionFigures.some(function(ofg) {
        return ofg && typeof ofg === "object" && (typeof ofg.url === "string" && ofg.url || ofg.bbox);
      });
    }, worksheetFields = function(q) {
      var ws = {};
      var spN = parseInt(String(q.sourcePage), 10);
      if (isFinite(spN) && spN > 0) ws.sourcePage = spN;
      if (q.srcName && String(q.srcName).trim()) ws.srcName = String(q.srcName).trim();
      if (q.table && Array.isArray(q.table.rows)) ws.table = q.table;
      if (q.figure && (q.figure.bbox || typeof q.figure.url === "string" && /^\/api\/files\//.test(q.figure.url))) {
        var fig = { page: parseInt(String(q.figure.page || 1), 10) || 1 };
        if (q.figure.bbox) fig.bbox = q.figure.bbox;
        if (typeof q.figure.url === "string" && /^\/api\/files\//.test(q.figure.url)) fig.url = q.figure.url;
        ws.figure = fig;
      }
      if (Array.isArray(q.optionFigures)) {
        var ofs = [];
        var hasOf = false;
        q.optionFigures.forEach(function(ofg) {
          var keep = null;
          if (ofg && ofg.bbox) {
            keep = { bbox: ofg.bbox };
            if (typeof ofg.url === "string" && /^\/api\/files\//.test(ofg.url)) keep.url = ofg.url;
            hasOf = true;
          } else if (ofg && typeof ofg.url === "string" && /^\/api\/files\//.test(ofg.url)) {
            keep = { url: ofg.url };
            hasOf = true;
          }
          ofs.push(keep);
        });
        if (hasOf) ws.optionFigures = ofs;
      }
      return ws;
    };
    var formData = await request.formData();
    var type = formData.get("type") || "exam";
    var grade = formData.get("grade") || "";
    var title = formData.get("title") || "";
    var questionsJson = formData.get("questions") || "[]";
    var srcPath = String(formData.get("filePath") || "").trim();
    var srcType = String(formData.get("fileType") || "").trim();
    var showResultRaw = formData.get("showResult");
    var timeLimitRaw = formData.get("timeLimitMin");
    var scheduledAtRaw = formData.get("scheduledAt") || "";
    var showResult = showResultRaw === "true" || showResultRaw === "1" || showResultRaw === 1;
    var timeLimitMin = parseInt(String(timeLimitRaw === null || timeLimitRaw === void 0 || timeLimitRaw === "" ? "0" : timeLimitRaw), 10);
    if (isNaN(timeLimitMin) || timeLimitMin < 0) timeLimitMin = 0;
    var scheduledDate = null;
    if (String(scheduledAtRaw).trim()) {
      try {
        var sd = new Date(String(scheduledAtRaw).trim());
        if (!isNaN(sd.getTime())) scheduledDate = sd;
      } catch (e) {
      }
    }
    try {
      await db.$executeRawUnsafe("ALTER TABLE Exam ADD COLUMN showResult INTEGER DEFAULT 0");
    } catch (e) {
    }
    try {
      await db.$executeRawUnsafe("ALTER TABLE Exam ADD COLUMN timeLimitMin INTEGER DEFAULT 0");
    } catch (e) {
    }
    try {
      await db.$executeRawUnsafe("ALTER TABLE Exam ADD COLUMN scheduledAt DATETIME");
    } catch (e) {
    }
    try {
      await db.$executeRawUnsafe("ALTER TABLE Homework ADD COLUMN scheduledAt DATETIME");
    } catch (e) {
    }
    if (!grade.trim()) {
      return NextResponse.json({ error: "Grade is required" }, { status: 400 });
    }
    if (!title.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    var questions = [];
    try {
      questions = JSON.parse(questionsJson);
    } catch (e) {
      return NextResponse.json({ error: "Invalid questions format" }, { status: 400 });
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json({ error: "No questions to save" }, { status: 400 });
    }
    if (srcPath && !srcType) {
      try {
        var mId = String(srcPath.match(/\/api\/files\/([\w-]+)/) ? srcPath.match(/\/api\/files\/([\w-]+)/)[1] : "");
        if (mId) {
          var srcMedia = await db.media.findUnique({ where: { id: mId } });
          if (srcMedia) srcType = String(srcMedia.fileType || "application/octet-stream");
        }
      } catch (e) {
      }
    }
    var unanswered = [];
    questions.forEach(function(q, i) {
      var isWriting = q.type === "writing" || q.type === "essay";
      var hasVisual = serverHasVisualOptions(q);
      if (hasVisual) isWriting = false;
      if (!isWriting && Array.isArray(q.options)) {
        var allNA = q.options.length > 0 && q.options.every(function(o) {
          return !o || o === "N/A" || o === "\u0644\u0627 \u064A\u0648\u062C\u062F" || String(o).trim() === "";
        });
        if (allNA && !hasVisual) isWriting = true;
      }
      if (!isWriting && (!q.options || q.options.length === 0) && !hasVisual) isWriting = true;
      if (!isWriting) {
        var c = typeof q.correct === "number" ? q.correct : -99;
        if (c < 0 || c > 3) unanswered.push(i + 1);
      }
    });
    if (unanswered.length > 0) {
      return NextResponse.json({
        error: "\u0641\u064A \u0623\u0633\u0626\u0644\u0629 \u0645\u0646 \u063A\u064A\u0631 \u0625\u062C\u0627\u0628\u0629 \u0645\u0624\u0643\u062F\u0629 \u0645\u0646 \u0627\u0644\u0645\u0641\u062A\u0627\u062D (\u0623\u0633\u0626\u0644\u0629: " + unanswered.join("\u060C ") + ") \u2014 \u062B\u0628\u0651\u062A \u0625\u062C\u0627\u0628\u062A\u0647\u0627 \u0628\u0625\u064A\u062F\u0643 \u0627\u0644\u0623\u0648\u0644 \u0642\u0628\u0644 \u0627\u0644\u062D\u0641\u0638"
      }, { status: 422 });
    }
    var dbQuestions = questions.map(function(q) {
      var questionText = q.question || q.q || "";
      var isWriting = q.type === "writing" || q.type === "essay";
      var hasVisual = serverHasVisualOptions(q);
      if (hasVisual) isWriting = false;
      if (!isWriting && Array.isArray(q.options)) {
        var allNA = q.options.length > 0 && q.options.every(function(o) {
          return !o || o === "N/A" || o === "\u0644\u0627 \u064A\u0648\u062C\u062F" || String(o).trim() === "";
        });
        if (allNA && !hasVisual) isWriting = true;
      }
      if (!isWriting && (!q.options || q.options.length === 0) && !hasVisual) {
        isWriting = true;
      }
      var pts = typeof q.points === "number" && q.points > 0 ? q.points : isWriting ? 5 : 1;
      var ws = worksheetFields(q);
      if (isWriting) {
        return Object.assign({
          type: "writing",
          question: questionText,
          options: [],
          correct: -1,
          points: pts,
          modelAnswer: q.modelAnswer || q.answer || "",
          acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : []
        }, ws);
      }
      var opts = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
      var minOpts = hasVisual && Array.isArray(q.optionFigures) ? q.optionFigures.length : 0;
      while (opts.length < Math.max(4, minOpts)) {
        opts.push("");
      }
      var correctIdx = typeof q.correct === "number" ? q.correct : 0;
      if (correctIdx < 0 || correctIdx >= opts.length) {
        correctIdx = 0;
      }
      return Object.assign({
        type: "mcq",
        question: questionText,
        options: opts,
        correct: correctIdx,
        points: pts,
        modelAnswer: q.modelAnswer || ""
      }, ws);
    });
    var questionsStr = JSON.stringify(dbQuestions);
    var savedItem = null;
    if (type === "exam") {
      savedItem = await safeWrite(function() {
        return db.exam.create({
          data: {
            title: title.trim(),
            grade,
            content: questions.length + " questions extracted by AI",
            questions: questionsStr,
            /* (و51) المصدر الأصلي — خط إنقاذ الـ backfill للرسمات الناقصة */
            filePath: srcPath,
            fileType: srcType,
            passScore: 50,
            /* (25-ب1) إعدادات الامتحان: إظهار الإجابات + المؤقت + جدولة الظهور */
            showResult,
            timeLimitMin,
            scheduledAt: scheduledDate
          }
        });
      });
      return NextResponse.json({
        success: true,
        message: "Exam saved successfully! (" + questions.length + " questions)",
        examId: savedItem.id
      });
    } else {
      savedItem = await safeWrite(function() {
        return db.homework.create({
          data: {
            title: title.trim(),
            grade,
            content: questions.length + " questions extracted by AI",
            questions: questionsStr,
            /* (و51) المصدر الأصلي — خط إنقاذ الـ backfill للرسمات الناقصة */
            filePath: srcPath,
            fileType: srcType,
            /* (25-ب1) موعد ظهور الواجب للطلاب (اختياري — فاضي = فورًا) */
            scheduledAt: scheduledDate
          }
        });
      });
      return NextResponse.json({
        success: true,
        message: "Homework saved successfully! (" + questions.length + " questions)",
        homeworkId: savedItem.id
      });
    }
  } catch (error) {
    console.error("AI extract and save error:", error);
    return NextResponse.json({ error: "Save error: " + (error.message || "Unknown") }, { status: 500 });
  }
}
