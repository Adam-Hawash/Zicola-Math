"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Printer, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { toast } from "sonner";
function fmtFull(s) {
  if (!s) return "\u2014";
  try {
    return new Date(s).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
  } catch (e) {
    return "\u2014";
  }
}
function fmtShort(s) {
  if (!s) return "\u2014";
  try {
    var d = new Date(s);
    return d.toLocaleDateString("ar-EG", { day: "numeric", month: "numeric", year: "numeric" });
  } catch (e) {
    return "\u2014";
  }
}
function ReportPaper({ title, titleEn, children }) {
  return <div dir="rtl" lang="ar" className="rp-paper bg-white text-slate-900">
      <style>{`
        .rp-paper { padding: 24px; font-size: 12px; }
        .rp-paper table { width: 100%; border-collapse: collapse; }
        .rp-paper th { background: #0f172a; color: #fff; padding: 6px 8px; font-size: 11px; text-align: right; font-weight: 700; border: 1px solid #0f172a; }
        .rp-paper td { padding: 6px 8px; border: 1px solid #cbd5e1; vertical-align: top; font-size: 11.5px; }
        .rp-paper tbody tr:nth-child(even) td { background: #f8fafc; }
        .rp-section-title { font-size: 14px; font-weight: 800; margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #0f172a; display: flex; justify-content: space-between; align-items: baseline; }
        .rp-section-title small { font-size: 9px; color: #64748b; font-weight: 600; letter-spacing: .5px; }
        .rp-empty { padding: 10px; text-align: center; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 8px; font-size: 11px; }
      `}</style>

      {
    /* هيدر الورقة */
  }
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "3px solid #0f172a", paddingBottom: 10, marginBottom: 14 }}>
        <div>
          <p style={{ fontSize: 20, fontWeight: 900, margin: 0, lineHeight: 1.2 }}>Zicola In Math</p>
          <p style={{ fontSize: 11, color: "#475569", margin: "2px 0 0" }}>Zicola In Math — منصة الرياضيات</p>
        </div>
        <div style={{ textAlign: "left", fontSize: 10.5, color: "#475569" }}>
          <p style={{ margin: 0 }}>تاريخ التقرير: <b>{fmtFull((/* @__PURE__ */ new Date()).toISOString())}</b></p>
        </div>
      </div>

      {
    /* عنوان التقرير */
  }
      <div style={{ textAlign: "center", margin: "6px 0 14px" }}>
        <p style={{ fontSize: 16, fontWeight: 900, margin: 0 }}>{title}</p>
        <p style={{ fontSize: 9.5, color: "#64748b", margin: "2px 0 0", letterSpacing: 1 }}>{titleEn}</p>
      </div>

      {children}

      {
    /* فوتر */
  }
      <div style={{ marginTop: 22, paddingTop: 8, borderTop: "1px solid #cbd5e1", display: "flex", justifyContent: "space-between", fontSize: 9.5, color: "#64748b" }}>
        <span>تقرير آلي من منصة Zicola In Math</span>
        <span>Zicola In Math</span>
      </div>
    </div>;
}
function SumCard({ label, value, sub, color }) {
  return <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 10px", textAlign: "center" }}>
      <p style={{ fontSize: 17, fontWeight: 900, margin: 0, color }}>{value}</p>
      <p style={{ fontSize: 10, margin: "2px 0 0", color: "#475569", fontWeight: 700 }}>{label}</p>
      {sub ? <p style={{ fontSize: 9, margin: "1px 0 0", color: "#64748b" }}>{sub}</p> : null}
    </div>;
}
function PercentBar({ percent }) {
  var color = percent >= 90 ? "#059669" : percent >= 50 ? "#d97706" : "#dc2626";
  return <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 90 }}>
      <div style={{ flex: 1, height: 6, background: "#e2e8f0", borderRadius: 99, overflow: "hidden" }}>
        <div style={{ width: percent + "%", height: "100%", background: color, borderRadius: 99 }} />
      </div>
      <span style={{ fontSize: 10.5, fontWeight: 800, color, minWidth: 32 }}>{percent}%</span>
    </div>;
}
function StudentReportBody({ data }) {
  var s = data.student;
  var sum = data.summary;
  return <div>
      {
    /* بيانات الطالب */
  }
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 16px", background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
        <p style={{ margin: 0, fontSize: 12 }}><b>الاسم:</b> {s.name}</p>
        <p style={{ margin: 0, fontSize: 12 }}><b>الصف:</b> {s.grade}</p>
        <p style={{ margin: 0, fontSize: 12 }}><b>التليفون:</b> <span dir="ltr">{s.phone || "\u2014"}</span></p>
        {s.parentName ? <p style={{ margin: 0, fontSize: 12 }}><b>ولي الأمر:</b> {s.parentName}{s.parentPhone ? <> <span dir="ltr">({s.parentPhone})</span></> : null}</p> : null}
      </div>

      {
    /* ملخص سريع */
  }
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 4 }}>
        <SumCard
    label="مشاهدة الفيديوهات"
    value={sum.totalVideos > 0 ? `${sum.videosWatched}/${sum.totalVideos}` : "\u2014"}
    sub={`\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0645\u0634\u0627\u0647\u062F\u0629 ${sum.avgPercent}%`}
    color="#7c3aed"
  />
        <SumCard
    label="الامتحانات المقدمة"
    value={String(sum.examsTaken)}
    sub={`\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u062F\u0631\u062C\u0629 ${sum.avgExamScore} \u2014 \u0646\u062C\u062D \u0641\u064A ${sum.examsPassed}`}
    color="#b45309"
  />
        <SumCard
    label="الواجبات المقدمة"
    value={String(sum.hwDone)}
    sub={`\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u062F\u0631\u062C\u0629 ${sum.avgHwScore}`}
    color="#047857"
  />
      </div>

      {
    /* الامتحانات */
  }
      <div className="rp-section-title"><span>📋 الامتحانات اللي قدمها</span><small>EXAMS</small></div>
      {data.exams.length === 0 ? <p className="rp-empty">لسه ما قدمش أي امتحان</p> : <table>
          <thead>
            <tr><th style={{ width: "40%" }}>الامتحان</th><th style={{ width: "16%" }}>الدرجة</th><th style={{ width: "14%" }}>النسبة</th><th style={{ width: "14%" }}>النتيجة</th><th style={{ width: "16%" }}>تاريخ التقديم</th></tr>
          </thead>
          <tbody>
            {data.exams.map(function(e, i) {
    var pctv = e.maxScore > 0 ? Math.round(e.score / e.maxScore * 100) : 0;
    return <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{e.title}</td>
                  <td style={{ textAlign: "center", fontWeight: 800, whiteSpace: "nowrap" }}>{e.score} من {e.maxScore}</td>
                  <td style={{ textAlign: "center" }}>{pctv}%</td>
                  <td style={{ textAlign: "center", fontWeight: 800, color: e.passed ? "#059669" : "#dc2626" }}>{e.passed ? "\u2714 \u0646\u0627\u062C\u062D" : "\u2718 \u0644\u0645 \u064A\u062C\u062A\u0632"}</td>
                  <td style={{ textAlign: "center" }}>{fmtShort(e.submittedAt)}</td>
                </tr>;
  })}
          </tbody>
        </table>}

      {
    /* الواجبات */
  }
      <div className="rp-section-title"><span>📝 الواجبات اللي قدمها</span><small>HOMEWORK</small></div>
      {data.homework.length === 0 ? <p className="rp-empty">لسه ما قدمش أي واجب</p> : <table>
          <thead>
            <tr><th style={{ width: "44%" }}>الواجب</th><th style={{ width: "20%" }}>الدرجة</th><th style={{ width: "16%" }}>النسبة</th><th style={{ width: "20%" }}>تاريخ التسليم</th></tr>
          </thead>
          <tbody>
            {data.homework.map(function(h, i) {
    var pctv = h.maxScore > 0 ? Math.round(h.score / h.maxScore * 100) : 0;
    return <tr key={i}>
                  <td style={{ fontWeight: 600 }}>{h.title}</td>
                  <td style={{ textAlign: "center", fontWeight: 800, whiteSpace: "nowrap" }}>{h.score} من {h.maxScore}</td>
                  <td style={{ textAlign: "center" }}>{pctv}%</td>
                  <td style={{ textAlign: "center" }}>{fmtShort(h.submittedAt)}</td>
                </tr>;
  })}
          </tbody>
        </table>}

      {
    /* الفيديوهات */
  }
      <div className="rp-section-title"><span>🎬 الفيديوهات ونسبة المشاهدة</span><small>VIDEOS</small></div>
      {data.videos.length === 0 ? <p className="rp-empty">مفيش فيديوهات منزلة لصف الطالب ده</p> : <table>
          <thead>
            <tr><th style={{ width: "44%" }}>الفيديو</th><th style={{ width: "28%" }}>نسبة المشاهدة</th><th style={{ width: "12%" }}>الحالة</th><th style={{ width: "16%" }}>آخر مشاهدة</th></tr>
          </thead>
          <tbody>
            {data.videos.map(function(v, i) {
    return <tr key={v.id || i}>
                  <td style={{ fontWeight: 600 }}>{v.title}</td>
                  <td><PercentBar percent={v.percent} /></td>
                  <td style={{ textAlign: "center", fontWeight: 800, color: v.watched ? "#059669" : "#dc2626" }}>{v.watched ? "\u2714 \u0634\u0627\u0641\u0647" : "\u2718 \u0644\u0633\u0647"}</td>
                  <td style={{ textAlign: "center" }}>{fmtShort(v.lastWatchedAt)}</td>
                </tr>;
  })}
          </tbody>
        </table>}
    </div>;
}
function ClassReportBody({ data, gradeLabel }) {
  var students = data.students || [];
  var groups = [];
  students.forEach(function(s) {
    var g = s.grade || "\u0628\u062F\u0648\u0646 \u0635\u0641";
    var last = groups.length > 0 ? groups[groups.length - 1] : null;
    if (last && last.grade === g) last.students.push(s);
    else groups.push({ grade: g, students: [s] });
  });
  return <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: 10, padding: "8px 12px", marginBottom: 6 }}>
        <p style={{ margin: 0, fontSize: 12 }}><b>الصف:</b> {gradeLabel || "\u0643\u0644 \u0627\u0644\u0635\u0641\u0648\u0641"}</p>
        <p style={{ margin: 0, fontSize: 12 }}><b>عدد الطلاب:</b> {students.length}</p>
      </div>

      {students.length === 0 ? <p className="rp-empty">مفيش طلاب مفعلين في النطاق ده</p> : groups.map(function(g, gi) {
    return <div key={gi}>
              <div className="rp-section-title">
                <span>👥 {g.grade} — {g.students.length} طالب</span>
                <small>GRADE REPORT</small>
              </div>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: "15%" }}>الطالب</th>
                    <th style={{ width: "31%" }}>🎬 الفيديوهات اللي مش شافهاش</th>
                    <th style={{ width: "24%" }}>📝 الواجبات المقدمة</th>
                    <th style={{ width: "30%" }}>📋 الامتحانات والدرجات</th>
                  </tr>
                </thead>
                <tbody>
                  {g.students.map(function(s) {
      return <tr key={s.id}>
                        <td>
                          <p style={{ margin: 0, fontWeight: 800, fontSize: 11.5 }}>{s.name}</p>
                          <p style={{ margin: 0, fontSize: 9.5, color: "#64748b" }} dir="ltr">{s.phone}</p>
                        </td>
                        <td>
                          <p style={{ margin: "0 0 3px", fontSize: 10.5 }}>
                            <b style={{ color: s.videosWatched >= s.videosTotal && s.videosTotal > 0 ? "#059669" : "#b91c1c" }}>
                              شاف {s.videosWatched} من {s.videosTotal}
                            </b>
                          </p>
                          {s.unwatched.length === 0 ? <p style={{ margin: 0, fontSize: 10, color: "#059669", fontWeight: 700 }}>✔ شاف كل الفيديوهات</p> : <ul style={{ margin: 0, paddingRight: 14, fontSize: 10, lineHeight: 1.5 }}>
                              {s.unwatched.map(function(t, ti) {
        return <li key={ti}>{t}</li>;
      })}
                            </ul>}
                        </td>
                        <td>
                          {s.hw.length === 0 ? <p style={{ margin: 0, fontSize: 10, color: "#64748b" }}>ما قدمش واجبات</p> : <ul style={{ margin: 0, paddingRight: 14, fontSize: 10, lineHeight: 1.5 }}>
                              {s.hw.map(function(h, hi) {
        return <li key={hi}>{h.title}: <b>{h.score} من {h.maxScore}</b></li>;
      })}
                            </ul>}
                        </td>
                        <td>
                          {s.exams.length === 0 ? <p style={{ margin: 0, fontSize: 10, color: "#64748b" }}>ما قدمش امتحانات</p> : <>
                              <ul style={{ margin: 0, paddingRight: 14, fontSize: 10, lineHeight: 1.5 }}>
                                {s.exams.map(function(e, ei) {
        return <li key={ei}>
                                      {e.title}: <b style={{ color: e.passed ? "#059669" : "#dc2626" }}>{e.score} من {e.maxScore}</b> {e.passed ? "\u2714" : "\u2718"}
                                    </li>;
      })}
                              </ul>
                              <p style={{ margin: "3px 0 0", fontSize: 9.5, color: "#475569" }}>المتوسط: <b>{s.avgExam}</b></p>
                            </>}
                        </td>
                      </tr>;
    })}
                </tbody>
              </table>
            </div>;
  })}
    </div>;
}
function ReportPreviewDialog({
  open,
  onOpenChange,
  title,
  children
}) {
  var T = useT();
  return <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[95vw]">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            🖨️ {title}
          </DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground -mt-1">
          {T("\u062F\u064A \u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u2014 \u062F\u0648\u0633 \xAB\u0637\u0628\u0627\u0639\u0629 / \u062D\u0641\u0638 PDF\xBB \u0648\u0627\u062E\u062A\u0627\u0631 \xAB\u062D\u0641\u0638 \u0643\u0640 PDF\xBB \u0645\u0646 \u0646\u0627\u0641\u0630\u0629 \u0627\u0644\u0637\u0628\u0627\u0639\u0629 \u0639\u0634\u0627\u0646 \u062A\u062D\u0645\u0651\u0644 \u0627\u0644\u0645\u0644\u0641 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.", 'This is a preview \u2014 press Print and choose "Save as PDF" to download the file.')}
        </p>
        {
    /* المعاينة على الشاشة */
  }
        <div className="max-h-[58vh] overflow-y-auto custom-scrollbar rounded-lg border bg-white">
          {children}
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-[10px] text-muted-foreground">{T("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0628\u064A\u0637\u0644\u0639 A4 \u0639\u0631\u0628\u064A \u062C\u0627\u0647\u0632 \u0644\u0644\u0637\u0628\u0639 \u0623\u0648 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0644\u0648\u0644\u064A \u0627\u0644\u0623\u0645\u0631.", "A4 Arabic report, ready to print or send.")}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}><X className="h-4 w-4" />{T("\u0625\u063A\u0644\u0627\u0642", "Close")}</Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />{T("\u0637\u0628\u0627\u0639\u0629 / \u062D\u0641\u0638 PDF", "Print / Save PDF")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>;
}
function LoadingBox() {
  return <div className="flex flex-col items-center justify-center py-14 gap-3">
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">جاري تجميع بيانات التقرير…</p>
    </div>;
}
function PrintPortal({ children }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="pdf-print-root" aria-hidden="true">{children}</div>,
    document.body
  );
}
export function StudentReportDialog({
  student,
  onOpenChange
}) {
  var T = useT();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(function() {
    if (!student || !student.id) {
      setData(null);
      return;
    }
    var alive = true;
    setLoading(true);
    setData(null);
    fetch("/api/admin/reports?type=student&id=" + encodeURIComponent(student.id)).then(function(r) {
      return r.json();
    }).then(function(d) {
      if (!alive) return;
      if (d && d.error) throw new Error(d.error);
      setData(d);
    }).catch(function() {
      if (alive) toast.error("\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A");
    }).finally(function() {
      if (alive) setLoading(false);
    });
    return function() {
      alive = false;
    };
  }, [student && student.id]);
  return <>
      <ReportPreviewDialog
    open={!!student}
    onOpenChange={onOpenChange}
    title={T("\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0637\u0627\u0644\u0628: " + (student ? student.name : ""), "Student Report: " + (student ? student.name : ""))}
  >
        {loading || !data ? <LoadingBox /> : <ReportPaper title={"\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0637\u0627\u0644\u0628 \u2014 " + data.student.name} titleEn="INDIVIDUAL STUDENT REPORT"><StudentReportBody data={data} /></ReportPaper>}
      </ReportPreviewDialog>
      {
    /* نسخة الطباعة — بتظهر بس في نافذة الطباعة (CSS @media print) */
  }
      {!loading && data && student && <PrintPortal>
          <ReportPaper title={"\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0637\u0627\u0644\u0628 \u2014 " + data.student.name} titleEn="INDIVIDUAL STUDENT REPORT"><StudentReportBody data={data} /></ReportPaper>
        </PrintPortal>}
    </>;
}
export function ClassReportDialog({
  grade,
  open,
  onOpenChange
}) {
  var T = useT();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(function() {
    if (!open) {
      setData(null);
      return;
    }
    var alive = true;
    setLoading(true);
    setData(null);
    fetch("/api/admin/reports?type=class&grade=" + encodeURIComponent(grade || "")).then(function(r) {
      return r.json();
    }).then(function(d) {
      if (!alive) return;
      if (d && d.error) throw new Error(d.error);
      setData(d);
    }).catch(function() {
      if (alive) toast.error("\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A");
    }).finally(function() {
      if (alive) setLoading(false);
    });
    return function() {
      alive = false;
    };
  }, [open, grade]);
  var gradeLabel = grade || T("\u0643\u0644 \u0627\u0644\u0635\u0641\u0648\u0641", "All grades");
  return <>
      <ReportPreviewDialog
    open={open}
    onOpenChange={onOpenChange}
    title={T("\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0634\u0627\u0645\u0644 \u2014 " + gradeLabel, "Full Report \u2014 " + gradeLabel)}
  >
        {loading || !data ? <LoadingBox /> : <ReportPaper title={"\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0634\u0627\u0645\u0644 \u0644\u0644\u0637\u0644\u0627\u0628 \u2014 " + gradeLabel} titleEn="FULL CLASS REPORT"><ClassReportBody data={data} gradeLabel={gradeLabel} /></ReportPaper>}
      </ReportPreviewDialog>
      {!loading && data && open && <PrintPortal>
          <ReportPaper title={"\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0634\u0627\u0645\u0644 \u0644\u0644\u0637\u0644\u0627\u0628 \u2014 " + gradeLabel} titleEn="FULL CLASS REPORT"><ClassReportBody data={data} gradeLabel={gradeLabel} /></ReportPaper>
        </PrintPortal>}
    </>;
}
