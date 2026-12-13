"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, Save } from "lucide-react";
import { FractionText } from "@/components/FractionText";
import { WorksheetFigure, WorksheetTableEditor } from "@/components/worksheet/WorksheetParts";
import { repairCorruptMath } from "@/lib/math-text";
import { chunkedUpload } from "@/lib/chunked-upload";
import FigureCropEditor from "./FigureCropEditor";
import { useAppStore } from "@/stores/app-store";
export function editorHasVisualOptions(q) {
  if (!q || typeof q !== "object" || !Array.isArray(q.optionFigures)) return false;
  return q.optionFigures.some(function(ofg) {
    return ofg && typeof ofg === "object" && (typeof ofg.url === "string" && ofg.url || ofg.bbox);
  });
}
export function parseQuestionsRaw(raw) {
  try {
    var arr = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(arr)) return [];
    return arr.map(function(q) {
      var isWriting = q.type === "writing" || q.type === "essay";
      var hasVisual = editorHasVisualOptions(q);
      if (hasVisual) isWriting = false;
      var options = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
      while (options.length < 4) options.push("");
      var allNA = options.length > 0 && options.every(function(o) {
        return !o || o === "N/A" || o === "\u0644\u0627 \u064A\u0648\u062C\u062F";
      });
      if (!isWriting && (!Array.isArray(q.options) || q.options.length === 0 || allNA) && !hasVisual) isWriting = true;
      var ofPass = void 0;
      if (hasVisual) {
        ofPass = q.optionFigures.slice(0, 4);
        while (ofPass.length < 4) ofPass.push(null);
      }
      var figPass = void 0;
      if (q.figure && typeof q.figure === "object" && (q.figure.url || q.figure.bbox)) figPass = q.figure;
      var tablePass = void 0;
      if (q.table && typeof q.table === "object" && Array.isArray(q.table.rows) && q.table.rows.length > 0) tablePass = q.table;
      var sourcePagePass = typeof q.sourcePage === "number" && q.sourcePage > 0 ? q.sourcePage : void 0;
      var srcNamePass = q.srcName && String(q.srcName).trim() ? String(q.srcName) : void 0;
      return {
        type: isWriting ? "writing" : "mcq",
        question: repairCorruptMath(String(q.question || q.q || "")),
        options: isWriting ? ["", "", "", ""] : options.map(function(o) {
          return repairCorruptMath(String(o));
        }),
        correct: typeof q.correct === "number" ? q.correct : 0,
        points: typeof q.points === "number" && q.points > 0 ? q.points : isWriting ? 5 : 1,
        modelAnswer: repairCorruptMath(String(q.modelAnswer || q.answer || "")),
        acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map(function(a) {
          return repairCorruptMath(String(a));
        }) : [],
        optionFigures: ofPass,
        figure: figPass,
        table: tablePass,
        sourcePage: sourcePagePass,
        srcName: srcNamePass
      };
    });
  } catch (e) {
    return [];
  }
}
export function QuestionsEditorDialog({ open, onOpenChange, title, apiPath, itemId, initialQuestionsRaw, onSaved, sourceFilePath }) {
  const initial = useMemo(() => parseQuestionsRaw(initialQuestionsRaw), [initialQuestionsRaw, open]);
  const [questions, setQuestions] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [cropTarget, setCropTarget] = useState(null);
  const [cropFile, setCropFile] = useState(null);
  const pendingCropRef = useRef(null);
  const cropFileInputRef = useRef(null);
  const adminIdQe = useAppStore(function(s) {
    return s.currentAdmin?.id || "";
  });
  var sourceMediaIdQe = "";
  try {
    var mSrc = String(sourceFilePath || "").match(/\/api\/files\/([\w-]+)/);
    if (mSrc && mSrc[1]) sourceMediaIdQe = mSrc[1];
  } catch (eSrc) {
  }
  var openCropFor = function(t) {
    if (sourceMediaIdQe) {
      setCropFile(null);
      setCropTarget(t);
      return;
    }
    pendingCropRef.current = t;
    if (cropFileInputRef.current) {
      cropFileInputRef.current.value = "";
      cropFileInputRef.current.click();
    }
  };
  var onCropFilePicked = function(f) {
    if (!f || !pendingCropRef.current) return;
    setCropFile(f);
    setCropTarget(pendingCropRef.current);
    pendingCropRef.current = null;
  };
  var applyFigureCropQe = function(t, url, bbox, page) {
    setQuestions(function(prev) {
      return prev.map(function(q, i) {
        if (i !== t.qi) return q;
        if (t.kind === "of") {
          var ofs = Array.isArray(q.optionFigures) ? q.optionFigures.slice() : ["", "", "", ""].map(function() {
            return null;
          });
          while (ofs.length < 4) ofs.push(null);
          ofs[t.oi] = { url, bbox, page };
          return Object.assign({}, q, { optionFigures: ofs, type: q.type === "writing" ? "mcq" : q.type });
        }
        return Object.assign({}, q, { figure: { url, bbox, page } });
      });
    });
    setCropTarget(null);
    toast.success("\u0627\u0644\u0631\u0633\u0645\u0629 \u0627\u062A\u0642\u0635\u0651\u062A \u0645\u0646 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0623\u0635\u0644\u064A \u0648\u0627\u062A\u062D\u0637\u0651\u062A \u0641\u064A \u0627\u0644\u0633\u0624\u0627\u0644 \u2713 \u2014 \u0627\u0636\u063A\u0637 \xAB\u062D\u0641\u0638 \u0627\u0644\u0623\u0633\u0626\u0644\u0629\xBB \u062A\u062B\u0628\u062A\u0647\u0627");
  };
  const missingFigs = useMemo(function() {
    var n = 0;
    questions.forEach(function(q) {
      if (q.figure && q.figure.bbox && !q.figure.url) n++;
      if (Array.isArray(q.optionFigures)) q.optionFigures.forEach(function(of) {
        if (of && of.bbox && !of.url) n++;
      });
    });
    return n;
  }, [questions]);
  const repairFiguresFromFile = async function(f) {
    if (!f) return;
    if (repairing) return;
    setRepairing(true);
    try {
      var fd = new FormData();
      fd.append("file", f);
      fd.append("questions", JSON.stringify(questions));
      var res = await fetch("/api/crop-figures", { method: "POST", body: fd });
      var data = await res.json();
      if (res.ok && data.success && Array.isArray(data.questions)) {
        var fixedN = data.figuresCrop && data.figuresCrop.cropped ? data.figuresCrop.cropped : 0;
        setQuestions(data.questions);
        if (fixedN > 0) {
          toast.success("\u0627\u0644\u0633\u064A\u0631\u0641\u0631 \u0642\u0635\u0651 " + fixedN + " \u0631\u0633\u0645\u0629 \u0645\u0646 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0623\u0635\u0644\u064A \u2713 \u2014 \u0628\u064A\u062A\u062D\u0641\u0638 \u062F\u0644\u0648\u0642\u062A\u064A \u0623\u0648\u062A\u0648\u0645\u0627\u062A\u064A\u0643\u2026");
          await saveQuestions(data.questions);
        } else {
          toast.error("\u0645\u0642\u062F\u0631\u062A\u0634 \u0623\u0642\u0635 \u0631\u0633\u0645\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u0644\u0641 \u062F\u0647 \u2014 \u0627\u062A\u0623\u0643\u062F \u0625\u0646\u0647 \u0646\u0641\u0633 \u0645\u0644\u0641 \u0627\u0644\u0645\u0635\u062F\u0631 (PDF \u0623\u0648 \u0635\u0648\u0631\u0629)");
        }
      } else {
        toast.error(data && data.error || "\u0641\u0634\u0644 \u0625\u0635\u0644\u0627\u062D \u0627\u0644\u0631\u0633\u0645\u0627\u062A");
      }
    } catch (e) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644: " + (e.message || ""));
    }
    setRepairing(false);
  };
  useEffect(function() {
    if (open) {
      setQuestions(parseQuestionsRaw(initialQuestionsRaw));
    }
  }, [open, initialQuestionsRaw]);
  const update = function(qi, patch) {
    setQuestions(function(prev) {
      var next = prev.slice();
      next[qi] = Object.assign({}, next[qi], patch);
      return next;
    });
  };
  const addQuestion = function(type) {
    setQuestions(function(prev) {
      return prev.concat([{
        type,
        question: "",
        options: type === "mcq" ? ["", "", "", ""] : ["", "", "", ""],
        correct: 0,
        points: type === "mcq" ? 1 : 5,
        modelAnswer: "",
        acceptedAnswers: []
      }]);
    });
  };
  const uploadOptionFigure = async function(qi, oi, f) {
    if (!f) return;
    try {
      var up = await chunkedUpload(f, "exam-figures");
      if (up && up.filePath && /^\/api\/files\//.test(up.filePath)) {
        setQuestions(function(prev) {
          return prev.map(function(q, i) {
            if (i !== qi) return q;
            var ofs = Array.isArray(q.optionFigures) ? q.optionFigures.slice() : ["", "", "", ""].map(function() {
              return null;
            });
            while (ofs.length < 4) ofs.push(null);
            ofs[oi] = { url: up.filePath };
            return Object.assign({}, q, { optionFigures: ofs, type: q.type === "writing" ? "mcq" : q.type });
          });
        });
        toast.success("\u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u062A\u0636\u0627\u0641\u062A \u2014 \u0647\u062A\u0638\u0647\u0631 \u0644\u0644\u0637\u0627\u0644\u0628 \u0635\u063A\u064A\u0631\u0629 \u062C\u0646\u0628 \u062D\u0631\u0641 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631");
      } else {
        toast.error("\u0641\u0634\u0644 \u0631\u0641\u0639 \u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A");
      }
    } catch (e) {
      toast.error("\u0641\u0634\u0644 \u0631\u0641\u0639 \u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A");
    }
  };
  const uploadQuestionFigure = async function(qi, f) {
    if (!f) return;
    try {
      var up = await chunkedUpload(f, "exam-figures");
      if (up && up.filePath && /^\/api\/files\//.test(up.filePath)) {
        setQuestions(function(prev) {
          return prev.map(function(q, i) {
            if (i !== qi) return q;
            return Object.assign({}, q, { figure: { url: up.filePath } });
          });
        });
        toast.success("\u0631\u0633\u0645\u0629 \u0627\u0644\u0633\u0624\u0627\u0644 \u0627\u062A\u0636\u0627\u0641\u062A \u2014 \u0647\u062A\u0638\u0647\u0631 \u0644\u0644\u0637\u0627\u0644\u0628 \u0632\u064A \u0627\u0644\u0645\u0644\u0641");
      } else {
        toast.error("\u0641\u0634\u0644 \u0631\u0641\u0639 \u0627\u0644\u0631\u0633\u0645\u0629 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A");
      }
    } catch (e) {
      toast.error("\u0641\u0634\u0644 \u0631\u0641\u0639 \u0627\u0644\u0631\u0633\u0645\u0629 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A");
    }
  };
  const addTable = function(qi) {
    setQuestions(function(prev) {
      return prev.map(function(q, i) {
        if (i !== qi) return q;
        return Object.assign({}, q, {
          table: {
            headers: ["\u0627\u0643\u0633", "\u0641(x)"],
            rows: [
              [{ t: "", blank: true }, { t: "", blank: true }],
              [{ t: "", blank: true }, { t: "", blank: true }]
            ]
          }
        });
      });
    });
  };
  const removeQuestionFigure = function(qi) {
    setQuestions(function(prev) {
      return prev.map(function(q, i) {
        if (i !== qi) return q;
        return Object.assign({}, q, { figure: void 0 });
      });
    });
  };
  const removeOptionFigure = function(qi, oi) {
    setQuestions(function(prev) {
      return prev.map(function(q, i) {
        if (i !== qi) return q;
        var ofs = Array.isArray(q.optionFigures) ? q.optionFigures.slice() : ["", "", "", ""].map(function() {
          return null;
        });
        ofs[oi] = null;
        var anyLeft = ofs.some(function(o) {
          return o && (o.url || o.bbox);
        });
        return Object.assign({}, q, { optionFigures: anyLeft ? ofs : void 0 });
      });
    });
  };
  const removeQuestion = function(qi) {
    setQuestions(function(prev) {
      return prev.filter(function(_, i) {
        return i !== qi;
      });
    });
  };
  const save = async function() {
    await saveQuestions(questions);
  };
  const saveQuestions = async function(qs) {
    var emptyQ = qs.some(function(q) {
      return !q.question.trim();
    });
    if (emptyQ) {
      toast.error("\u0641\u064A\u0647 \u0633\u0624\u0627\u0644 \u0641\u0627\u0636\u064A \u2014 \u0627\u0643\u062A\u0628 \u0646\u0635\u0647 \u0623\u0648 \u0627\u062D\u0630\u0641\u0647");
      return;
    }
    setSaving(true);
    try {
      var payload = qs.map(function(q) {
        if (q.type === "writing") {
          return {
            type: "writing",
            question: q.question,
            options: [],
            correct: -1,
            points: q.points || 5,
            modelAnswer: q.modelAnswer || "",
            acceptedAnswers: q.acceptedAnswers.filter(function(a) {
              return a.trim();
            }),
            /* (و46) رسمة السؤال بتتفضل — مكانها مش بيتلمس */
            figure: q.figure || void 0,
            /* (2026-و55) الجدول + مصدر الصفحة بيتحفظوا — وممكن المستر يكون عدلهم */
            table: q.table || void 0,
            sourcePage: q.sourcePage || void 0,
            srcName: q.srcName || void 0
          };
        }
        var base = {
          type: "mcq",
          question: q.question,
          options: q.options.map(function(o) {
            return o.trim();
          }),
          correct: q.correct,
          points: q.points || 1,
          modelAnswer: q.modelAnswer || "",
          figure: q.figure || void 0,
          /* (2026-و55) الجدول + مصدر الصفحة بيحفظوا حتى لأسئلة الاختيارات */
          table: q.table || void 0,
          sourcePage: q.sourcePage || void 0,
          srcName: q.srcName || void 0
        };
        if (Array.isArray(q.optionFigures) && q.optionFigures.some(function(o) {
          return o && (o.url || o.bbox);
        })) {
          base.optionFigures = q.optionFigures;
        }
        return base;
      });
      var res = await fetch(apiPath + "/" + itemId, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: JSON.stringify(payload) })
      });
      if (res.ok) {
        toast.success('\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u2713 \u2014 \u0627\u0641\u062A\u062D \u0646\u062A\u064A\u062C\u0629 \u0623\u064A \u0637\u0627\u0644\u0628 \u0648\u062F\u0648\u0633 "\u0625\u0639\u0627\u062F\u0629 \u062A\u0635\u062D\u064A\u062D \u0628\u0627\u0644\u0630\u0643\u0627\u0621" \u0639\u0634\u0627\u0646 \u0627\u0644\u062F\u0631\u062C\u0627\u062A \u062A\u062A\u062D\u062F\u062B');
        onOpenChange(false);
        if (onSaved) onSaved();
      } else {
        var d = {};
        try {
          d = await res.json();
        } catch (e) {
        }
        toast.error(d.error || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062D\u0641\u0638", { duration: 8e3 });
      }
    } catch (err) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644: " + (err.message || ""), { duration: 8e3 });
    }
    setSaving(false);
  };
  return <>
    {
    /* (Z-41) لو محرر القص مفتوح: أي قفل من برّه (ESC أو كليك برّه) يقفل القص بس —
      مش يقفل المحرر كله بالأسئلة اللي المستر عدلها */
  }
    <Dialog open={open} onOpenChange={function(o) {
    if (!o && cropTarget) {
      setCropTarget(null);
      return;
    }
    onOpenChange(o);
  }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto custom-scrollbar">
        <DialogHeader>
          <DialogTitle className="text-base">✏️ تعديل الأسئلة — {title}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            عدّل نص السؤال أو الإجابة الصحيحة أو الإجابة النموذجية. بعد الحفظ، اعمل "إعادة تصحيح بالذكاء" لنتيجة أي طالب عشان يتصحح تاني بالتعديلات الجديدة.
          </p>
          {
    /* (و50) إصلاح الرسمات الناقصة من الملف الأصلي — للاستخراجات القديمة
      اللي رسماتها placeholders والطالب مش شايفها */
  }
          {missingFigs > 0 && <div className="flex flex-wrap items-center gap-2 rounded-md border border-violet-300 dark:border-violet-700 bg-violet-50/60 dark:bg-violet-950/20 px-2 py-1.5">
              <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">📐 فيه {missingFigs} رسمة ناقصة (بتظهر للطالب فاضية) — افتح ملف الـ PDF الأصلي نفسه والسيرفر يقصهم ويحفظهم أوتوماتيك:</span>
              <label className="inline-flex items-center gap-1 cursor-pointer text-[11px] font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-md px-2 py-1 transition-colors">
                {repairing ? "\u0628\u064A\u0642\u0635 \u0648\u064A\u062D\u0641\u0638\u2026" : "\u{1F4C1} \u0627\u062E\u062A\u0627\u0631 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0623\u0635\u0644\u064A"}
                <input type="file" accept="application/pdf,image/*" hidden disabled={repairing} onChange={function(e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = "";
    repairFiguresFromFile(f);
  }} />
              </label>
            </div>}
        </DialogHeader>

        <div className="space-y-3">
          {questions.map(function(q, qi) {
    var isWriting = q.type === "writing";
    return <div key={qi} className="border rounded-lg p-3 space-y-2 bg-card">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={"text-[10px] " + (isWriting ? "border-amber-500/40 text-amber-600" : "border-emerald-500/40 text-emerald-600")}>
                      {isWriting ? "\u0645\u0642\u0627\u0644\u064A" : "\u0627\u062E\u062A\u064A\u0627\u0631\u064A"}
                    </Badge>
                    <span className="text-xs font-semibold text-muted-foreground">سؤال {qi + 1}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="h-7 w-7 text-destructive"
      title="حذف السؤال"
      onClick={function() {
        removeQuestion(qi);
      }}
    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <Textarea
      value={q.question}
      onChange={function(e) {
        update(qi, { question: e.target.value });
      }}
      rows={2}
      className="text-sm"
      placeholder="نص السؤال… (يدعم الكسور \\frac{أ}{ب} والأسوس x^2)"
    />

                {
      /* المعاينة الحية — ظاهرة على طول (زي ما الطالب هيشوفها بالظبط) */
    }
                {q.question.trim() && <div className="rounded-md border border-primary/25 bg-primary/5 p-2.5 text-sm" dir="ltr" style={{ textAlign: "left" }}>
                    <p className="text-[9px] font-bold text-muted-foreground mb-1" dir="rtl" style={{ textAlign: "right" }}>👁️ المعاينة (زي ما الطالب هيشوفها):</p>
                    <FractionText text={q.question} />
                    {!isWriting && q.options.some(function(o) {
      return o.trim();
    }) && <div className="mt-2 space-y-1">
                        {q.options.map(function(o, oi) {
      if (!o.trim()) return null;
      return <p key={oi} className={"text-xs " + (oi === q.correct ? "text-emerald-600 font-bold" : "")}>
                              {String.fromCharCode(65 + oi)}. <FractionText text={o} /> {oi === q.correct ? "\u2713" : ""}
                            </p>;
    })}
                      </div>}
                  </div>}

                {
      /* (و48) رسمة السؤال: الصورة الحقيقية لو متوفرة، placeholder لو ناقصة
          + زرار رفع/إزالة — المستر يقدر يصلح أي رسمة ناقصة من هنا */
    }
                {q.figure && (q.figure.url || q.figure.bbox) ? <div className="rounded-md border border-violet-500/25 bg-violet-500/5 p-2">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-[9px] font-bold text-muted-foreground" dir="rtl" style={{ textAlign: "right" }}>📐 رسمة السؤال:</p>
                      <div className="flex items-center gap-2">
                        {
      /* (Z-41) عدّل القص من الأسئلة المحفوظة — من الملف المخزن أو ملف يختاره */
    }
                        <button type="button" onClick={function() {
      openCropFor({ qi, kind: "q", oi: -1, page: parseInt(String(q.figure && q.figure.page || q.sourcePage || 1), 10) || 1, bbox: q.figure && q.figure.bbox || null });
    }} className="text-[9px] font-bold text-violet-600 dark:text-violet-400 hover:underline">✂️ عدّل القص</button>
                        <label className="text-[9px] font-bold text-primary cursor-pointer hover:underline">
                          📷 استبدال
                          <input type="file" accept="image/*" hidden onChange={function(e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = "";
      uploadQuestionFigure(qi, f);
    }} />
                        </label>
                        <button type="button" onClick={function() {
      removeQuestionFigure(qi);
    }} className="text-[9px] text-destructive hover:underline">✕ إزالة</button>
                      </div>
                    </div>
                    <WorksheetFigure figure={q.figure} className="mt-0" />
                  </div> : <div className="flex items-center gap-2">
                    <label className="text-[9px] font-bold text-muted-foreground cursor-pointer hover:text-foreground">
                      📷 رفع رسمة للسؤال (اختياري)
                      <input type="file" accept="image/*" hidden onChange={function(e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = "";
      uploadQuestionFigure(qi, f);
    }} />
                    </label>
                    {
      /* (Z-41) مفيش رسمة أصلاً؟ يقص واحدة جديدة من الأصل */
    }
                    <button type="button" onClick={function() {
      openCropFor({ qi, kind: "q", oi: -1, page: parseInt(String(q.sourcePage || 1), 10) || 1, bbox: null });
    }} className="text-[9px] font-bold text-violet-600 dark:text-violet-400 hover:underline">✂️ قص من الملف الأصلي</button>
                  </div>}

                {
      /* (2026-و55) محرر الجدول — المستر يعدل العناوين والخلايا، يمسح،
         يكتب، ويحدد أنهي خانات الطالب يكتبها (👤) وأنها ظاهرة زي ما هي (📄).
         لو مفيش جدول — زرار إضافة جدول جديد */
    }
                {q.table ? <div className="rounded-md border border-sky-500/25 bg-sky-500/5 p-2">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <p className="text-[9px] font-bold text-muted-foreground">📋 جدول السؤال:</p>
                      <button type="button" onClick={function() {
      update(qi, { table: void 0 });
    }} className="text-[9px] text-destructive hover:underline">✕ حذف الجدول</button>
                    </div>
                    <WorksheetTableEditor table={q.table} onChange={function(t) {
      update(qi, { table: t });
    }} />
                  </div> : <button type="button" onClick={function() {
      addTable(qi);
    }} className="text-[10px] font-bold text-sky-600 dark:text-sky-400 border border-sky-400/40 rounded-md px-2 py-1 hover:bg-sky-500/10">
                    ＋ إضافة جدول للسؤال
                  </button>}

                {!isWriting && <div className="grid grid-cols-2 gap-1.5">
                    {q.options.map(function(opt, oi) {
      var ofImg = q.optionFigures && q.optionFigures[oi];
      return <div key={oi} className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <input
        type="radio"
        name={"correct-" + itemId + "-" + qi}
        checked={q.correct === oi}
        onChange={function() {
          update(qi, { correct: oi });
        }}
        className="accent-emerald-600"
        title="الإجابة الصحيحة"
      />
                            <Input
        value={opt}
        onChange={function(e) {
          var newOpts = q.options.slice();
          newOpts[oi] = e.target.value;
          update(qi, { options: newOpts });
        }}
        className="h-8 text-xs"
        placeholder={"\u0627\u062E\u062A\u064A\u0627\u0631 " + String.fromCharCode(65 + oi)}
      />
                            <label
        title="رفع صورة للاختيار (اختياري — لما الاختيار نفسه رسمة)"
        className="shrink-0 h-8 px-1.5 inline-flex items-center justify-center rounded-md border border-border text-[11px] cursor-pointer transition-colors hover:bg-muted"
      >
                              📷
                              <input type="file" accept="image/*" hidden onChange={function(e) {
        var f = e.target.files && e.target.files[0];
        e.target.value = "";
        uploadOptionFigure(qi, oi, f);
      }} />
                            </label>
                            {
        /* (Z-41) قص صورة الاختيار من الأصل */
      }
                            <button type="button" title="قص صورة الاختيار من صفحة الملف الأصلي" onClick={function() {
        var ofPrev = q.optionFigures && q.optionFigures[oi];
        openCropFor({ qi, kind: "of", oi, page: parseInt(String(ofPrev && ofPrev.page || q.sourcePage || 1), 10) || 1, bbox: ofPrev && ofPrev.bbox || null });
      }} className="shrink-0 h-8 px-1.5 inline-flex items-center justify-center rounded-md border border-violet-400/50 text-[11px] text-violet-600 dark:text-violet-400 cursor-pointer transition-colors hover:bg-violet-500/10">✂️</button>
                          </div>
                          {ofImg && ofImg.url && <span className="relative inline-flex pr-6">
                              {
        /* eslint-disable-next-line @next/next/no-img-element */
      }
                              <img src={ofImg.url} alt={"\u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 " + String.fromCharCode(65 + oi)} className="h-10 rounded border border-border bg-white object-contain" />
                              <button type="button" title="إزالة صورة الاختيار" onClick={function() {
        removeOptionFigure(qi, oi);
      }} className="absolute top-0 right-0 h-4 w-4 rounded-full bg-destructive text-white text-[9px] leading-none flex items-center justify-center">✕</button>
                            </span>}
                        </div>;
    })}
                  </div>}

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <Label className="text-[11px] text-muted-foreground whitespace-nowrap">الدرجة</Label>
                    <Input
      type="number"
      min={1}
      value={q.points}
      onChange={function(e) {
        update(qi, { points: Math.max(1, parseInt(e.target.value) || 1) });
      }}
      className="h-8 w-16 text-xs"
    />
                  </div>
                  {!isWriting && <span className="text-[11px] text-emerald-600">
                      الصحيح: {String.fromCharCode(65 + (q.correct || 0))}
                    </span>}
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">الإجابة النموذجية {isWriting ? "(\u0628\u064A\u062A\u0635\u062D\u062D \u0628\u064A\u0647\u0627 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A)" : "(\u0627\u062E\u062A\u064A\u0627\u0631\u064A)"}</Label>
                  <Textarea
      value={q.modelAnswer}
      onChange={function(e) {
        update(qi, { modelAnswer: e.target.value });
      }}
      rows={2}
      className="text-xs"
      placeholder="خطوات الحل والإجابة النهائية… (الذكاء يقبل أي صيغة مساوية رياضياً)"
    />
                  {
      /* معاينة الإجابة النموذجية — منسّقة زي ما بتتعرض للطالب */
    }
                  {q.modelAnswer.trim() && <div className="rounded-md border border-emerald-500/25 bg-emerald-500/5 p-2" dir="ltr" style={{ textAlign: "left" }}>
                      <p className="text-[9px] font-bold text-muted-foreground mb-1" dir="rtl" style={{ textAlign: "right" }}>👁️ معاينة الإجابة النموذجية:</p>
                      <FractionText text={q.modelAnswer} />
                    </div>}
                </div>

                {isWriting && <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">إجابات مقبولة (افصل بينهم بفاصلة ،)</Label>
                    <Input
      value={q.acceptedAnswers.join(" \u060C ")}
      onChange={function(e) {
        var parts = e.target.value.split(/،|,/);
        update(qi, { acceptedAnswers: parts.map(function(p) {
          return p.trim();
        }) });
      }}
      className="h-8 text-xs"
      placeholder="مثال: 16 ، x=16 ، 2^4"
    />
                  </div>}
              </div>;
  })}
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={function() {
    addQuestion("mcq");
  }}>
            <Plus className="h-3.5 w-3.5 ml-1" /> سؤال اختياري
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={function() {
    addQuestion("writing");
  }}>
            <Plus className="h-3.5 w-3.5 ml-1" /> سؤال مقالي
          </Button>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={function() {
    onOpenChange(false);
  }}>إلغاء</Button>
          <Button type="button" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 ml-1 animate-spin" /> : <Save className="h-4 w-4 ml-1" />}
            حفظ الأسئلة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {
    /* (Z-41) اختيار الملف الأصلي للاستخراجات القديمة اللي مالهاش مصدر مخزن */
  }
    <input ref={cropFileInputRef} type="file" accept="application/pdf,image/*" hidden onChange={function(e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = "";
    onCropFilePicked(f);
  }} />
    {
    /* (Z-41) محرر القص — برّه الدايلوج خالص عشان الـ fixed overlay ميتأثرش
      بأي transform/overflow — بنفس سلسلة المصادر الأربعة بتاعة شاشة الاستخراج
      (المستند → الملف → /api/files → رندر السيرفر /api/page-image) */
  }
    {cropTarget && <FigureCropEditor
    target={cropTarget}
    source={{ file: cropFile, doc: null }}
    sourceMediaId={sourceMediaIdQe}
    adminId={adminIdQe || ""}
    onSaved={function(url, bbox, page) {
      applyFigureCropQe(cropTarget, url, bbox, page);
    }}
    onClose={function() {
      setCropTarget(null);
    }}
  />}
    </>;
}
export function EditQuestionsButton({ onClick, label }) {
  return <Button
    type="button"
    size="sm"
    variant="outline"
    className="h-8 px-2.5 text-[11px] border-primary/40 text-primary hover:bg-primary/10 shrink-0"
    onClick={onClick}
    title="تعديل الأسئلة (النص / الاختيارات / الإجابة الصحيحة / النموذجية)"
  >
      ✏️ {label || "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629"}
    </Button>;
}
export function OverrideButton({ kind, resultId, qIndex, isCorrect, onDone }) {
  const [busy, setBusy] = useState(false);
  const flip = async function() {
    if (busy) return;
    setBusy(true);
    try {
      var res = await fetch("/api/grading/override", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, resultId, qIndex, isCorrect: !isCorrect })
      });
      var d = {};
      try {
        d = await res.json();
      } catch (e) {
      }
      if (res.ok && d.success) {
        toast.success("\u062D\u0627\u0644\u0629 \u0627\u0644\u0633\u0624\u0627\u0644 \u0628\u0642\u062A: " + (!isCorrect ? "\u0635\u062D \u2713" : "\u063A\u0644\u0637 \u2717") + " \u2014 \u0627\u0644\u062F\u0631\u062C\u0629: " + d.score + " / " + d.maxScore, { duration: 5e3 });
        if (onDone) onDone();
      } else {
        toast.error(d.error || "\u0641\u0634\u0644 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062D\u0627\u0644\u0629 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A", { duration: 8e3 });
      }
    } catch (err) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644: " + (err.message || ""), { duration: 8e3 });
    }
    setBusy(false);
  };
  return <button
    type="button"
    onClick={flip}
    disabled={busy}
    title="غيّر حالة السؤال ده يدوياً (صح ↔ غلط) — درجة الطالب بتتحدث فوراً وكلمة المستر هي اللي بتتحسب"
    className={"shrink-0 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[9px] font-bold border transition-colors disabled:opacity-50 " + (isCorrect ? "border-red-400/60 text-red-600 hover:bg-red-500/10 dark:text-red-400" : "border-emerald-400/60 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400")}
  >
      {busy ? "\u2026" : !isCorrect ? "\u2714 \u062E\u0644\u0651\u064A\u0647 \u0635\u062D" : "\u2716 \u062E\u0644\u0651\u064A\u0647 \u063A\u0644\u0637"}
    </button>;
}
export function RegradeButton({ kind, resultId, onDone }) {
  const [busy, setBusy] = useState(false);
  const regrade = async function() {
    if (busy) return;
    setBusy(true);
    try {
      var res = await fetch("/api/" + (kind === "homework" ? "homework" : "exams") + "/regrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resultId })
      });
      var d = {};
      try {
        d = await res.json();
      } catch (e) {
      }
      if (res.ok && d.success) {
        toast.success("\u0627\u062A\u0635\u062D\u062D \u0628\u0627\u0644\u0630\u0643\u0627\u0621: " + d.score + " / " + d.maxScore + " \u2713", { duration: 5e3 });
        if (onDone) onDone();
      } else {
        toast.error(d.error || "\u0641\u0634\u0644 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0635\u062D\u064A\u062D \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A", { duration: 8e3 });
      }
    } catch (err) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644: " + (err.message || ""), { duration: 8e3 });
    }
    setBusy(false);
  };
  return <Button
    type="button"
    size="sm"
    variant="outline"
    className="h-7 px-2 text-[10px] border-purple-500/40 text-purple-600 hover:bg-purple-500/10 shrink-0"
    onClick={regrade}
    disabled={busy}
    title="إعادة تصحيح النتيجة دي بالذكاء الاصطناعي (من غير ما الطالب يعيد) — بيقبل أي صيغة مساوية رياضياً للإجابة النموذجية"
  >
      {busy ? <Loader2 className="h-3 w-3 ml-1 animate-spin" /> : "\u{1F9E0}"}
      {busy ? "\u0628\u064A\u0635\u062D\u062D\u2026" : "\u0625\u0639\u0627\u062F\u0629 \u062A\u0635\u062D\u064A\u062D \u0628\u0627\u0644\u0630\u0643\u0627\u0621"}
    </Button>;
}
export function RegradeAllButton({ kind, targetId, onDone }) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const regradeAll = async function() {
    if (busy) return;
    var label = kind === "homework" ? "\u0627\u0644\u0648\u0627\u062C\u0628" : "\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646";
    if (!window.confirm("\u0647\u064A\u0639\u064A\u062F \u062A\u0635\u062D\u064A\u062D \u0643\u0644 \u062A\u0633\u0644\u064A\u0645\u0627\u062A " + label + " \u062F\u0647 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (\u0643\u0644 \u0627\u0644\u0637\u0644\u0627\u0628) \u2014 \u0627\u0644\u062F\u0631\u062C\u0627\u062A \u062A\u062A\u062D\u062F\u062B \u0628\u0627\u0644\u0643\u0627\u0645\u0644. \u062A\u0643\u0645\u0644\u061F")) return;
    setBusy(true);
    try {
      var done = 0;
      var remaining = 1;
      var guard = 0;
      while (remaining > 0 && guard < 60) {
        guard++;
        var res = await fetch("/api/" + (kind === "homework" ? "homework" : "exams") + "/regrade-all", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(kind === "homework" ? { homeworkId: targetId } : { examId: targetId })
        });
        var d = {};
        try {
          d = await res.json();
        } catch (e) {
        }
        if (!res.ok || !d.success) {
          toast.error(d.error || "\u0641\u0634\u0644 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0635\u062D\u064A\u062D \u0627\u0644\u062C\u0645\u0627\u0639\u064A \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A", { duration: 8e3 });
          break;
        }
        done = (d.total || 0) - (d.remaining || 0);
        remaining = d.remaining || 0;
        setProgress(done + " / " + (d.total || 0));
        if (remaining > 0) await new Promise(function(r) {
          setTimeout(r, 800);
        });
      }
      toast.success("\u0627\u062A\u0635\u062D\u062D " + done + " \u062A\u0633\u0644\u064A\u0645 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u2713", { duration: 5e3 });
      if (onDone) onDone();
    } catch (err) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644: " + (err.message || ""), { duration: 8e3 });
    }
    setBusy(false);
    setProgress("");
  };
  return <Button
    type="button"
    size="sm"
    variant="outline"
    className="h-7 px-2 text-[10px] border-violet-500/40 text-violet-600 hover:bg-violet-500/10 shrink-0"
    onClick={regradeAll}
    disabled={busy}
    title="إعادة تصحيح كل تسليمات الطلاب لهذا الواجب/الامتحان بالذكاء الاصطناعي — لنتايج قديمة طلعت غلط"
  >
      {busy ? <Loader2 className="h-3 w-3 ml-1 animate-spin" /> : "\u{1F501}"}
      {busy ? "\u0628\u064A\u0635\u062D\u062D \u0627\u0644\u0643\u0644\u2026 " + (progress || "") : "\u0625\u0639\u0627\u062F\u0629 \u062A\u0635\u062D\u064A\u062D \u0627\u0644\u0643\u0644 \u0628\u0627\u0644\u0630\u0643\u0627\u0621"}
    </Button>;
}
