// eslint-disable-next-line react-hooks/exhaustive-deps
// eslint-disable-next-line @next/next/no-img-element
"use client";
import { useAppStore } from "@/stores/app-store";
import { Button } from "@/components/ui/button";
import { InstallPwaButton } from "@/components/InstallPwaButton";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Video,
  ClipboardList,
  FileText,
  Megaphone,
  MessageSquare,
  Send,
  LogOut,
  Loader2,
  FileDown,
  PlayCircle,
  CheckCircle2,
  BookOpen,
  Target,
  TrendingUp,
  ChevronLeft,
  ExternalLink,
  User,
  Lock,
  X,
  ListTodo,
  Search,
  HelpCircle,
  ArrowLeft,
  Rocket,
  Flag,
  XCircle,
  Timer,
  Layers,
  Swords
} from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import { BattleArena } from "@/components/student/BattleArena";
import { PracticeGenerator } from "@/components/student/PracticeGenerator";
import { XpChallengeBanner } from "@/components/student/XpChallengeBanner";
import Image from "next/image";
import { toast } from "sonner";
export function isPrivateLessonTitle(t) {
  var s = String(t || "").toLowerCase();
  if (!s) return false;
  return /\(\s*private\s*\)/.test(s) || /[\(（]\s*private\s*[)）]/.test(s) || s.indexOf("private") >= 0 || s.indexOf("\u0628\u0631\u0627\u064A\u0641\u062A") >= 0 || s.indexOf("\u0628\u0631\u064A\u0641\u062A") >= 0;
}
import { MathKeyboard } from "@/components/student/MathKeyboard";
import { PlatformLoader } from "@/components/PlatformLoader";
import { SecurePlayerModal } from "@/components/student/SecurePlayerModal";
import { ExamResultViewer } from "@/components/student/ExamResultViewer";
import { StudentComplaints } from "@/components/student/StudentComplaints";
import { BooksTab } from "@/components/student/BooksTab";
import { takePortalBundle, fetchPortalBundleOnce } from "@/lib/portal-prefetch";
import { getMyPhone } from "@/lib/my-identity";
import { useAntiCheat, AntiCheatModal, AntiCheatBadge } from "@/components/student/useAntiCheat";
import { FractionText } from "@/components/FractionText";
import BidiText from "@/components/BidiText";
import { useT } from "@/lib/i18n";
import { normalizeCorrectKey } from "@/lib/correct-key";
import { isWritingQuestion } from "@/lib/question-figures";
function hwVerdictPending(wa) {
  if (!wa) return false;
  if (wa.gradingStatus !== "graded") return true;
  if (wa.needsGrading === true) return true;
  if (wa.awardedPoints === void 0 || wa.awardedPoints === null) return true;
  var ans = String(wa.answer || "");
  if (ans.indexOf("[\u{1F4F7}") !== -1 && !String(wa.aiFeedback || wa.feedback || "").trim()) return true;
  return false;
}
function mcqChoiceList(q) {
  var opts = q && Array.isArray(q.options) ? q.options : [];
  var figs = q && Array.isArray(q.optionFigures) ? q.optionFigures : [];
  var n = Math.max(opts.length, figs.length);
  var out = [];
  for (var i = 0; i < n; i++) {
    var t = String(opts[i] == null ? "" : opts[i]);
    var f = figs[i] && figs[i].url ? String(figs[i].url) : "";
    var isPlaceholder = t.trim() === "" || t === "N/A" || t === "\u0644\u0627 \u064A\u0648\u062C\u062F";
    var fallback = f ? "\u{1F5BC} \u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 " + String.fromCharCode(65 + i) : "\u0627\u062E\u062A\u064A\u0627\u0631 " + String.fromCharCode(65 + i);
    out.push({ text: f && isPlaceholder ? "" : isPlaceholder && t.trim() === "" ? fallback : t, figUrl: f });
  }
  return out;
}
import {
  WorksheetQuestionBadge,
  WorksheetPageChip,
  WorksheetTableEditable,
  WorksheetTableReadonly,
  WorksheetFigure,
  isWorksheetQuestionSet,
  groupWorksheetPages,
  emptyTableValues,
  tableValuesAreEmpty,
  buildAnswerWithTable,
  parseTableValuesFromText
} from "@/components/worksheet/WorksheetParts";
export function StudentPortal() {
  return <StudentPortalInner />;
}
function StudentPortalInner() {
  const { currentStudent, logout } = useAppStore();
  const T = useT();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFullPortal, setShowFullPortal] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [activeTab, setActiveTab] = useState("videos");
  useEffect(function() {
    try {
      var rawM = sessionStorage.getItem("mg_active_solve");
      if (!rawM) return;
      var mM = JSON.parse(rawM);
      if (mM && mM.kind === "hw" && mM.id) {
        setActiveTab("homework");
        setShowFullPortal(true);
      } else if (mM && mM.kind === "exam" && mM.id) {
        setActiveTab("exams");
        setShowFullPortal(true);
      }
    } catch (eM) {
    }
  }, []);
  const [completedExamIds, setCompletedExamIds] = useState(/* @__PURE__ */ new Set());
  const [completedHwIds, setCompletedHwIds] = useState(/* @__PURE__ */ new Set());
  const [examResultsLoaded, setExamResultsLoaded] = useState(false);
  const grade = currentStudent?.grade || "";
  const studentId = currentStudent?.id || "";
  const [newHwCount, setNewHwCount] = useState(0);
  const [newExamCount, setNewExamCount] = useState(0);
  const [newDiscCount, setNewDiscCount] = useState(0);
  const [newComplaintCount, setNewComplaintCount] = useState(0);
  const tabSeenKeys = {
    homework: "mg_st_seen_hw_" + (studentId || "x"),
    exams: "mg_st_seen_ex_" + (studentId || "x"),
    discussions: "mg_st_seen_ds_" + (studentId || "x") + "_" + (grade || "g"),
    complaints: "mg_st_seen_cp_" + (studentId || "x")
  };
  var readSeenMs = function(tab) {
    try {
      var v = localStorage.getItem(tabSeenKeys[tab]) || "";
      var t = new Date(v).getTime();
      return isFinite(t) ? t : 0;
    } catch (e) {
      return 0;
    }
  };
  var writeSeenNow = function(tab) {
    try {
      localStorage.setItem(tabSeenKeys[tab], (/* @__PURE__ */ new Date()).toISOString());
    } catch (e) {
    }
  };
  useEffect(function() {
    if (!studentId || !grade) return;
    var alive = true;
    var check = async function() {
      try {
        var rh = await fetch("/api/homework?grade=" + encodeURIComponent(grade) + "&pageSize=50&studentId=" + encodeURIComponent(studentId), { cache: "no-store" });
        var jh = await rh.json();
        if (!alive) return;
        var hwList = Array.isArray(jh && jh.homework) ? jh.homework : [];
        if (activeTab === "homework") {
          writeSeenNow("homework");
          setNewHwCount(0);
        } else {
          var hwSeen = readSeenMs("homework");
          if (!hwSeen) writeSeenNow("homework");
          else setNewHwCount(hwList.filter(function(h) {
            var t2 = new Date((h && (h.createdAt || "")).toString()).getTime();
            return isFinite(t2) && t2 > hwSeen;
          }).length);
        }
        var rex = await fetch("/api/exams?grade=" + encodeURIComponent(grade) + "&pageSize=50&studentId=" + encodeURIComponent(studentId), { cache: "no-store" });
        var jex = await rex.json();
        if (!alive) return;
        var exList = Array.isArray(jex && jex.exams) ? jex.exams : [];
        if (activeTab === "exams") {
          writeSeenNow("exams");
          setNewExamCount(0);
        } else {
          var exSeen = readSeenMs("exams");
          if (!exSeen) writeSeenNow("exams");
          else setNewExamCount(exList.filter(function(e2) {
            var t2 = new Date((e2 && (e2.createdAt || "")).toString()).getTime();
            return isFinite(t2) && t2 > exSeen;
          }).length);
        }
        var rd = await fetch("/api/discussions?grade=" + encodeURIComponent(grade) + "&pageSize=100", { cache: "no-store" });
        var jd = await rd.json();
        if (!alive) return;
        var dsList = Array.isArray(jd && jd.discussions) ? jd.discussions : [];
        if (activeTab === "discussions") {
          writeSeenNow("discussions");
          setNewDiscCount(0);
        } else {
          var dsSeen = readSeenMs("discussions");
          if (!dsSeen) writeSeenNow("discussions");
          else setNewDiscCount(dsList.filter(function(d) {
            if (!d || d.studentId === studentId) return false;
            var t2 = new Date((d.createdAt || "").toString()).getTime();
            return isFinite(t2) && t2 > dsSeen;
          }).length);
        }
        var rc = await fetch("/api/complaints?studentId=" + encodeURIComponent(studentId) + "&phone=" + encodeURIComponent(getMyPhone()), { cache: "no-store" });
        var jc = await rc.json();
        if (!alive) return;
        var cpList = Array.isArray(jc && jc.complaints) ? jc.complaints : [];
        if (activeTab === "complaints") {
          writeSeenNow("complaints");
          setNewComplaintCount(0);
        } else {
          var cpSeen = readSeenMs("complaints");
          if (!cpSeen) writeSeenNow("complaints");
          else setNewComplaintCount(cpList.filter(function(c) {
            if (!c || !(c.reply || "").trim()) return false;
            var t2 = new Date((c.updatedAt || c.createdAt || "").toString()).getTime();
            return isFinite(t2) && t2 > cpSeen;
          }).length);
        }
      } catch (e) {
      }
    };
    check();
    var t = setInterval(function() {
      if (!document.hidden) check();
    }, 6e4);
    function onVis() {
      if (!document.hidden) check();
    }
    document.addEventListener("visibilitychange", onVis);
    return function() {
      alive = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [studentId, grade, activeTab]);
  useEffect(function() {
    if (!studentId) return;
    if (activeTab === "homework") {
      writeSeenNow("homework");
      setNewHwCount(0);
    } else if (activeTab === "exams") {
      writeSeenNow("exams");
      setNewExamCount(0);
    } else if (activeTab === "discussions") {
      writeSeenNow("discussions");
      setNewDiscCount(0);
    } else if (activeTab === "complaints") {
      writeSeenNow("complaints");
      setNewComplaintCount(0);
    }
  }, [activeTab, studentId]);
  useEffect(() => {
    if (!grade || !studentId) return;
    let cancelled = false;
    setExamResultsLoaded(false);
    (async () => {
      try {
        const preBundle = takePortalBundle(grade, studentId, currentStudent?.phone || "");
        const [videosRes, hwRes, examsRes, annRes, resultsRes, actRes, payRes, accessRes, progressRes, hwResultsRes] = await (preBundle || fetchPortalBundleOnce(grade, studentId, currentStudent?.phone || ""));
        if (cancelled) return;
        const videos = videosRes.videos || [];
        const watchedIds = new Set((actRes.activities || []).map((a) => a.details?.replace("Watched: ", "")));
        const approvedPayments = payRes.payments || [];
        const paidVideoIds = approvedPayments.map((p) => p.videoId).filter(Boolean);
        const grantedVideoIds = (accessRes.accesses || []).map((a) => a.videoId).filter(Boolean);
        const approvedVideoIds = /* @__PURE__ */ new Set([...paidVideoIds, ...grantedVideoIds]);
        const progressMap = {};
        (progressRes.progress || []).forEach((p) => {
          if (p.videoId && p.totalSeconds > 0) {
            var pct = Math.min(100, Math.round(p.watchedSeconds / p.totalSeconds * 100));
            progressMap[p.videoId] = pct;
            if (pct >= 90) watchedIds.add(p.videoId);
          }
        });
        setDashboardData({
          videos,
          homework: hwRes.homework || [],
          exams: examsRes.exams || [],
          announcements: annRes.announcements || [],
          examResults: resultsRes.results || [],
          watchedIds,
          approvedVideoIds,
          videoProgress: progressMap
        });
        var doneHw = [];
        (hwResultsRes.results || []).forEach(function(r) {
          if (r && r.homeworkId) doneHw.push(r.homeworkId);
        });
        if (doneHw.length > 0) {
          setCompletedHwIds(function(prev) {
            var n = new Set(prev);
            doneHw.forEach(function(id) {
              n.add(id);
            });
            return n;
          });
        }
        if (resultsRes && Array.isArray(resultsRes.results) && !resultsRes._fetchFailed) {
          setExamResultsLoaded(true);
        }
      } catch {
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [grade, studentId]);
  if (!showFullPortal) {
    if (loading) {
      return <PlatformLoader variant="inline" label="جاري تحميل بياناتك..." />;
    }
    const initialData = dashboardData;
    if (!initialData) return null;
    var dashboardNormalVideos = (initialData.videos || []).filter(function(v) {
      return !isPrivateLessonTitle(v.title);
    });
    var totalVideos = dashboardNormalVideos.length;
    var watchedCount = 0;
    var avgProgress = 0;
    var progressCount = 0;
    dashboardNormalVideos.forEach(function(v) {
      var prog = initialData.videoProgress[v.id];
      if (prog !== void 0) {
        avgProgress += prog;
        progressCount++;
      }
      if (initialData.watchedIds.has(v.id)) watchedCount++;
    });
    if (progressCount > 0) avgProgress = Math.round(avgProgress / progressCount);
    var pendingHwList = initialData.homework.filter(function(h) {
      return !completedHwIds.has(h.id);
    });
    var pendingExamList = initialData.exams.filter(function(e) {
      if (isExamScheduledAhead(e)) return false;
      if (e.ended) return false;
      return !initialData.examResults.find(function(r) {
        return r.examId === e.id;
      });
    });
    var pendingHomework = pendingHwList.length;
    var pendingExams = pendingExamList.length;
    return <div className="flex-1 py-6 px-4 sm:px-6">
        {
      /* (ر22) معلومة/حكمة اليوم انتقلت لمستوى الصفحة (page.tsx) — تفضل ثابتة جوه البورتال كمان */
    }
        <div className="mx-auto max-w-4xl space-y-5">
          {
      /* Welcome Card + Quick Actions on top */
    }
          <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-primary/20">
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-lg font-bold truncate">{T("\u0623\u0647\u0644\u0627\u064B \u064A\u0627", "Welcome") + " " + (currentStudent?.name?.split(" ")[0] || "") + " \u{1F44B}"}</h1>
                    <p className="text-xs text-muted-foreground">{T("\u0643\u0644 \u062D\u0627\u062C\u062A\u0643 \u0647\u0646\u0627 \u0641\u064A \u0645\u0643\u0627\u0646 \u0648\u0627\u062D\u062F", "Everything you need in one place")}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {
      /* (Z-7) زرار «التطبيق» في بورتال الطالب — زي Maths-Genius */
    }
                  <InstallPwaButton variant="outline" size="sm" className="gap-1.5 h-11 sm:h-8 shrink-0" />
                  <Button variant="outline" size="sm" onClick={() => setShowGuide(true)} className="gap-1.5 h-11 sm:h-8">
                    <HelpCircle className="h-4 w-4" />
                    <span className="hidden sm:inline">{T("\u062F\u0644\u064A\u0644 \u0627\u0644\u062A\u0639\u0627\u0645\u0644", "Guide")}</span>
                  </Button>
                  <Button variant="ghost" size="sm" onClick={logout} className="text-destructive hover:text-destructive hover:bg-destructive/10 h-11 sm:h-8 shrink-0">
                    <LogOut className="h-4 w-4 ml-1" />
                    <span className="hidden sm:inline">{T("\u062E\u0631\u0648\u062C", "Logout")}</span>
                  </Button>
                </div>
              </div>
              {
      /* Big Enter Button */
    }
              <Button
      onClick={() => setShowFullPortal(true)}
      className="w-full mt-4 min-h-[48px] font-bold text-base gap-2"
    >
                <Rocket className="h-5 w-5" />
                {T("\u064A\u0644\u0627 \u0646\u062F\u062E\u0644 \u0635\u0641\u062D\u062A\u0646\u0627", "Let's Go")}
              </Button>
            </CardContent>
          </Card>

          {
      /* Quick Stats */
    }
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
      { icon: Video, label: T("\u0627\u0644\u062F\u0631\u0648\u0633", "Lessons"), value: totalVideos, sub: watchedCount + " " + T("\u0627\u062A\u0641\u0631\u062C\u062A", "watched"), color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30" },
      { icon: ClipboardList, label: T("\u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A", "Homework"), value: pendingHomework, sub: pendingHomework > 0 ? T("\u0645\u062D\u062A\u0627\u062C\u0629 \u062A\u062A\u0633\u0644\u0645", "to submit") : T("\u0643\u0644\u0647 \u062A\u0645\u0627\u0645", "All done"), color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30" },
      { icon: FileText, label: T("\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "Exams"), value: pendingExams, sub: pendingExams > 0 ? T("\u0644\u0633\u0647 \u0645\u062A\u0642\u062F\u0645\u062A\u0634", "not taken yet") : T("\u062E\u0644\u0635\u062A \u0643\u0644\u0647\u0627", "All done"), color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30" },
      { icon: TrendingUp, label: T("\u0627\u0644\u0645\u0634\u0627\u0647\u062F\u0629", "Watching"), value: avgProgress + "%", sub: progressCount + " " + T("\u0641\u064A\u062F\u064A\u0648", "videos"), color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30" }
    ].map((s, i) => <Card key={i} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-lg ${s.color} flex items-center justify-center shrink-0`}>
                      <s.icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl font-bold leading-tight">{s.value}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{s.label}</p>
                      <p className="text-[10px] text-muted-foreground/70 truncate">{s.sub}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>)}
          </div>

          {
      /* Pending Tasks Section */
    }
          {(pendingHomework > 0 || pendingExams > 0) && <Card className="border-amber-500/30 bg-amber-50/50 dark:bg-amber-900/10">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <ListTodo className="h-5 w-5 text-amber-600" />
                  <h2 className="font-bold text-sm">{T("\u0627\u0644\u0644\u064A \u0644\u0627\u0632\u0645 \u062A\u0639\u0645\u0644\u0647 \u062F\u0644\u0648\u0642\u062A\u064A", "To Do Now")}</h2>
                  <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-600 mr-auto">{pendingHomework + pendingExams} {T("\u062D\u0627\u062C\u0629", "items")}</Badge>
                </div>
                <div className="space-y-2">
                  {pendingHwList.slice(0, 3).map(function(hw) {
      var hasMCQ = false;
      try {
        if (hw.questions) {
          var parsed = JSON.parse(hw.questions);
          hasMCQ = parsed.length > 0;
        }
      } catch {
      }
      return <button
        key={hw.id}
        onClick={() => setShowFullPortal(true)}
        className="w-full flex items-center gap-3 p-2 rounded-lg bg-white dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-right"
      >
                        <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                          <ClipboardList className="h-4 w-4 text-blue-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">{hw.title}</p>
                          <p className="text-[10px] text-muted-foreground">واجب {hasMCQ ? "\xB7 " + JSON.parse(hw.questions || "[]").length + " \u0623\u0633\u0626\u0644\u0629" : ""}</p>
                        </div>
                        <Badge variant="outline" className="text-[9px] border-blue-500/30 text-blue-500">واجب</Badge>
                        <ChevronLeft className="h-3 w-3 text-muted-foreground shrink-0" />
                      </button>;
    })}
                  {pendingExamList.slice(0, 2).map(function(exam) {
      return <button
        key={exam.id}
        onClick={() => setShowFullPortal(true)}
        className="w-full flex items-center gap-3 p-2 rounded-lg bg-white dark:bg-white/5 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors text-right"
      >
                        <div className="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center shrink-0">
                          <FileText className="h-4 w-4 text-orange-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">{exam.title}</p>
                          <p className="text-[10px] text-muted-foreground">امتحان</p>
                        </div>
                        <Badge variant="outline" className="text-[9px] border-orange-500/30 text-orange-500">امتحان</Badge>
                        <ChevronLeft className="h-3 w-3 text-muted-foreground shrink-0" />
                      </button>;
    })}
                </div>
              </CardContent>
            </Card>}

          {
      /* Videos Preview with Progress */
    }
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Video className="h-4 w-4 text-purple-600" />
                {T("\u0627\u0644\u062F\u0631\u0648\u0633", "Lessons")} ({watchedCount}/{totalVideos} {T("\u0627\u062A\u0641\u0631\u062C\u062A", "watched")})
              </h2>
              <Button variant="link" size="sm" className="text-xs p-0 h-auto" onClick={() => setShowFullPortal(true)}>
                {T("\u0628\u0635 \u0639\u0644\u0649 \u0627\u0644\u0643\u0644", "See All")}
              </Button>
            </div>
            <VideosTab videos={dashboardNormalVideos} watchedIds={initialData.watchedIds} approvedVideoIds={initialData.approvedVideoIds} studentId={studentId} grade={grade} videoProgress={initialData.videoProgress} studentStatus={currentStudent?.status} isPaidAccess={currentStudent?.isPaidAccess} studentName={currentStudent?.name || ""} studentPhone={currentStudent?.phone || ""} />
          </div>

          {
      /* Guide modal */
    }
          {showGuide && <StudentGuide onClose={() => setShowGuide(false)} onEnterPortal={() => {
      setShowGuide(false);
      setShowFullPortal(true);
    }} />}
        </div>
      </div>;
  }
  if (!dashboardData) return null;
  const normalVideos = (dashboardData.videos || []).filter(function(v) {
    return !isPrivateLessonTitle(v.title);
  });
  const privateVideos = (dashboardData.videos || []).filter(function(v) {
    return isPrivateLessonTitle(v.title);
  });
  const tabs = [
    { id: "videos", label: T("\u0627\u0644\u062F\u0631\u0648\u0633", "Lessons"), icon: Video },
    /* (2026-ص5) تاب «برايفت» — بيظهر بس لما فيه حصص برايفت في صف الطالب */
    ...privateVideos.length > 0 ? [{ id: "private", label: T("\u0628\u0631\u0627\u064A\u0641\u062A", "Private"), icon: Lock }] : [],
    { id: "homework", label: T("\u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A", "Homework"), icon: ClipboardList },
    { id: "exams", label: T("\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A", "Exams"), icon: FileText },
    /* (2026-و40) الكتب والملازم — مكتبة PDF الطالب يفتحها/يحملها */
    { id: "books", label: T("\u0627\u0644\u0643\u062A\u0628 \u0648\u0627\u0644\u0645\u0644\u0627\u0632\u0645", "Books"), icon: BookOpen },
    { id: "announcements", label: T("\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A", "Alerts"), icon: Megaphone },
    /* (و70) تاب المجتمع اتشال بطلب المستر (المجتمعات) */
    { id: "complaints", label: T("\u0627\u0644\u0634\u0643\u0627\u0648\u064A", "Complaints"), icon: Flag },
    /* (2026-ز13) ساحة التحدي + اتدرب أكتر — تسميات إنجليزي بطلب المستر */
    { id: "arena", label: "Arena", icon: Swords },
    { id: "practice", label: "Practice", icon: Target }
  ];
  const tabBadges = {
    homework: newHwCount,
    exams: newExamCount,
    discussions: newDiscCount,
    complaints: newComplaintCount
  };
  return <div className="flex-1 flex flex-col">
      {
    /* (ر22) معلومة/حكمة اليوم انتقلت لمستوى الصفحة (page.tsx) — للكل ومن غير مؤقت */
  }
      {
    /* Top Bar */
  }
      <div className="border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowFullPortal(false)} className="gap-1 h-11 sm:h-8 shrink-0">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">{T("\u0631\u062C\u0648\u0639", "Back")}</span>
          </Button>
          <h1 className="font-bold text-sm sm:text-base truncate">{currentStudent?.name?.split(" ")[0]}</h1>
          <Badge variant="outline" className="text-[10px] hidden sm:inline-flex">{grade}</Badge>
        </div>
        <div className="flex items-center gap-2">
          {
    /* (و64) الزراير الموحدة موجودة في النافبار اللي ظاهر فوق في كل الشاشات —
      ممنوع التكرار هنا */
  }
          <Button variant="ghost" size="sm" onClick={logout} className="text-destructive hover:text-destructive hover:bg-destructive/10">
            <LogOut className="h-4 w-4 ml-1" />
            <span className="hidden sm:inline">{T("\u062E\u0631\u0648\u062C", "Logout")}</span>
          </Button>
        </div>
      </div>

      {
    /* Tab Bar — (2026-و109) تحسين الموبايل: قص بتدرج عند الحافة + سحب ناعم snap + من غير سكرول بار */
  }
      <div className="border-b px-4 flex gap-1 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%_-_32px),transparent)]">
        {tabs.map((tab) => <button
    key={tab.id}
    onClick={() => setActiveTab(tab.id)}
    className={`flex items-center gap-1.5 px-3 sm:px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${activeTab === tab.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
  >
            <tab.icon className="h-4 w-4" />
            {tab.label}
            {
    /* (2026-و59) شارة حمراء بعدّاد رقمي — زي صفحة الأدمن بالظبط */
  }
            {tabBadges[tab.id] > 0 && <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold">{tabBadges[tab.id] > 99 ? "99+" : tabBadges[tab.id]}</span>}
          </button>)}
      </div>

      {
    /* (وN17) تحدي الإكس بي اليومي — بانر فوق محتوى التابات في كل صفحة الطالب */
  }
      <div className="px-4 pt-4">
        <XpChallengeBanner />
      </div>

      {
    /* Tab Content */
  }
      <div className="flex-1 overflow-y-auto p-4">
        {
    /* (2026-ص5) الدروس العادي من غير البرايفت + تاب برايفت بيفتحها لوحدها */
  }
        {activeTab === "videos" && <VideosTab videos={normalVideos} watchedIds={dashboardData.watchedIds} approvedVideoIds={dashboardData.approvedVideoIds} studentId={studentId} grade={grade} videoProgress={dashboardData.videoProgress} studentStatus={currentStudent?.status} isPaidAccess={currentStudent?.isPaidAccess} studentName={currentStudent?.name || ""} studentPhone={currentStudent?.phone || ""} />}
        {activeTab === "private" && <VideosTab videos={privateVideos} watchedIds={dashboardData.watchedIds} approvedVideoIds={dashboardData.approvedVideoIds} studentId={studentId} grade={grade} videoProgress={dashboardData.videoProgress} studentStatus={currentStudent?.status} isPaidAccess={currentStudent?.isPaidAccess} studentName={currentStudent?.name || ""} studentPhone={currentStudent?.phone || ""} />}
        {activeTab === "homework" && <HomeworkTab homework={dashboardData.homework} studentId={studentId} completedHwIds={completedHwIds} onHwSubmitted={(id) => setCompletedHwIds((prev) => /* @__PURE__ */ new Set([...prev, id]))} />}
        {activeTab === "exams" && <ExamsTab exams={dashboardData.exams} results={dashboardData.examResults} completedExamIds={completedExamIds} onExamSubmitted={(id) => setCompletedExamIds((prev) => /* @__PURE__ */ new Set([...prev, id]))} studentId={studentId} resultsLoaded={examResultsLoaded} onGoHome={() => setActiveTab("videos")} />}
        {activeTab === "books" && <BooksTab grade={grade} />}
        {activeTab === "announcements" && <AnnouncementsTab announcements={dashboardData.announcements} />}
        {
    /* (و70) تاب المجتمع اتشال بطلب المستر */
  }
        {activeTab === "complaints" && <StudentComplaints studentId={studentId} studentName={currentStudent?.name || ""} studentPhone={currentStudent?.phone || ""} grade={grade} />}
        {
    /* (2026-ز13) ساحة التحدي (جروبات + تحدي المستر + فلاش كاردز) + اتدرب أكتر */
  }
        {activeTab === "arena" && <BattleArena studentId={studentId} studentName={currentStudent?.name || ""} grade={grade} />}
        {activeTab === "practice" && <PracticeGenerator grade={grade} />}
      </div>
    </div>;
}
function ytIdOf(url) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/);
  return match ? match[1] : null;
}
function fmtDur(sec) {
  var s = Math.round(Number(sec) || 0);
  if (s <= 0) return "";
  var h = Math.floor(s / 3600);
  var m = Math.floor(s % 3600 / 60);
  var ss = s % 60;
  if (h > 0) return h + ":" + String(m).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
  return m + ":" + String(ss).padStart(2, "0");
}
function DurIcon() {
  return <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" strokeLinecap="round" /></svg>;
}
function videoKindOf(v) {
  if (v.kind) {
    if (v.kind === "embed") return "youtube";
    return v.kind === "link" && (v.url || "").trim() ? "file" : v.kind;
  }
  if (ytIdOf(v.url || "")) return "youtube";
  if (v.filePath && /\.(mp4|webm|mov|avi)$/i.test(v.filePath)) return "file";
  if (v.url && String(v.url).trim()) return "file";
  return "none";
}
function VideosTab({ videos, watchedIds, approvedVideoIds, studentId, grade, videoProgress, studentStatus, isPaidAccess, studentName, studentPhone }) {
  const { setView, setPendingPaymentVideo } = useAppStore();
  const [localWatched, setLocalWatched] = useState(watchedIds);
  const [videoSchedules, setVideoSchedules] = useState({});
  const [hiddenVideoIds, setHiddenVideoIds] = useState(/* @__PURE__ */ new Set());
  const [hiddenGroupKeys, setHiddenGroupKeys] = useState(/* @__PURE__ */ new Set());
  const [activeLessonVideo, setActiveLessonVideo] = useState(null);
  useEffect(() => {
    if (!studentId) return;
    fetch("/api/video-schedule?studentId=" + studentId).then(function(r) {
      return r.json();
    }).then(function(data) {
      var map = {};
      (data.schedules || []).forEach(function(s) {
        map[s.videoId] = s;
      });
      setVideoSchedules(map);
      setHiddenVideoIds(new Set(data.hiddenVideoIds || []));
    }).catch(function() {
    });
  }, [studentId]);
  useEffect(() => {
    if (!studentId) return;
    fetch("/api/lesson-hide?studentId=" + studentId).then(function(r) {
      return r.json();
    }).then(function(data) {
      setHiddenGroupKeys(new Set(data.hiddenGroupKeys || []));
    }).catch(function() {
    });
  }, [studentId]);
  const [purchasedLive, setPurchasedLive] = useState(null);
  const [accessUncertain, setAccessUncertain] = useState(false);
  useEffect(function() {
    if (!studentId) return;
    var alive = true;
    var load = function() {
      Promise.all([
        fetch("/api/payments?studentId=" + studentId + "&phone=" + encodeURIComponent(studentPhone || "") + "&status=approved&pageSize=200").then(function(r) {
          return r.ok ? r.json() : null;
        }).catch(function() {
          return null;
        }),
        fetch("/api/video-access?studentId=" + studentId + "&phone=" + encodeURIComponent(studentPhone || "")).then(function(r) {
          return r.ok ? r.json() : null;
        }).catch(function() {
          return null;
        })
      ]).then(function(res) {
        if (!alive) return;
        if (!res[0] && !res[1]) {
          setAccessUncertain(true);
          return;
        }
        var ids = /* @__PURE__ */ new Set();
        (res[0] && res[0].payments || []).forEach(function(p) {
          if (p && p.videoId) ids.add(String(p.videoId));
        });
        (res[1] && res[1].accesses || []).forEach(function(a) {
          if (a && a.videoId) ids.add(String(a.videoId));
        });
        setAccessUncertain(false);
        setPurchasedLive(ids);
      });
    };
    load();
    var onVis = function() {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", onVis);
    return function() {
      alive = false;
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [studentId]);
  const effectiveApproved = useMemo(function() {
    var s = new Set(approvedVideoIds);
    if (purchasedLive) purchasedLive.forEach(function(id) {
      s.add(id);
    });
    return s;
  }, [approvedVideoIds, purchasedLive]);
  const isVideoLocked = (videoId) => {
    var sched = videoSchedules[videoId];
    if (!sched || !sched.unlockAt) return { locked: false };
    var unlockDate = new Date(sched.unlockAt);
    if (unlockDate.getTime() > Date.now()) {
      return { locked: true, unlockAt: unlockDate, schedule: sched };
    }
    return { locked: false };
  };
  const isFreeStudent = studentStatus === "approved" && isPaidAccess !== true;
  const isPaidStudent = studentStatus === "paid" || isPaidAccess === true;
  const trackVideoWatch = (videoId) => {
    if (!studentId || localWatched.has(videoId)) return;
    setLocalWatched((prev) => /* @__PURE__ */ new Set([...prev, videoId]));
    fetch("/api/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, action: "watched_video", details: `Watched: ${videoId}` })
    }).catch(() => {
    });
  };
  const [progressOverrides, setProgressOverrides] = useState({});
  const mergedProgress = useMemo(function() {
    return Object.assign({}, videoProgress, progressOverrides);
  }, [videoProgress, progressOverrides]);
  const orderedVideos = useMemo(function() {
    return videos.slice().sort(function(a, b) {
      var sa = Number(a.sortIndex) || 0;
      var sb = Number(b.sortIndex) || 0;
      if (sa !== sb) return sa - sb;
      var ta = new Date(a.createdAt || 0).getTime();
      var tb = new Date(b.createdAt || 0).getTime();
      return tb - ta;
    });
  }, [videos]);
  var groupKeyOf = function(v) {
    return String(v && v.groupKey || "");
  };
  const visibleOrdered = useMemo(function() {
    return orderedVideos.filter(function(v) {
      if (hiddenVideoIds.has(v.id)) return false;
      var k = groupKeyOf(v);
      if (k && hiddenGroupKeys.has(k)) return false;
      return true;
    });
  }, [orderedVideos, hiddenVideoIds, hiddenGroupKeys]);
  const seqOrdered = useMemo(function() {
    var anchor = {};
    visibleOrdered.forEach(function(v) {
      var k = groupKeyOf(v);
      if (!k) return;
      var t = new Date(v.createdAt || 0).getTime() || 0;
      if (!(k in anchor) || t < anchor[k]) anchor[k] = t;
    });
    return visibleOrdered.slice().sort(function(a, b) {
      var ka = groupKeyOf(a), kb = groupKeyOf(b);
      var ta = ka ? anchor[ka] || 0 : new Date(a.createdAt || 0).getTime() || 0;
      var tb = kb ? anchor[kb] || 0 : new Date(b.createdAt || 0).getTime() || 0;
      if (ta !== tb) return ta - tb;
      return (a.orderIndex || 0) - (b.orderIndex || 0);
    });
  }, [visibleOrdered]);
  const lockedMap = useMemo(function() {
    var map = {};
    var prevTrackable = null;
    seqOrdered.forEach(function(v) {
      var k = videoKindOf(v);
      var trackable = k === "youtube" || k === "file";
      if (trackable && prevTrackable) {
        var pct = mergedProgress[prevTrackable] || 0;
        map[v.id] = pct < 99;
      } else {
        map[v.id] = false;
      }
      var paidNoAccess = (Number(v.price) || 0) > 0 && !effectiveApproved.has(v.id) && !accessUncertain;
      if (trackable && !paidNoAccess) prevTrackable = v.id;
    });
    return map;
  }, [seqOrdered, mergedProgress, effectiveApproved, accessUncertain]);
  const prevVideoMap = useMemo(function() {
    var map = {};
    var prevTrackable = null;
    seqOrdered.forEach(function(v) {
      var k = videoKindOf(v);
      var trackable = k === "youtube" || k === "file";
      if (trackable && prevTrackable) map[v.id] = prevTrackable;
      var paidNoAccess = (Number(v.price) || 0) > 0 && !effectiveApproved.has(v.id) && !accessUncertain;
      if (trackable && !paidNoAccess) prevTrackable = v.id;
    });
    return map;
  }, [seqOrdered, effectiveApproved, accessUncertain]);
  const groupPartsMap = useMemo(function() {
    var map = {};
    orderedVideos.forEach(function(v) {
      var k = groupKeyOf(v);
      if (!k || hiddenVideoIds.has(v.id) || hiddenGroupKeys.has(k)) return;
      if (!map[k]) map[k] = [];
      map[k].push(v);
    });
    Object.keys(map).forEach(function(k) {
      map[k].sort(function(a, b) {
        var oa = a.orderIndex || 0, ob = b.orderIndex || 0;
        if (oa !== ob) return oa - ob;
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      });
    });
    return map;
  }, [orderedVideos, hiddenVideoIds, hiddenGroupKeys]);
  const [openLessonKey, setOpenLessonKey] = useState(null);
  const openLesson = useMemo(function() {
    if (!openLessonKey) return null;
    var parts = groupPartsMap[openLessonKey];
    if (!parts || parts.length === 0) return null;
    return { key: openLessonKey, title: parts[0].title, parts };
  }, [openLessonKey, groupPartsMap]);
  const openPlayModal = (video) => {
    if (lockedMap[video.id]) {
      toast.error("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u062F\u0647 \u0647\u064A\u062A\u0641\u062A\u062D \u0623\u0648\u0644 \u0645\u0627 \u062A\u0634\u0648\u0641 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u0643\u0627\u0645\u0644 (100%) \u2014 \u0643\u0645\u0651\u0644 \u0645\u0634\u0627\u0647\u062F\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u0627\u0644\u0623\u0648\u0644", { duration: 6e3 });
      return;
    }
    fetch("/api/video-ticket?videoId=" + video.id + "&studentId=" + encodeURIComponent(studentId || "") + "&phone=" + encodeURIComponent(getMyPhone())).then(function(r) {
      return r.json().then(function(d) {
        return { status: r.status, ok: r.ok, d };
      });
    }).then(function(res) {
      if (res.ok && res.d.ok && res.d.ticket) {
        setActiveLessonVideo({ ...video, playTicket: res.d.ticket });
      } else if (res.status === 402) {
        setPendingPaymentVideo({ id: video.id, title: video.title, price: video.price || 0, grade });
        setView("student-payment");
      } else {
        toast.error(res.d.error || "\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0645\u0634 \u0645\u062A\u0627\u062D \u2014 \u0644\u0648 \u062F\u0641\u0639\u062A \u062A\u0648\u0627\u0635\u0644 \u0645\u0639 \u0627\u0644\u0625\u062F\u0627\u0631\u0629", { duration: 6e3 });
      }
    }).catch(function() {
      toast.error("\u062D\u0635\u0644 \u062E\u0637\u0623 \u0641\u064A \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0641\u064A\u062F\u064A\u0648");
    });
  };
  if (videos.length === 0) return <EmptyState message="لا توجد دروس حالياً" />;
  return <>
      <div className="grid gap-4 md:grid-cols-2">
      {orderedVideos.map((video) => {
    if (hiddenVideoIds.has(video.id)) return null;
    const gKey = groupKeyOf(video);
    if (gKey) {
      const gParts = groupPartsMap[gKey] || [];
      if (gParts.length === 0 || gParts[0].id !== video.id) return null;
      if (gParts.length > 1) {
        const first = gParts[0];
        const schedG = isVideoLocked(first.id);
        const gThumb = first.thumbnail || first.thumb || null;
        const gProgress = Math.round(gParts.reduce(function(s, p) {
          return s + (mergedProgress[p.id] || 0);
        }, 0) / gParts.length);
        const allWatched = gParts.every(function(p) {
          return localWatched.has(p.id);
        });
        const gHasPrice = (first.price || 0) > 0;
        const gNeedsPay = gHasPrice && !accessUncertain && !gParts.some(function(pp) {
          return effectiveApproved.has(pp.id);
        });
        if (schedG.locked && schedG.unlockAt) {
          return <Card key={gKey} className="overflow-hidden border-amber-500/30">
                  <div className="relative aspect-video bg-gradient-to-br from-amber-900/50 to-black flex flex-col items-center justify-center gap-3 p-4">
                    <div className="h-14 w-14 rounded-full bg-amber-500/20 flex items-center justify-center">
                      <Lock className="h-7 w-7 text-amber-400" />
                    </div>
                    <div className="text-center">
                      <p className="text-white font-bold text-sm mb-1">الدرس هيفتح بعد ما تحضر الحصة بتاعتك</p>
                      <CountdownTimer unlockAt={schedG.unlockAt} />
                    </div>
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-semibold text-sm">{video.title}</h3>
                    <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1"><Layers className="h-3 w-3" />{gParts.length} فيديوهات في الدرس</p>
                  </CardContent>
                </Card>;
        }
        return <Card key={gKey} className={`overflow-hidden transition-all border-emerald-500/30 ${allWatched ? "border-emerald-500/60" : ""}`}>
                <div className="relative aspect-video bg-black">
                  {gNeedsPay ? <div className="w-full h-full relative">
                      {gThumb ? <Image src={gThumb} alt={video.title} fill className="object-cover blur-sm" sizes="(max-width: 640px) 100vw, 50vw" unoptimized loading="eager" /> : <div className="w-full h-full bg-gradient-to-br from-black/80 to-black" />}
                      <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-3 z-20">
                        <div className="h-14 w-14 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
                          <Lock className="h-7 w-7 text-white" />
                        </div>
                        <Badge className="text-lg px-4 py-1.5 bg-amber-500 text-white">
                          بفلوس — {first.price} ج.م
                        </Badge>
                        <Button
          className="mt-1"
          onClick={() => {
            setPendingPaymentVideo({
              id: first.id,
              title: first.title,
              price: first.price || 0,
              grade
            });
            setView("student-payment");
          }}
        >
                          ادفع الآن
                        </Button>
                      </div>
                    </div> : <div
          className="w-full h-full relative cursor-pointer group/vid"
          onClick={function() {
            setOpenLessonKey(gKey);
          }}
          role="button"
          aria-label={"\u0641\u062A\u062D \u062F\u0631\u0633 " + video.title + " \u2014 " + gParts.length + " \u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A"}
        >
                      {gThumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={gThumb} alt={video.title} className="w-full h-full object-cover transition-transform duration-500 group-hover/vid:scale-105" draggable={false} />
        ) : <div className="w-full h-full bg-gradient-to-br from-black/80 to-black" />}
                      <div className="absolute inset-0 bg-black/25 group-hover/vid:bg-black/40 transition-colors" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center shadow-2xl transition-transform group-hover/vid:scale-110">
                          <PlayCircle className="h-8 w-8 text-primary ml-0.5" />
                        </div>
                      </div>
                      <div className="absolute top-2 left-2 z-20">
                        <Badge className="bg-emerald-600 text-white text-[10px] gap-1 px-2">
                          <Layers className="h-3 w-3" />{gParts.length} فيديوهات
                        </Badge>
                      </div>
                      {
          /* (2026-د) إجمالي مدة الدرس ⏱ */
        }
                      {gParts.reduce(function(acc, p) {
          return acc + (Number(p.durationSec) || 0);
        }, 0) > 0 && !gNeedsPay && <div className="absolute top-9 left-2 z-20 flex items-center gap-1 rounded-md bg-black/80 border border-white/15 px-1.5 py-0.5 text-white text-[10px] font-bold" dir="ltr">
                          <DurIcon />
                          {fmtDur(gParts.reduce(function(acc, p) {
          return acc + (Number(p.durationSec) || 0);
        }, 0))}
                        </div>}
                    </div>}
                  {gProgress > 0 && !gNeedsPay && <div className="absolute bottom-0 left-0 right-0 z-30">
                      <div className="w-full h-1.5 bg-black/30">
                        <div
          className={`h-full transition-all ${gProgress >= 90 ? "bg-emerald-500" : gProgress >= 50 ? "bg-amber-500" : "bg-red-500"}`}
          style={{ width: gProgress + "%" }}
        />
                      </div>
                    </div>}
                  {allWatched && <div className="absolute top-2 right-2 z-30">
                      <Badge className="bg-emerald-500 text-white text-[10px] gap-1">
                        <CheckCircle2 className="h-3 w-3" /> خلصت الدرس
                      </Badge>
                    </div>}
                </div>
                <CardContent className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm truncate flex-1">{video.title}</h3>
                    {gProgress > 0 && !gNeedsPay && <span className={`text-[11px] font-bold shrink-0 ${gProgress >= 90 ? "text-emerald-600" : gProgress >= 50 ? "text-amber-600" : "text-red-500"}`}>
                        {gProgress}%
                      </span>}
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1">
                    <Layers className="h-3 w-3" />{gParts.length} فيديوهات في الدرس — دوس عشان تشوفهم بالترتيب
                  </p>
                </CardContent>
              </Card>;
      }
    }
    const kind = videoKindOf(video);
    const isVideoFile = kind === "file";
    const isWatched = localWatched.has(video.id);
    const thumbSrc = video.thumbnail || video.thumb || null;
    const hasPrice = (video.price || 0) > 0;
    const hasApprovedPayment = effectiveApproved.has(video.id);
    const needsPay = hasPrice && !hasApprovedPayment && !accessUncertain;
    const progress = mergedProgress[video.id] || 0;
    const isSeqLocked = lockedMap[video.id] === true;
    const prevVideoId = prevVideoMap[video.id];
    const prevPct = prevVideoId ? mergedProgress[prevVideoId] || 0 : 0;
    const scheduleInfo = isVideoLocked(video.id);
    if (scheduleInfo.locked && scheduleInfo.unlockAt) {
      return <Card key={video.id} className="overflow-hidden border-amber-500/30">
              <div className="relative aspect-video bg-gradient-to-br from-amber-900/50 to-black flex flex-col items-center justify-center gap-3 p-4">
                <div className="h-14 w-14 rounded-full bg-amber-500/20 flex items-center justify-center">
                  <Lock className="h-7 w-7 text-amber-400" />
                </div>
                <div className="text-center">
                  <p className="text-white font-bold text-sm mb-1">الفيديو هيفتح بعد ما تحضر الحصة بتاعتك</p>
                  <CountdownTimer unlockAt={scheduleInfo.unlockAt} />
                </div>
              </div>
              <CardContent className="p-3">
                <h3 className="font-semibold text-sm">{video.title}</h3>
              </CardContent>
            </Card>;
    }
    return <Card key={video.id} className={`overflow-hidden transition-all ${isWatched ? "border-emerald-500/30" : ""}`}>
            <div className="relative aspect-video bg-black">
              {needsPay ? <div className="w-full h-full relative">
                  {thumbSrc ? <Image src={thumbSrc} alt={video.title} fill className="object-cover blur-sm" sizes="(max-width: 640px) 100vw, 50vw" unoptimized loading="eager" /> : <div className="w-full h-full bg-gradient-to-br from-black/80 to-black" />}
                  <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-3 z-20">
                    <div className="h-14 w-14 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
                      <Lock className="h-7 w-7 text-white" />
                    </div>
                    <Badge className="text-lg px-4 py-1.5 bg-amber-500 text-white">
                      بفلوس — {video.price} ج.م
                    </Badge>
                    <Button
      className="mt-1"
      onClick={() => {
        setPendingPaymentVideo({
          id: video.id,
          title: video.title,
          price: video.price || 0,
          grade
        });
        setView("student-payment");
      }}
    >
                      ادفع الآن
                    </Button>
                  </div>
                </div> : isSeqLocked ? (
      // مقفول بالتسلسل — قفل + رسالة (طلب المستر: هيتفتح أول ما تشوف اللي قبله كامل)
      <div
        className="w-full h-full relative cursor-not-allowed select-none"
        onClick={function() {
          toast.error("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u062F\u0647 \u0647\u064A\u062A\u0641\u062A\u062D \u0623\u0648\u0644 \u0645\u0627 \u062A\u0634\u0648\u0641 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u0643\u0627\u0645\u0644 (100%) \u2014 \u0643\u0645\u0651\u0644 \u0645\u0634\u0627\u0647\u062F\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u0627\u0644\u0623\u0648\u0644", { duration: 6e3 });
        }}
        role="button"
        aria-label="الفيديو مقفول — هيتفتح أول ما تشوف الفيديو اللي قبله كامل"
      >
                  {thumbSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbSrc} alt={video.title} className="w-full h-full object-cover opacity-25 grayscale" draggable={false} />
      ) : <div className="w-full h-full bg-gradient-to-br from-black/80 to-black" />}
                  <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 z-20 px-4 text-center">
                    <div className="h-12 w-12 rounded-full bg-red-500/20 border border-red-400/40 flex items-center justify-center shrink-0">
                      <Lock className="h-6 w-6 text-red-400" />
                    </div>
                    <p className="text-white text-xs sm:text-sm font-bold leading-relaxed">
                      الفيديو ده هيتفتح أول ما تشوف الفيديو اللي قبله كامل
                    </p>
                    {prevPct > 0 && <p className="text-white/60 text-[10px]">نسبة الفيديو اللي قبله دلوقتي: {prevPct}%</p>}
                  </div>
                </div>
    ) : kind === "youtube" || isVideoFile ? (
      // كارت الدرس المحمي — صورة مصغرة بس (من غير أي براندينج ولا لينكات)
      // الفيديو نفسه بيتفتح في المشغل الآمن عن طريق تذكرة واحدة الاستخدام
      <div
        className="w-full h-full relative cursor-pointer group/vid"
        onClick={function() {
          openPlayModal(video);
        }}
        role="button"
        aria-label={"\u062A\u0634\u063A\u064A\u0644 " + video.title}
      >
                  {thumbSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbSrc} alt={video.title} className="w-full h-full object-cover transition-transform duration-500 group-hover/vid:scale-105" draggable={false} />
      ) : <div className="w-full h-full bg-gradient-to-br from-black/80 to-black" />}
                  <div className="absolute inset-0 bg-black/25 group-hover/vid:bg-black/40 transition-colors" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center shadow-2xl transition-transform group-hover/vid:scale-110">
                      <PlayCircle className="h-8 w-8 text-primary ml-0.5" />
                    </div>
                  </div>
                </div>
    ) : thumbSrc ? <div className="w-full h-full relative">
                  <Image src={thumbSrc} alt={video.title} fill className="object-cover" sizes="(max-width: 640px) 100vw, 50vw" unoptimized loading="eager" fetchPriority="high" />
                </div> : video.url ? <a href={video.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full h-full text-white/70 hover:text-white transition-colors">
                  <ExternalLink className="h-6 w-6" />
                  <span className="text-sm">فتح الرابط</span>
                </a> : <div className="flex items-center justify-center w-full h-full">
                  <Video className="h-10 w-10 text-white/30" />
                </div>}
              {
      /* (2026-د) بادج مدة الفيديو — "لما يتجاب يعرفوا الفيديو قد إيه" */
    }
              {!needsPay && video.durationSec > 0 && <div className="absolute bottom-2 left-2 z-30 flex items-center gap-1 rounded-md bg-black/80 border border-white/15 px-1.5 py-0.5 text-white text-[10px] font-bold" dir="ltr">
                  <DurIcon />
                  {fmtDur(video.durationSec)}
                </div>}
              {
      /* Progress Bar Overlay */
    }
              {progress > 0 && !needsPay && <div className="absolute bottom-0 left-0 right-0 z-30">
                  <div className="w-full h-1.5 bg-black/30">
                    <div
      className={`h-full transition-all ${progress >= 90 ? "bg-emerald-500" : progress >= 50 ? "bg-amber-500" : "bg-red-500"}`}
      style={{ width: progress + "%" }}
    />
                  </div>
                </div>}
              {isWatched && <div className="absolute top-2 right-2 z-30">
                  <Badge className="bg-emerald-500 text-white text-[10px] gap-1">
                    <CheckCircle2 className="h-3 w-3" /> تمت المشاهدة
                  </Badge>
                </div>}
            </div>
            <CardContent className="p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm truncate flex-1">{video.title}</h3>
                {progress > 0 && !needsPay && <span className={`text-[11px] font-bold shrink-0 ${progress >= 90 ? "text-emerald-600" : progress >= 50 ? "text-amber-600" : "text-red-500"}`}>
                    {progress}%
                  </span>}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{new Date(video.createdAt).toLocaleDateString("ar-EG")}</p>
            </CardContent>
          </Card>;
  })}
      </div>

      {
    /* (و104) صفحة الدرس — قائمة فيديوهات الدرس الواحد بالترتيب (١، ٢، ٣…) — الطالب يشوفهم واحد واحد */
  }
      {openLesson && <LessonPartsModal
    title={openLesson.title}
    parts={openLesson.parts}
    mergedProgress={mergedProgress}
    lockedMap={lockedMap}
    approvedVideoIds={effectiveApproved}
    payUncertain={accessUncertain}
    localWatched={localWatched}
    onClose={function() {
      setOpenLessonKey(null);
    }}
    onPlayPart={function(p) {
      openPlayModal(p);
    }}
    onPayPart={function(p) {
      setPendingPaymentVideo({ id: p.id, title: "\u0627\u0644\u062F\u0631\u0633 \u0643\u0627\u0645\u0644: " + p.title, price: p.price || 0, grade });
      setView("student-payment");
    }}
  />}

      {
    /* المشغل الآمن — تذكرة واحدة الاستخدام، مفيش أي لينك في الصفحة */
  }
      {activeLessonVideo && activeLessonVideo.playTicket && <SecurePlayerModal
    ticket={activeLessonVideo.playTicket}
    title={activeLessonVideo.title}
    poster={activeLessonVideo.thumbnail || activeLessonVideo.thumb || void 0}
    videoId={activeLessonVideo.id}
    studentId={studentId}
    onWatch={function() {
      trackVideoWatch(activeLessonVideo.id);
      setLocalWatched(function(prev) {
        return /* @__PURE__ */ new Set([...prev, activeLessonVideo.id]);
      });
    }}
    onClose={function() {
      var vid = activeLessonVideo.id;
      setActiveLessonVideo(null);
      if (!studentId) return;
      fetch("/api/video-progress?studentId=" + studentId + "&videoId=" + vid + "&phone=" + encodeURIComponent(getMyPhone())).then(function(r) {
        return r.json();
      }).then(function(d) {
        var row = (d.progress || [])[0];
        if (row && row.totalSeconds > 0) {
          var pct = Math.min(100, Math.round(row.watchedSeconds / row.totalSeconds * 100));
          setProgressOverrides(function(prev) {
            var n = Object.assign({}, prev);
            n[vid] = pct;
            return n;
          });
        }
      }).catch(function() {
      });
    }}
  />}
    </>;
}
function LessonPartsModal({ title, parts, mergedProgress, lockedMap, approvedVideoIds, payUncertain, localWatched, onClose, onPlayPart, onPayPart }) {
  const AR_NUM = ["\u0661", "\u0662", "\u0663", "\u0664", "\u0665", "\u0666", "\u0667", "\u0668", "\u0669", "\u0661\u0660", "\u0661\u0661", "\u0661\u0662", "\u0661\u0663", "\u0661\u0664", "\u0661\u0665"];
  return <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4" onClick={onClose} role="dialog" aria-label={"\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u062F\u0631\u0633 " + title}>
      <div
    className="bg-card w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
    onClick={function(e) {
      e.stopPropagation();
    }}
  >
        <div className="flex items-center justify-between gap-2 p-4 border-b shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-sm truncate">{title}</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">{parts.length} فيديوهات في الدرس — شوفهم بالترتيب واحد واحد</p>
          </div>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0" aria-label="إغلاق">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-3 space-y-2 overflow-y-auto">
          {parts.map(function(p, i) {
    const pct = mergedProgress[p.id] || 0;
    const locked = lockedMap[p.id] === true;
    const groupAnyPaidZ18 = parts.some(function(pp) {
      return approvedVideoIds.has(pp.id);
    });
    const needsPay = !payUncertain && !groupAnyPaidZ18 && (p.price || 0) > 0 && !approvedVideoIds.has(p.id);
    const watched = localWatched.has(p.id);
    const thumb = p.thumbnail || p.thumb || null;
    const label = "\u0627\u0644\u0641\u064A\u062F\u064A\u0648 " + (AR_NUM[i] || String(i + 1));
    return <div
      key={p.id}
      role="button"
      tabIndex={0}
      aria-label={label + (locked ? " \u2014 \u0645\u0642\u0641\u0648\u0644" : needsPay ? " \u2014 \u0645\u062D\u062A\u0627\u062C \u062A\u0633\u062F\u064A\u062F" : " \u2014 \u062A\u0634\u063A\u064A\u0644")}
      onClick={function() {
        if (needsPay) {
          onPayPart(p);
          return;
        }
        if (locked) {
          toast.error("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u062F\u0647 \u0647\u064A\u062A\u0641\u062A\u062D \u0623\u0648\u0644 \u0645\u0627 \u062A\u0634\u0648\u0641 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u0643\u0627\u0645\u0644 (100%) \u2014 \u0643\u0645\u0651\u0644 \u0645\u0634\u0627\u0647\u062F\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u0627\u0644\u0623\u0648\u0644", { duration: 6e3 });
          return;
        }
        onPlayPart(p);
      }}
      onKeyDown={function(e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.currentTarget.click();
        }
      }}
      className={`flex items-center gap-3 rounded-xl border p-2 transition-colors ${needsPay ? "border-amber-500/40 bg-amber-500/5" : locked ? "border-red-500/30 bg-red-500/5 opacity-80" : "hover:bg-muted/60 cursor-pointer"}`}
    >
                {
      /* الرقم — ترتيب الفيديو في الدرس */
    }
                <span className={`w-7 h-7 shrink-0 rounded-full text-xs font-bold flex items-center justify-center ${watched ? "bg-emerald-600 text-white" : locked ? "bg-red-500/15 text-red-600 dark:text-red-400" : "bg-primary text-primary-foreground"}`}>
                  {i + 1}
                </span>
                {
      /* الصورة المصغرة — أول لقطة من الفيديو نفسه */
    }
                <div className="relative w-20 h-12 sm:w-24 sm:h-14 shrink-0 rounded-lg overflow-hidden bg-black">
                  {thumb ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={thumb} alt={label} className="w-full h-full object-cover" draggable={false} loading="lazy" />
    ) : <div className="w-full h-full flex items-center justify-center"><Video className="h-4 w-4 text-white/30" /></div>}
                  {pct > 0 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40">
                      <div className={`h-full ${pct >= 90 ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: pct + "%" }} />
                    </div>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold truncate">{label}</p>
                  {pct > 0 ? <p className={`text-[10.5px] font-bold ${pct >= 90 ? "text-emerald-600" : "text-amber-600"}`}>شفته {pct}%</p> : <p className="text-[10.5px] text-muted-foreground truncate">{locked ? "\u0647\u064A\u062A\u0641\u062A\u062D \u0628\u0639\u062F \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647" : needsPay ? "\u0645\u062D\u062A\u0627\u062C \u062A\u0633\u062F\u064A\u062F" : "\u062C\u0627\u0647\u0632 \u0644\u0644\u0645\u0634\u0627\u0647\u062F\u0629"}</p>}
                </div>
                {
      /* الحالة */
    }
                {needsPay ? <Badge className="bg-amber-500 text-white text-[10px] shrink-0">بفلوس · {p.price} ج.م</Badge> : locked ? <Lock className="h-4 w-4 text-red-500 shrink-0" /> : watched ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> : <PlayCircle className="h-5 w-5 text-primary shrink-0" />}
              </div>;
  })}
        </div>
      </div>
    </div>;
}
function HomeworkTab({ homework, studentId, completedHwIds, onHwSubmitted }) {
  const [expandedHw, setExpandedHw] = useState(null);
  const hwCheatStrikesRef = useRef(0);
  const hwActiveRef = useRef(null);
  const hwAntiCheat = useAntiCheat({
    active: !!expandedHw,
    /* (2026-و76) نوع الشاشة واجب — رسايل التحذير تقول «كمّل واجبك» */
    kind: "hw",
    onGiveUp: function() {
      try {
        toast.error("\u26D4 \u0639\u062F\u0651\u064A\u062A \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0645\u0646 \u0627\u0644\u0645\u063A\u0627\u062F\u0631\u0627\u062A \u2014 \u0627\u0644\u0648\u0627\u062C\u0628 \u0647\u064A\u062A\u0633\u0644\u0645 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627", { duration: 8e3 });
      } catch (e) {
      }
      var tries = 0;
      var attempt = function() {
        try {
          var hwId = hwActiveRef.current;
          if (!hwId) return;
          var btn = document.getElementById("hw-submit-" + hwId);
          if (!btn || btn.getAttribute("data-photo-busy") === "1") {
            if (++tries <= 40) setTimeout(attempt, 2e3);
            return;
          }
          if (btn.disabled) btn.disabled = false;
          btn.click();
        } catch (e) {
        }
      };
      attempt();
    },
    onStrike: function(s) {
      hwCheatStrikesRef.current = s;
    }
  });
  useEffect(function() {
    if (expandedHw) {
      hwActiveRef.current = expandedHw;
      hwCheatStrikesRef.current = 0;
      hwAntiCheat.reset();
    }
  }, [expandedHw]);
  const [hwAnswers, setHwAnswers] = useState({});
  const [hwSubmitting, setHwSubmitting] = useState(null);
  const [hwPhotoBusy, setHwPhotoBusy] = useState({});
  const [hwSubmitted, setHwSubmitted] = useState(false);
  const [submittedHwId, setSubmittedHwId] = useState(null);
  const [blockedHwId, setBlockedHwId] = useState(null);
  const [hwResults, setHwResults] = useState({});
  const [hwAttemptInfo, setHwAttemptInfo] = useState({});
  const [hwAutoFinalBusy, setHwAutoFinalBusy] = useState(false);
  const [hwWrongQuestions, setHwWrongQuestions] = useState({});
  const [hwAllQuestions, setHwAllQuestions] = useState({});
  const [hwWritingAnswers, setHwWritingAnswers] = useState({});
  const [hwDisplayQuestions, setHwDisplayQuestions] = useState({});
  const [hwDisplayMap, setHwDisplayMap] = useState({});
  const hwShuffleMaps = useRef({});
  const [hwTableAnswers, setHwTableAnswers] = useState({});
  const [hwDrafts, setHwDrafts] = useState({});
  const hwDraftKey = function(hwId) {
    return "mg_hw_draft_" + hwId + "_" + studentId;
  };
  const refreshHwDrafts = function() {
    var map = {};
    try {
      homework.forEach(function(hw) {
        if (completedHwIds.has(hw.id)) return;
        var raw = localStorage.getItem(hwDraftKey(hw.id));
        if (raw) {
          var d = JSON.parse(raw);
          if (d && (d.answers && Object.keys(d.answers).length > 0 || d.tableAnswers && Object.keys(d.tableAnswers).length > 0)) map[hw.id] = d;
        }
      });
    } catch (e) {
    }
    setHwDrafts(map);
  };
  useEffect(function() {
    refreshHwDrafts();
  }, [homework, completedHwIds, expandedHw, submittedHwId]);
  const clearHwDraft = function(hwId) {
    try {
      localStorage.removeItem(hwDraftKey(hwId));
    } catch (e) {
    }
  };
  const hwMarkerInit = useRef(false);
  useEffect(function() {
    if (!hwMarkerInit.current) {
      hwMarkerInit.current = true;
      return;
    }
    try {
      if (expandedHw) {
        sessionStorage.setItem("mg_active_solve", JSON.stringify({ kind: "hw", id: expandedHw, savedAt: Date.now() }));
      } else {
        var rawW = sessionStorage.getItem("mg_active_solve");
        if (rawW) {
          var mW = JSON.parse(rawW);
          if (mW && mW.kind === "hw") sessionStorage.removeItem("mg_active_solve");
        }
      }
    } catch (e) {
    }
  }, [expandedHw]);
  const hwAutoRestoreDone = useRef(false);
  useEffect(function() {
    if (hwAutoRestoreDone.current) return;
    if (!homework.length) return;
    hwAutoRestoreDone.current = true;
    try {
      var rawA = sessionStorage.getItem("mg_active_solve");
      if (!rawA) return;
      var mA = JSON.parse(rawA);
      if (!mA || mA.kind !== "hw" || !mA.id) return;
      var hwA = null;
      for (var iA = 0; iA < homework.length; iA++) {
        if (homework[iA].id === mA.id) {
          hwA = homework[iA];
          break;
        }
      }
      if (!hwA || completedHwIds.has(hwA.id)) return;
      var dA = null;
      try {
        var rA = localStorage.getItem(hwDraftKey(hwA.id));
        if (rA) dA = JSON.parse(rA);
      } catch (eA) {
      }
      if (dA && dA.answers && Object.keys(dA.answers).length > 0) {
        ;
        hwShuffleMaps.current[hwA.id] = Array.isArray(dA.shuffleMap) && dA.shuffleMap.length > 0 ? dA.shuffleMap : [];
        setHwAnswers(function(prev) {
          var n = { ...prev };
          n[hwA.id] = dA.answers || {};
          return n;
        });
        if (dA.tableAnswers && Object.keys(dA.tableAnswers).length > 0) {
          setHwTableAnswers(function(prev) {
            var n = { ...prev };
            n[hwA.id] = dA.tableAnswers;
            return n;
          });
        }
        setExpandedHw(hwA.id);
        toast.success("\u0631\u062C\u0651\u0639\u0646\u0627\u0643 \u0644\u0634\u0627\u0634\u0629 \u0627\u0644\u062D\u0644 \u0648\u0625\u062C\u0627\u0628\u0627\u062A\u0643 \u0643\u0644\u0647\u0627 \u0645\u0639\u0627\u0643 \u2014 \u0643\u0645\u0651\u0644 \u0645\u0646 \u0646\u0641\u0633 \u0627\u0644\u0646\u0642\u0637\u0629");
      } else {
        setExpandedHw(hwA.id);
      }
    } catch (e) {
    }
  }, [homework, completedHwIds]);
  useEffect(function() {
    try {
      Object.keys(hwAnswers).forEach(function(hwId) {
        var a = hwAnswers[hwId];
        if (!a || Object.keys(a).length === 0) return;
        if (completedHwIds.has(hwId)) {
          try {
            localStorage.removeItem(hwDraftKey(hwId));
          } catch (e) {
          }
          return;
        }
        localStorage.setItem(hwDraftKey(hwId), JSON.stringify({
          answers: a,
          shuffleMap: hwShuffleMaps.current[hwId] || [],
          /* (2026-و40-w) قيم جداول ورقة العمل جزء من المسودة */
          tableAnswers: hwTableAnswers[hwId] || {},
          savedAt: Date.now()
        }));
      });
    } catch (e) {
    }
  }, [hwAnswers, hwTableAnswers, completedHwIds]);
  const restoreHwDraft = function(hw) {
    var d = hwDrafts[hw.id];
    if (!d) return;
    hwShuffleMaps.current[hw.id] = Array.isArray(d.shuffleMap) && d.shuffleMap.length > 0 ? d.shuffleMap : [];
    setHwAnswers(function(prev) {
      return { ...prev, [hw.id]: d.answers || {} };
    });
    setHwTableAnswers(function(prev) {
      return { ...prev, [hw.id]: d && d.tableAnswers || {} };
    });
    setExpandedHw(hw.id);
    toast.success("\u0631\u062C\u0651\u0639\u0646\u0627 \u0625\u062C\u0627\u0628\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u2014 \u0643\u0645\u0651\u0644 \u0645\u0646 \u0646\u0641\u0633 \u0627\u0644\u0646\u0642\u0637\u0629");
  };
  const hwPollTimers = useRef({});
  const [hwMcqNotes, setHwMcqNotes] = useState({});
  const [hwMcqNotesLoading, setHwMcqNotesLoading] = useState(false);
  useEffect(function() {
    if (!submittedHwId) return;
    var wrongs = hwWrongQuestions[submittedHwId] || [];
    if (wrongs.length === 0) return;
    var prefix = submittedHwId + "|";
    var items = [];
    var keys = [];
    wrongs.forEach(function(w) {
      var k = prefix + (typeof w.origIdx === "number" ? "i" + w.origIdx : "q" + String(w.question || "").slice(0, 80));
      if (hwMcqNotes[k]) return;
      items.push({ question: w.question, options: [], studentAnswerText: w.studentAnswer, correctAnswerText: w.correctAnswer });
      keys.push(k);
    });
    if (items.length === 0 || hwMcqNotesLoading) return;
    setHwMcqNotesLoading(true);
    var ctrl = new AbortController();
    var to = setTimeout(function() {
      ctrl.abort();
    }, 65e3);
    var resultId = hwResults[submittedHwId] && hwResults[submittedHwId].resultId || "";
    fetch("/api/homework/mcq-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resultId, items }),
      signal: ctrl.signal
    }).then(function(r) {
      return r.ok ? r.json() : { notes: [] };
    }).then(function(d) {
      var notes = d && d.notes || [];
      var patch = {};
      keys.forEach(function(k, i) {
        if (notes[i]) patch[k] = notes[i];
      });
      if (Object.keys(patch).length > 0) setHwMcqNotes(function(prev) {
        return Object.assign({}, prev, patch);
      });
    }).catch(function() {
    }).finally(function() {
      clearTimeout(to);
      setHwMcqNotesLoading(false);
    });
  }, [submittedHwId, hwWrongQuestions, hwMcqNotes, hwMcqNotesLoading]);
  const [hwResultsLoaded, setHwResultsLoaded] = useState(false);
  var orderedHw = useMemo(function() {
    return homework.slice().sort(function(a, b) {
      var ta = new Date(a.createdAt || 0).getTime();
      var tb = new Date(b.createdAt || 0).getTime();
      return ta - tb;
    });
  }, [homework]);
  var hwTrackable = function(h) {
    try {
      var qs = JSON.parse(h.questions || "[]");
      return Array.isArray(qs) && qs.length > 0;
    } catch (e) {
      return false;
    }
  };
  var hwLockMap = useMemo(function() {
    var map = {};
    if (!hwResultsLoaded) return map;
    var prevTrackable = null;
    orderedHw.forEach(function(h) {
      var track = hwTrackable(h);
      if (track && prevTrackable) {
        map[h.id] = !completedHwIds.has(prevTrackable);
      } else {
        map[h.id] = false;
      }
      if (track) prevTrackable = h.id;
    });
    return map;
  }, [orderedHw, completedHwIds, hwResultsLoaded]);
  var hwPrevMap = useMemo(function() {
    var map = {};
    var prevTrackable = null;
    orderedHw.forEach(function(h) {
      var track = hwTrackable(h);
      if (track && prevTrackable) map[h.id] = prevTrackable;
      if (track) prevTrackable = h.id;
    });
    return map;
  }, [orderedHw]);
  const startGradingPoll = (resultId, hwId) => {
    if (hwPollTimers.current[hwId]) clearInterval(hwPollTimers.current[hwId]);
    var tries = 0;
    hwPollTimers.current[hwId] = setInterval(async function() {
      if (document.hidden) return;
      tries++;
      if (tries > 45) {
        clearInterval(hwPollTimers.current[hwId]);
        delete hwPollTimers.current[hwId];
        return;
      }
      try {
        var r = await fetch("/api/homework/result/" + resultId + "?phone=" + encodeURIComponent(getMyPhone()));
        var d = await r.json();
        if (d && d.ok && d.result && d.result.gradingDone) {
          clearInterval(hwPollTimers.current[hwId]);
          delete hwPollTimers.current[hwId];
          setHwResults(function(prev) {
            return { ...prev, [hwId]: { score: d.result.score, maxScore: d.result.maxScore, resultId } };
          });
          if (d.result.writingAnswers && d.result.writingAnswers.length > 0) {
            setHwWritingAnswers(function(prev) {
              return { ...prev, [hwId]: d.result.writingAnswers };
            });
          }
          toast.success("\u062E\u0644\u0635 \u062A\u0635\u062D\u064A\u062D \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0645\u0642\u0627\u0644\u064A\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u2705");
        }
      } catch (e) {
      }
    }, 4e3);
  };
  useEffect(function() {
    return function cleanup() {
      Object.keys(hwPollTimers.current).forEach(function(k) {
        clearInterval(hwPollTimers.current[k]);
        delete hwPollTimers.current[k];
      });
    };
  }, []);
  useEffect(function() {
    if (!studentId) return;
    var cancelled = false;
    var retryTimer = null;
    setHwResultsLoaded(false);
    var loadOnce = function(isRetry) {
      fetch("/api/homework-results?studentId=" + studentId + "&phone=" + encodeURIComponent(getMyPhone())).then(function(r) {
        return r.json();
      }).then(function(data) {
        if (cancelled) return;
        if (data && data.error === "retry") {
          if (!isRetry) retryTimer = setTimeout(function() {
            loadOnce(true);
          }, 2500);
          return;
        }
        var map = {};
        var attMap = {};
        (data.results || []).forEach(function(r) {
          map[r.homeworkId] = { score: r.score, maxScore: r.maxScore, resultId: r.id };
          attMap[r.homeworkId] = { attemptNo: Number(r.attemptNo || 1), attemptPenalty: Number(r.attemptPenalty || 0), autoSubmitted: Number(r.autoSubmitted || 0) };
          onHwSubmitted(r.homeworkId);
        });
        setHwResults(map);
        setHwAttemptInfo(attMap);
        setHwResultsLoaded(true);
      }).catch(function() {
        if (cancelled) return;
        if (!isRetry) retryTimer = setTimeout(function() {
          loadOnce(true);
        }, 2500);
      });
    };
    loadOnce(false);
    return function() {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [studentId]);
  const [hwReviewRefreshing, setHwReviewRefreshing] = useState(false);
  const fetchHwReviewOnce = async (hwId) => {
    var res = hwResults[hwId];
    var resultId = res && res.resultId;
    if (!resultId) return true;
    try {
      var r = await fetch("/api/homework/result/" + resultId + "?phone=" + encodeURIComponent(getMyPhone()));
      var d = await r.json();
      if (d && d.ok && d.result) {
        if (d.result.writingAnswers && d.result.writingAnswers.length > 0) {
          setHwWritingAnswers(function(prev) {
            return { ...prev, [hwId]: d.result.writingAnswers };
          });
        }
        if (typeof d.result.score === "number") {
          setHwResults(function(prev) {
            return { ...prev, [hwId]: { score: d.result.score, maxScore: d.result.maxScore, resultId } };
          });
        }
        return !!d.result.gradingDone;
      }
    } catch (e) {
    }
    return true;
  };
  const openHwReview = (hwId) => {
    setBlockedHwId(hwId);
    var cached = hwWritingAnswers[hwId];
    if (cached && cached.length > 0) return;
    (async function() {
      var done = await fetchHwReviewOnce(hwId);
      if (!done) {
        setTimeout(async function() {
          var done2 = await fetchHwReviewOnce(hwId);
          if (!done2) setTimeout(async function() {
            await fetchHwReviewOnce(hwId);
          }, 3e4);
        }, 12e3);
      }
    })();
  };
  const refreshHwReview = async (hwId) => {
    if (hwReviewRefreshing) return;
    setHwReviewRefreshing(true);
    try {
      await fetchHwReviewOnce(hwId);
    } finally {
      setHwReviewRefreshing(false);
    }
  };
  var hwQuestionsById = function(hwId) {
    var cached = hwAllQuestions[hwId];
    if (Array.isArray(cached) && cached.length > 0) return cached;
    var hwX = homework.find(function(h) {
      return h.id === hwId;
    });
    if (!hwX) return [];
    try {
      var pX = JSON.parse(hwX.questions || "[]");
      return Array.isArray(pX) ? pX : [];
    } catch (e) {
      return [];
    }
  };
  var reviewTableVals = function(hwId, q, origIdx, answerText) {
    var t = q && q.table;
    if (!t) return null;
    if (typeof origIdx === "number") {
      var stored = (hwTableAnswers[hwId] || {})[origIdx];
      if (stored && !tableValuesAreEmpty(stored)) return stored;
    }
    return parseTableValuesFromText(String(answerText || ""), t);
  };
  const submitHwAutoFinal = async function(hwId) {
    if (hwAutoFinalBusy) return;
    setHwAutoFinalBusy(true);
    try {
      var res = await fetch("/api/homework/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, homeworkId: hwId, autoFinal: true })
      });
      var data = await res.json();
      if (res.ok || data.alreadySubmitted) {
        toast.success("\u062A\u0645 \u062A\u0633\u0644\u064A\u0645 \u0648\u0627\u062C\u0628\u0643 \u062A\u0644\u0642\u0627\u0626\u064A \u2014 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u0633\u0627\u0628\u0639\u0629");
        setHwAttemptInfo(function(prev) {
          return { ...prev, [hwId]: { attemptNo: Number(data.attemptNo || 7), attemptPenalty: Number(data.attemptPenalty || 0), autoSubmitted: Number(data.autoSubmitted || 1) } };
        });
        if (data.result) {
          setHwResults(function(prev) {
            return { ...prev, [hwId]: { score: data.result.score, maxScore: data.result.maxScore, resultId: data.result.id } };
          });
          if (data.result.wrongQuestions && data.result.wrongQuestions.length > 0) {
            setHwWrongQuestions(function(prev) {
              return { ...prev, [hwId]: data.result.wrongQuestions };
            });
          }
          if (data.result.writingAnswers && data.result.writingAnswers.length > 0) {
            setHwWritingAnswers(function(prev) {
              return { ...prev, [hwId]: data.result.writingAnswers };
            });
          }
          setHwAllQuestions(function(prev) {
            var n = { ...prev };
            if (!n[hwId] || n[hwId].length === 0) n[hwId] = hwQuestionsById(hwId);
            return n;
          });
          if (data.pendingGrading && data.result.id) startGradingPoll(data.result.id, hwId);
        }
        onHwSubmitted(hwId);
        clearHwDraft(hwId);
        setBlockedHwId(function(cur) {
          return cur === hwId ? null : cur;
        });
      } else {
        toast.error(data.error || "\u062E\u0637\u0623");
      }
    } catch (e) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
    setHwAutoFinalBusy(false);
  };
  if (homework.length === 0) return <EmptyState message="لا توجد واجبات حالياً" />;
  if (blockedHwId) {
    var blockedHw = homework.find(function(h) {
      return h.id === blockedHwId;
    });
    var bAllQs = hwQuestionsById(blockedHwId);
    var bScore = hwResults[blockedHwId];
    var bWrong = hwWrongQuestions[blockedHwId] || [];
    var bAtt = hwAttemptInfo[blockedHwId];
    var bAttNo = bAtt && bAtt.attemptNo || 1;
    var bAutoDone = !!(bAtt && bAtt.autoSubmitted) || bAttNo >= 7;
    var bRemaining = homework.filter(function(h) {
      return h.id !== blockedHwId && !completedHwIds.has(h.id);
    });
    var bDone = homework.filter(function(h) {
      return h.id !== blockedHwId && completedHwIds.has(h.id);
    });
    return <div className="space-y-4">
        {
      /* (2026-و114) شاشة المحاولات — بدل رسالة «ممنوع الإعادة» الصارمة:
         السابع/التلقائي = نتيجة نهائية، السادسة = زرار التسليم التلقائي،
         قبل السادسة = زرار حل المحاولة الجاية — وعرض النتيجة زي ما هو تحت */
    }
        <div className="flex flex-col items-center justify-center py-10 px-6 space-y-4">
          <div className={"h-20 w-20 rounded-full flex items-center justify-center " + (bAutoDone ? "bg-emerald-500/10" : "bg-red-500/10")}>
            {bAutoDone ? <CheckCircle2 className="h-12 w-12 text-emerald-500" /> : <X className="h-12 w-12 text-red-500" />}
          </div>
          <div className="text-center space-y-2">
            {bAutoDone ? <>
                <h2 className="text-lg font-bold text-emerald-600">تم التسليم التلقائي ✅</h2>
                <p className="text-sm text-muted-foreground">خلصت المحاولات السبعة — دي نتيجتك النهائية</p>
              </> : <>
                <h2 className="text-lg font-bold text-red-600">تم تقديم هذا الواجب — المحاولة {bAttNo} من 7</h2>
                <p className="text-sm text-muted-foreground">{bAttNo === 6 ? "\u0641\u0627\u0636\u0644 \u0645\u062D\u0627\u0648\u0644\u0629 \u0648\u0627\u062D\u062F\u0629 \u0628\u0633 \u2014 \u062F\u064A \u0647\u062A\u062A\u0633\u0644\u0645 \u062A\u0644\u0642\u0627\u0626\u064A \u0645\u0646 \u063A\u064A\u0631 \u0625\u0639\u0627\u062F\u0629 \u062D\u0644" : "\u062A\u0642\u062F\u0631 \u062A\u0639\u064A\u062F \u0627\u0644\u062D\u0644 \u2014 \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u0629 \u0623\u0639\u0644\u0649 \u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F \u0627\u0644\u062E\u0635\u0645"}</p>
              </>}
            {blockedHw && <p className="text-sm text-muted-foreground">{blockedHw.title}</p>}
          </div>
          {bAutoDone ? <Button onClick={function() {
      onHwSubmitted(blockedHwId);
      setBlockedHwId(null);
    }} variant="outline">العودة إلى قائمة الواجبات</Button> : <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
              {bAttNo === 6 && <Button onClick={function() {
      if (blockedHwId) submitHwAutoFinal(blockedHwId);
    }} disabled={hwAutoFinalBusy} className="bg-emerald-600 hover:bg-emerald-700 text-white h-11">
                  {hwAutoFinalBusy ? <span className="flex items-center gap-1.5"><Loader2 className="h-4 w-4 animate-spin" /> جاري التسليم التلقائي...</span> : "\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u0633\u0627\u0628\u0639\u0629 \u2014 \u0647\u062A\u062A\u0633\u0644\u0645 \u062A\u0644\u0642\u0627\u0626\u064A"}
                </Button>}
              {bAttNo < 6 && <Button onClick={function() {
      var id = blockedHwId;
      setBlockedHwId(null);
      if (id) setTimeout(function() {
        setExpandedHw(id);
      }, 50);
    }} variant="secondary" className="h-11">حل المحاولة الجاية</Button>}
              <Button onClick={function() {
      onHwSubmitted(blockedHwId);
      setBlockedHwId(null);
    }} variant="outline">العودة إلى قائمة الواجبات</Button>
            </div>}
          {!bAutoDone && bAttNo < 6 && <p className="text-[11px] leading-relaxed text-muted-foreground bg-muted/50 border border-border/60 rounded-lg px-3 py-2 max-w-md text-center">
              النتيجة النهائية = أعلى محاولة بعد الخصم — المحاولتين الأولانيين من غير خصم، من التالتة خصم ٢ درجة، من الخامسة خصم ٤ درجات
            </p>}
        </div>
        {
      /* Score + wrong answers */
    }
        {bScore && <div className="mx-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
              <div>
                <p className="font-bold text-sm text-emerald-700 dark:text-emerald-400">تم تقديم الواجب بنجاح</p>
                <p className="text-xs text-muted-foreground">النتيجة: {bScore.score}/{bScore.maxScore}</p>
              </div>
            </div>
            {bWrong.length > 0 && <div className="mt-3 space-y-2">
                <p className="text-sm font-semibold text-red-600">الإجابات الخاطئة ({bWrong.length}):</p>
                {bWrong.map(function(wq, wi) {
      var bQMatch = bAllQs.find(function(qq) {
        return String(qq.question || qq.q || "") === String(wq.question || "");
      });
      return <Card key={wi} className="border-red-200 dark:border-red-900/40">
                      <CardContent className="p-3 space-y-2">
                        <p className="text-sm font-medium whitespace-pre-wrap break-words" dir="ltr" style={{ textAlign: "left" }}>{wi + 1}. <FractionText text={wq.question} /></p>
                        {bQMatch && bQMatch.table && <WorksheetTableReadonly table={bQMatch.table} values={reviewTableVals(blockedHwId, bQMatch, void 0, wq.studentAnswer)} />}
                        {bQMatch && bQMatch.figure && <WorksheetFigure figure={bQMatch.figure} />}
                        <div className="space-y-1">
                          <p className="text-xs text-red-600">إجابتك: <span dir="ltr"><FractionText text={wq.studentAnswer} /></span></p>
                          <p className="text-xs text-emerald-600">الإجابة الصحيحة: <span dir="ltr"><FractionText text={wq.correctAnswer} /></span></p>
                        </div>
                      </CardContent>
                    </Card>;
    })}
              </div>}
            {
      /* (2026-و25) مراجعة الأسئلة المقالية عند إعادة الفتح — كتابة التصحيح
         الخلفي (writingResults) بتوصل للطالب هنا: الدرجة + ملاحظة المصحح
         تحت كل سؤال، ولو لسه pending «بيتصحح دلوقتي…» مع تحديث خفيف */
    }
            {(function() {
      var bWriting = hwWritingAnswers[blockedHwId] || [];
      var bPendingW = bWriting.some(function(wa) {
        return hwVerdictPending(wa);
      });
      var showRefresh = bWriting.length === 0 || bPendingW;
      return <div className="mt-3 space-y-2">
                  {bWriting.length > 0 && <p className="text-sm font-semibold text-foreground">مراجعة الأسئلة المقالية:</p>}
                  {bWriting.map(function(wa, wi) {
        var waPending = hwVerdictPending(wa);
        return <Card key={"w" + wi} className={waPending ? "border-amber-200 dark:border-amber-900/40" : wa.isCorrect ? "border-emerald-200 dark:border-emerald-900/40" : "border-red-200 dark:border-red-900/40"}>
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-start gap-2">
                            <span className={"shrink-0 mt-0.5 text-xs font-bold px-2 py-0.5 rounded-full " + (waPending ? "bg-amber-500/10 text-amber-600" : wa.isCorrect ? "bg-emerald-500/10 text-emerald-600" : (wa.awardedPoints || 0) > 0 && (wa.answer || "").trim() ? "bg-amber-500/10 text-amber-600" : "bg-red-500/10 text-red-600")}>
                              {
          /* (2026-و29) درجة جزئية → «جزئي» بدل غلط — رسالة أصدق للطالب */
        }
                              {waPending ? "Pending" : wa.isCorrect ? "Correct" : (wa.awardedPoints || 0) > 0 && (wa.answer || "").trim() ? "\u062C\u0632\u0626\u064A" : (wa.answer || "").trim() ? "Wrong" : "Empty"}
                            </span>
                            <p className="text-sm font-medium flex-1 whitespace-pre-wrap break-words" dir="auto">{wi + 1}. <FractionText text={wa.question} /></p>
                          </div>
                          {
          /* (2026-و40-w) جدول السؤال معبى + رسمته — عرض فقط */
        }
                          {(function() {
          var bqw = bAllQs.find(function(qq) {
            return String(qq.question || qq.q || "") === String(wa.question || "");
          });
          if (!bqw || !bqw.table && !bqw.figure) return null;
          return <div>
                                {bqw.table && <WorksheetTableReadonly table={bqw.table} values={reviewTableVals(blockedHwId, bqw, typeof wa.origIdx === "number" ? wa.origIdx : void 0, wa.answer || "")} />}
                                {bqw.figure && <WorksheetFigure figure={bqw.figure} />}
                              </div>;
        })()}
                          {
          /* (2026-و30) طلب المستر: «الملاحظات بتاعة الـ AI تبقى هي التانية» —
             الملاحظة بعد السؤال مباشرة قبل إجابتك والإجابة الصحيحة */
        }
                          {!waPending && (wa.aiFeedback || wa.feedback) && <div className={"p-3 rounded-xl border-2 " + (wa.isCorrect ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-400 dark:border-emerald-700" : "bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-800")}>
                              <p className={"text-xs font-bold mb-1 flex items-center gap-1.5 " + (wa.isCorrect ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
                                <span>📝</span> ملاحظة المصحح الذكي:
                              </p>
                              <p className="text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words"><BidiText text={wa.aiFeedback || wa.feedback} /></p>
                            </div>}
                          <div className="space-y-1">
                            <p className="text-xs text-foreground whitespace-pre-wrap break-words" dir="auto">إجابتك: <FractionText text={wa.answer || "(\u0641\u0627\u0631\u063A)"} /></p>
                            {wa.modelAnswer && <p className="text-xs text-emerald-600 whitespace-pre-wrap break-words" dir="auto">الإجابة الصحيحة: <FractionText text={wa.modelAnswer} /></p>}
                            {!waPending && <div className="mt-2 text-[10px] font-semibold text-muted-foreground">الدرجة: {wa.awardedPoints}/{wa.maxPoints || wa.points}</div>}
                            {waPending && <div className="mt-2 p-2 rounded bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/40 flex items-center gap-2">
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600 shrink-0" />
                                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">بيتصحح دلوقتي… النتيجة هتظهر هنا تلقائيًا</p>
                              </div>}
                            {
          /* (2026-و30) الملاحظة اتنقلت لفوق — بقت تاني عنصر في الكارت بعد السؤال */
        }
                          </div>
                        </CardContent>
                      </Card>;
      })}
                  {showRefresh && <button
        onClick={function() {
          refreshHwReview(blockedHwId);
        }}
        disabled={hwReviewRefreshing}
        className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2 disabled:opacity-60"
      >
                      {hwReviewRefreshing ? <Loader2 className="h-3 w-3 animate-spin" /> : <span>🔄</span>} تحديث نتيجة التصحيح
                    </button>}
                </div>;
    })()}
            {
      /* أحسنت ONLY when the student got the FULL final grade (score === maxScore) */
    }
            {(function() {
      var bWriting = hwWritingAnswers[blockedHwId] || [];
      var bWritingBad = bWriting.some(function(wa) {
        return wa.isCorrect === false && wa.answer && String(wa.answer).trim() && !hwVerdictPending(wa);
      });
      var bPending = bWriting.some(function(wa) {
        return hwVerdictPending(wa);
      });
      var bFull = !!bScore && bScore.score === bScore.maxScore;
      return bWrong.length === 0 && !bWritingBad && !bPending && bFull;
    })() && <p className="mt-3 text-sm text-emerald-600 font-medium">أحسنت يا بطل! 🎉 جميع الإجابات صحيحة والدرجة النهائية كاملة</p>}
            {bWrong.length === 0 && (function() {
      var bWriting = hwWritingAnswers[blockedHwId] || [];
      var bWritingBad = bWriting.some(function(wa) {
        return wa.isCorrect === false && wa.answer && String(wa.answer).trim() && !hwVerdictPending(wa);
      });
      var bPending = bWriting.some(function(wa) {
        return hwVerdictPending(wa);
      });
      var bFull = !!bScore && bScore.score === bScore.maxScore;
      return !bWritingBad && !bFull && bPending;
    })() && <p className="mt-3 text-sm text-amber-600 font-medium flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" /> لسه في أسئلة مقالية بتتصحح بالذكاء الاصطناعي — النتيجة النهائية هتتحدث تلقائياً</p>}
          </div>}

        {
      /* OTHER HOMEWORKS — quick navigation */
    }
        <div className="mx-4 mt-2 space-y-3">
          {bRemaining.length > 0 && <Card className="border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-900/10">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <ListTodo className="h-4 w-4 text-emerald-600" />
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">واجبات جديدة لم تبدأها ({bRemaining.length})</p>
                </div>
                <div className="space-y-1.5">
                  {bRemaining.map(function(hw) {
      var qCount = 0;
      try {
        if (hw.questions) qCount = JSON.parse(hw.questions).length;
      } catch {
      }
      return <button
        key={hw.id}
        onClick={function() {
          setBlockedHwId(null);
          setTimeout(function() {
            setExpandedHw(hw.id);
          }, 50);
        }}
        className="w-full flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-white/5 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors text-right"
      >
                        <ClipboardList className="h-4 w-4 text-emerald-500 shrink-0" />
                        <div className="flex-1 min-w-0 text-right">
                          <p className="text-xs font-medium truncate">{hw.title}</p>
                          {qCount > 0 && <p className="text-[10px] text-muted-foreground">{qCount} سؤال</p>}
                        </div>
                        <ChevronLeft className="h-3 w-3 text-muted-foreground shrink-0" />
                      </button>;
    })}
                </div>
              </CardContent>
            </Card>}
          {bRemaining.length === 0 && bDone.length === 0 && <div className="text-center py-6 px-4">
              <ClipboardList className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">لا توجد واجبات أخرى حالياً</p>
              <p className="text-xs text-muted-foreground/70 mt-1">انتظر إضافة المستر لواجبات جديدة</p>
            </div>}
          {bDone.length > 0 && <Card className="border-muted">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <p className="text-sm font-bold text-muted-foreground">واجبات مُسلمة ({bDone.length})</p>
                </div>
                <div className="space-y-1.5">
                  {bDone.map(function(hw) {
      var dScore = hwResults[hw.id];
      return <button
        key={hw.id}
        onClick={function() {
          openHwReview(hw.id);
        }}
        className="w-full flex items-center gap-2 p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors text-right"
      >
                        <ClipboardList className="h-4 w-4 text-emerald-500 shrink-0" />
                        <div className="flex-1 min-w-0 text-right">
                          <p className="text-xs font-medium truncate">{hw.title}</p>
                          {dScore && <p className="text-[10px] text-muted-foreground">النتيجة: {dScore.score}/{dScore.maxScore}</p>}
                        </div>
                      </button>;
    })}
                </div>
              </CardContent>
            </Card>}
        </div>
      </div>;
  }
  if (hwSubmitted && submittedHwId) {
    var sScore = hwResults[submittedHwId];
    var sWrong = hwWrongQuestions[submittedHwId] || [];
    var sDisplayQuestions = hwDisplayQuestions[submittedHwId] || hwAllQuestions[submittedHwId] || [];
    var sWritingAnswers = hwWritingAnswers[submittedHwId] || [];
    var sRemaining = homework.filter(function(h) {
      return h.id !== submittedHwId && !completedHwIds.has(h.id);
    });
    var sDone = homework.filter(function(h) {
      return h.id !== submittedHwId && completedHwIds.has(h.id);
    });
    return <div className="space-y-4">
        <div className="flex flex-col items-center justify-center py-10 px-6 space-y-4">
          <div className="h-20 w-20 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-lg font-bold text-emerald-600">تم تقديم الواجب بنجاح</h2>
          </div>
          <Button onClick={function() {
      setHwSubmitted(false);
      setSubmittedHwId(null);
      setExpandedHw(null);
    }} className="mt-2">العودة إلى قائمة الواجبات</Button>
        </div>
        {
      /* Score */
    }
        {sScore && <div className="mx-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
              <div>
                <p className="font-bold text-sm text-emerald-700 dark:text-emerald-400">النتيجة: {sScore.score}/{sScore.maxScore}</p>
              </div>
            </div>
          </div>}
        {
      /* All Questions Review - in the same order the student saw */
    }
        {sDisplayQuestions.length > 0 && <div className="mx-4 space-y-3">
            <p className="text-sm font-semibold text-foreground">مراجعة الأسئلة:</p>
            {sDisplayQuestions.map(function(q, di) {
      var qType = isWritingQuestion(q) ? "writing" : "mcq";
      var sDisplayMap = hwDisplayMap[submittedHwId] || [];
      var origIdxForDi = sDisplayMap[di] !== void 0 ? sDisplayMap[di] : di;
      var isWrong = sWrong.some(function(w) {
        return (typeof w.origIdx === "number" ? w.origIdx === origIdxForDi : false) || w.origIdx === void 0 && w.question === (q.question || q.q);
      });
      var wrongQ = sWrong.find(function(w) {
        return (typeof w.origIdx === "number" ? w.origIdx === origIdxForDi : false) || w.origIdx === void 0 && w.question === (q.question || q.q);
      });
      var correctIdx = normalizeCorrectKey(q, qType === "mcq" && Array.isArray(q.options) ? q.options : []);
      if (correctIdx < 0) correctIdx = 0;
      var correctAnswer = qType === "mcq" && Array.isArray(q.options) ? String.fromCharCode(65 + correctIdx) + ") " + q.options[correctIdx] : "";
      var writingAns = sWritingAnswers.find(function(wa) {
        return (typeof wa.origIdx === "number" ? wa.origIdx === origIdxForDi : false) || wa.origIdx === void 0 && wa.question === (q.question || q.q);
      });
      var writingIsCorrect = writingAns && writingAns.isCorrect === true;
      var writingIsWrong = writingAns && writingAns.isCorrect === false && writingAns.answer && writingAns.answer.trim();
      return <Card key={di} className={qType === "writing" ? writingIsWrong ? "border-red-200 dark:border-red-900/40" : writingIsCorrect ? "border-emerald-200 dark:border-emerald-900/40" : "border-amber-200 dark:border-amber-900/40" : isWrong ? "border-red-200 dark:border-red-900/40" : "border-emerald-200 dark:border-emerald-900/40"}>
                  <CardContent className="p-3 space-y-2" dir="ltr">
                    <div className="flex items-start gap-2">
                      <span className={"shrink-0 mt-0.5 text-xs font-bold px-2 py-0.5 rounded-full " + (qType === "writing" ? writingIsCorrect ? "bg-emerald-500/10 text-emerald-600" : writingIsWrong ? "bg-red-500/10 text-red-600" : "bg-amber-500/10 text-amber-600" : isWrong ? wrongQ && wrongQ.studentAnswer === "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0625\u062C\u0627\u0628\u0629" ? "bg-gray-500/10 text-gray-600" : "bg-red-500/10 text-red-600" : "bg-emerald-500/10 text-emerald-600")}>
                        {qType === "writing" ? writingIsCorrect ? "Correct" : writingIsWrong ? "Wrong" : !writingAns || !writingAns.answer || !writingAns.answer.trim() ? "Empty" : "Pending" : isWrong ? wrongQ && wrongQ.studentAnswer === "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0625\u062C\u0627\u0628\u0629" ? "Empty" : "Wrong" : "Correct"}
                      </span>
                      <p className="text-sm font-medium flex-1 whitespace-pre-wrap break-words" style={{ textAlign: "left" }}>{di + 1}. <FractionText text={q.question || q.q} /></p>
                    </div>
                    {
        /* (2026-و40-w) جدول السؤال معبى بقيم الطالب + رسمته — عرض فقط */
      }
                    {q.table && (function() {
        var tvals = reviewTableVals(submittedHwId, q, origIdxForDi, writingAns && writingAns.answer || wrongQ && wrongQ.studentAnswer || "");
        return <div className="pl-8"><WorksheetTableReadonly table={q.table} values={tvals} /></div>;
      })()}
                    {q.figure && <div className="pl-8"><WorksheetFigure figure={q.figure} /></div>}
                    {
        /* (2026-و30) طلب المستر: «الملاحظات بتاعة الـ AI تبقى هي التانية» —
           الملاحظة بقت **تاني عنصر في الكارت** بعد السؤال مباشرة (كانت آخر حاجة)،
           وبتتكتب بالمصري العامي من برومبت المصحح نفسه */
      }
                    {qType !== "mcq" && writingAns && (writingAns.aiFeedback || writingAns.feedback) && writingAns.gradingStatus !== "pending" && <div className="pl-8">
                        <div className={"p-3 rounded-xl border-2 " + (writingAns.isCorrect === true ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-400 dark:border-emerald-700" : writingAns.isCorrect === false ? "bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-800" : "bg-muted/40 border-border")}>
                          <p className={"text-xs font-bold mb-1 flex items-center gap-1.5 " + (writingAns.isCorrect === true ? "text-emerald-700 dark:text-emerald-400" : writingAns.isCorrect === false ? "text-red-700 dark:text-red-400" : "text-foreground")}>
                            <span>📝</span> ملاحظة المصحح الذكي:
                          </p>
                          <p className="text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words" style={{ textAlign: "right" }}><BidiText text={writingAns.aiFeedback || writingAns.feedback} /></p>
                        </div>
                      </div>}
                    {qType === "mcq" ? <div className="space-y-1 pl-8" dir="ltr">
                        {wrongQ && wrongQ.studentAnswer === "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0625\u062C\u0627\u0628\u0629" && <>
                            <p className="text-xs text-gray-500">Your answer: (not answered)</p>
                            {correctAnswer && <p className="text-xs text-emerald-600">Correct answer: <span dir="ltr">{correctAnswer}</span></p>}
                          </>}
                        {wrongQ && wrongQ.studentAnswer !== "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0625\u062C\u0627\u0628\u0629" && <>
                            <p className="text-xs text-red-600">Your answer: <span dir="ltr">{wrongQ.studentAnswer}</span></p>
                            <p className="text-xs text-emerald-600">Correct answer: <span dir="ltr">{wrongQ.correctAnswer}</span></p>
                          </>}
                        {!wrongQ && correctAnswer && <p className="text-xs text-emerald-600">Your answer is correct: <span dir="ltr">{correctAnswer}</span></p>}
                      </div> : <div className="space-y-1 pl-8" dir="ltr">
                        {writingAns && <div className="space-y-1 p-2 rounded-md bg-muted/30 border border-border/30">
                            <p className="text-xs text-foreground whitespace-pre-wrap break-words" dir="ltr">Your answer: <FractionText text={writingAns.answer || "(empty)"} /></p>
                            {
        /* Image preview */
      }
                            {(function() {
        var m = (writingAns.answer || "").match(/\[📷\s*صورة\s*مرفقة:\s*([^\]]+?)\]/);
        if (m && m[1]) {
          var path = m[1].trim().replace(/^["']|["']$/g, "");
          return <div className="mt-1">
                                    <p className="text-[10px] font-semibold text-muted-foreground mb-0.5">📷 الصورة المرفقة:</p>
                                    {
            /* eslint-disable-next-line @next/next/no-img-element */
          }
                                    <img
            src={path}
            alt="Your answer image"
            className="max-w-[200px] max-h-[150px] rounded-md border border-border/50 object-contain"
            onError={function(e) {
              var t = e.currentTarget;
              if (t.parentElement) t.parentElement.style.display = "none";
            }}
          />
                                  </div>;
        }
        return null;
      })()}
                            {
        /* PENDING: background AI grading in progress */
      }
                            {writingAns.gradingStatus === "pending" && <div className="mt-2 p-2 rounded bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/40 flex items-center gap-2">
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600 shrink-0" />
                                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">بيتصحح دلوقتي… النتيجة هتظهر هنا تلقائيًا</p>
                              </div>}
                            {
        /* AI extracted answer from image */
      }
                            {writingAns.aiExtractedAnswer && <div className="mt-2 p-2 rounded bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900/40">
                                <p className="text-[10px] font-bold text-blue-700 dark:text-blue-400 mb-1">🤖 AI قرأ إجابتك من الصورة:</p>
                                <p className="text-xs text-foreground whitespace-pre-wrap break-words" dir="ltr"><FractionText text={writingAns.aiExtractedAnswer} /></p>
                              </div>}
                            {writingAns.modelAnswer && <p className="text-xs text-emerald-600 whitespace-pre-wrap break-words" dir="ltr">Correct answer: <FractionText text={writingAns.modelAnswer} /></p>}
                            {writingAns.awardedPoints !== void 0 && <p className="text-[10px] font-semibold text-muted-foreground">Score: {writingAns.awardedPoints}/{writingAns.maxPoints || writingAns.points}</p>}
                            {
        /* (2026-و30) الملاحظة اتنقلت لفوق — بقت تاني عنصر في الكارت بعد السؤال */
      }
                          </div>}
                        {!writingAns && <>
                            <p className="text-xs text-gray-500">Your answer: (empty - not answered)</p>
                            {q.modelAnswer && <p className="text-xs text-emerald-600 whitespace-pre-wrap break-words" dir="ltr">Correct answer: <FractionText text={q.modelAnswer} /></p>}
                          </>}
                      </div>}
                    {
        /* (2026-و33) ملاحظة المصحح الذكي تحت سؤال الاختياري (الشوز) الغلط —
           شرح بالمصري ليه الإجابة الصح هي الصح وإيه الغلط اللي حصل (طلب المستر) */
      }
                    {qType === "mcq" && wrongQ && (function() {
        var nk = submittedHwId + "|" + (typeof wrongQ.origIdx === "number" ? "i" + wrongQ.origIdx : "q" + String(wrongQ.question || "").slice(0, 80));
        var nt = hwMcqNotes[nk] || "";
        if (nt) return <div className="pl-8 mt-1">
                          <div className="p-2.5 rounded-xl border-2 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-700">
                            <p className="text-xs font-bold mb-1 text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"><span>🤖</span> ملاحظة المصحح الذكي — ليه الإجابة دي:</p>
                            <p className="text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words"><BidiText text={nt} /></p>
                          </div>
                        </div>;
        if (hwMcqNotesLoading) return <div className="pl-8 mt-1">
                          <div className="p-2.5 rounded-xl border bg-muted/40 border-border flex items-center gap-2">
                            <Loader2 className="h-3 w-3 animate-spin text-muted-foreground shrink-0" />
                            <p className="text-xs text-muted-foreground">المصحح الذكي بيجهزلك شرح ليه الإجابة دي هي الصح…</p>
                          </div>
                        </div>;
        return null;
      })()}
                  </CardContent>
                </Card>;
    })}
          </div>}
        {
      /* أحسنت ONLY when the student got the FULL final grade (score === maxScore) */
    }
        {(function() {
      var sWritingBad = sWritingAnswers.some(function(wa) {
        return wa.isCorrect === false && wa.answer && String(wa.answer).trim() && !hwVerdictPending(wa);
      });
      var sPending = sWritingAnswers.some(function(wa) {
        return hwVerdictPending(wa);
      });
      var sFull = !!sScore && sScore.score === sScore.maxScore;
      return sDisplayQuestions.length === 0 && sWrong.length === 0 && !sWritingBad && !sPending && sFull;
    })() && <p className="mx-4 text-sm text-emerald-600 font-medium">أحسنت يا بطل! 🎉 جميع الإجابات صحيحة والدرجة النهائية كاملة</p>}
        {sDisplayQuestions.length === 0 && sWrong.length === 0 && sWritingAnswers.some(function(wa) {
      return hwVerdictPending(wa);
    }) && <p className="mx-4 text-sm text-amber-600 font-medium flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" /> لسه في أسئلة مقالية بتتصحح بالذكاء الاصطناعي — النتيجة النهائية هتتحدث تلقائياً</p>}

        {
      /* OTHER HOMEWORKS — quick navigation after submission */
    }
        <div className="mx-4 mt-4 space-y-3">
          {sRemaining.length > 0 && <Card className="border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-900/10">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <ListTodo className="h-4 w-4 text-emerald-600" />
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">واجبات جديدة لم تبدأها ({sRemaining.length})</p>
                </div>
                <div className="space-y-1.5">
                  {sRemaining.map(function(hw) {
      var qCount = 0;
      try {
        if (hw.questions) qCount = JSON.parse(hw.questions).length;
      } catch {
      }
      return <button
        key={hw.id}
        onClick={function() {
          setHwSubmitted(false);
          setSubmittedHwId(null);
          setTimeout(function() {
            setExpandedHw(hw.id);
          }, 50);
        }}
        className="w-full flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-white/5 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors text-right"
      >
                        <ClipboardList className="h-4 w-4 text-emerald-500 shrink-0" />
                        <div className="flex-1 min-w-0 text-right">
                          <p className="text-xs font-medium truncate">{hw.title}</p>
                          {qCount > 0 && <p className="text-[10px] text-muted-foreground">{qCount} سؤال</p>}
                        </div>
                        <ChevronLeft className="h-3 w-3 text-muted-foreground shrink-0" />
                      </button>;
    })}
                </div>
              </CardContent>
            </Card>}
          {sRemaining.length === 0 && sDone.length === 0 && <div className="text-center py-6 px-4">
              <ClipboardList className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">لا توجد واجبات أخرى حالياً</p>
              <p className="text-xs text-muted-foreground/70 mt-1">انتظر إضافة المستر لواجبات جديدة</p>
            </div>}
        </div>
      </div>;
  }
  var hwHasAttemptsLeft = function(hwId) {
    var ai = hwAttemptInfo[hwId];
    if (!ai) return !completedHwIds.has(hwId);
    return !ai.autoSubmitted && ai.attemptNo < 7;
  };
  var newHomework = homework.filter(function(hw) {
    return hwHasAttemptsLeft(hw.id);
  });
  var doneHomework = homework.filter(function(hw) {
    return !hwHasAttemptsLeft(hw.id);
  });
  return <div className="space-y-4">
      {
    /* NEW HOMEWORK SECTION — prominently highlighted */
  }
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ListTodo className="h-5 w-5 text-emerald-600" />
          <h2 className="font-bold text-sm text-emerald-700 dark:text-emerald-400">
            {newHomework.length > 0 ? "\u0648\u0627\u062C\u0628\u0627\u062A \u062C\u062F\u064A\u062F\u0629 (" + newHomework.length + ")" : "\u0644\u0627 \u062A\u0648\u062C\u062F \u0648\u0627\u062C\u0628\u0627\u062A \u062C\u062F\u064A\u062F\u0629"}
          </h2>
        </div>
        {newHomework.length === 0 && <Card className="border-dashed border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-900/5">
            <CardContent className="p-6 text-center">
              <ClipboardList className="h-10 w-10 text-emerald-500/40 mx-auto mb-2" />
              <p className="text-sm font-medium text-muted-foreground">خلصت كل الواجبات المتاحة!</p>
              <p className="text-xs text-muted-foreground/70 mt-1">انتظر إضافة المستر لواجبات جديدة، أو راجع واجباتك المسلمة تحت.</p>
            </CardContent>
          </Card>}
        {newHomework.map((hw) => {
    var allQuestions = hw.questions ? JSON.parse(hw.questions) : [];
    var hasQuestions = Array.isArray(allQuestions) && allQuestions.length > 0;
    var mcqQuestions = [];
    var writingQuestions = [];
    if (hasQuestions) {
      allQuestions.forEach(function(q) {
        var isWriting = isWritingQuestion(q);
        if (isWriting) {
          writingQuestions.push(q);
        } else {
          mcqQuestions.push(q);
        }
      });
    }
    var hasMCQ = mcqQuestions.length > 0;
    var hasWriting = writingQuestions.length > 0;
    var isExpanded = expandedHw === hw.id;
    var isSubmitted = completedHwIds.has(hw.id);
    var hwAtt = hwAttemptInfo[hw.id];
    var isHwReattempt = !!hwAtt && !hwAtt.autoSubmitted && hwAtt.attemptNo < 7;
    var hwNextAttempt = (hwAtt ? hwAtt.attemptNo : 0) + 1;
    var isHwSeqLocked = hwLockMap[hw.id] === true;
    var prevHwId = hwPrevMap[hw.id];
    var prevHwTitle = prevHwId ? (homework.find(function(x) {
      return x.id === prevHwId;
    }) || {}).title || "" : "";
    var myAnswers = hwAnswers[hw.id] || {};
    var existingResult = hwResults[hw.id];
    var mcqShuffle = [];
    var writingShuffle = [];
    var cachedMap = hwShuffleMaps.current[hw.id];
    if (cachedMap && cachedMap.length === allQuestions.length) {
      var mcqOrigIdx = [];
      var writingOrigIdx = [];
      allQuestions.forEach(function(q, i) {
        var isW = isWritingQuestion(q);
        if (isW) writingOrigIdx.push(i);
        else mcqOrigIdx.push(i);
      });
      var cachedMcq = [];
      var cachedWriting = [];
      cachedMap.forEach(function(origIdx, displayIdx) {
        if (displayIdx < mcqOrigIdx.length) {
          cachedMcq.push(mcqOrigIdx.indexOf(origIdx));
        } else {
          cachedWriting.push(writingOrigIdx.indexOf(origIdx));
        }
      });
      mcqShuffle = cachedMcq.filter(function(i) {
        return i >= 0;
      });
      writingShuffle = cachedWriting.filter(function(i) {
        return i >= 0;
      });
      if (mcqShuffle.length === 0) mcqShuffle = mcqQuestions.map(function(_, i) {
        return i;
      });
      if (writingShuffle.length === 0) writingShuffle = writingQuestions.map(function(_, i) {
        return i;
      });
    } else {
      mcqShuffle = mcqQuestions.map(function(_, i) {
        return i;
      });
      for (var si = mcqShuffle.length - 1; si > 0; si--) {
        var sj = Math.floor(Math.random() * (si + 1));
        var st = mcqShuffle[si];
        mcqShuffle[si] = mcqShuffle[sj];
        mcqShuffle[sj] = st;
      }
      writingShuffle = writingQuestions.map(function(_, i) {
        return i;
      });
      for (var wi = writingShuffle.length - 1; wi > 0; wi--) {
        var wj = Math.floor(Math.random() * (wi + 1));
        var wt = writingShuffle[wi];
        writingShuffle[wi] = writingShuffle[wj];
        writingShuffle[wj] = wt;
      }
      var mcqOriginalIndices = [];
      var writingOriginalIndices = [];
      allQuestions.forEach(function(q, i) {
        var isW = isWritingQuestion(q);
        if (isW) writingOriginalIndices.push(i);
        else mcqOriginalIndices.push(i);
      });
      var combinedMap = [];
      mcqShuffle.forEach(function(shuffleIdx) {
        combinedMap.push(mcqOriginalIndices[shuffleIdx]);
      });
      writingShuffle.forEach(function(shuffleIdx) {
        combinedMap.push(writingOriginalIndices[shuffleIdx]);
      });
      hwShuffleMaps.current[hw.id] = combinedMap;
    }
    var displayMcq = mcqShuffle.length > 0 ? mcqShuffle.map(function(oi) {
      return mcqQuestions[oi];
    }) : mcqQuestions;
    var displayWriting = writingShuffle.length > 0 ? writingShuffle.map(function(oi) {
      return writingQuestions[oi];
    }) : writingQuestions;
    var displayQuestions = [...displayMcq, ...displayWriting];
    var shuffleMap = hwShuffleMaps.current[hw.id] || allQuestions.map(function(_, i) {
      return i;
    });
    var isWorksheet = isWorksheetQuestionSet(allQuestions);
    if (isWorksheet) {
      shuffleMap = allQuestions.map(function(_, i) {
        return i;
      });
      hwShuffleMaps.current[hw.id] = shuffleMap;
    }
    var hwTableMap = isWorksheet && hwTableAnswers[hw.id] || {};
    var hwAnsweredSet = new Set(Object.keys(myAnswers));
    if (isWorksheet) {
      allQuestions.forEach(function(q, i) {
        if (q && q.table && hwTableMap[i] && !tableValuesAreEmpty(hwTableMap[i])) hwAnsweredSet.add(String(i));
      });
    }
    return <Card key={hw.id} className={isHwSeqLocked ? "border-red-500/30 opacity-90" : isSubmitted ? "border-emerald-500/30" : hasQuestions ? "cursor-pointer" : ""}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3" onClick={hasQuestions ? function() {
      if (isHwSeqLocked) {
        toast.error("\u0627\u0644\u0648\u0627\u062C\u0628 \u062F\u0647 \u0647\u064A\u062A\u0641\u062A\u062D \u0623\u0648\u0644 \u0645\u0627 \u062A\u0633\u0644\u0651\u0645 \u0627\u0644\u0648\u0627\u062C\u0628 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u2014 \u0633\u0644\u0651\u0645 \u0627\u0644\u0648\u0627\u062C\u0628 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u0627\u0644\u0623\u0648\u0644", { duration: 6e3 });
        return;
      }
      if (isSubmitted) {
        openHwReview(hw.id);
        return;
      }
      ;
      (async function() {
        var checkData = null;
        for (var hwAttempt = 0; hwAttempt < 2; hwAttempt++) {
          try {
            var hwChkRes = await fetch("/api/homework-results?studentId=" + encodeURIComponent(studentId) + "&homeworkId=" + encodeURIComponent(hw.id) + "&phone=" + encodeURIComponent(getMyPhone()));
            var hwChkData = await hwChkRes.json();
            if (hwChkData && Array.isArray(hwChkData.results)) {
              checkData = hwChkData;
              break;
            }
          } catch (e) {
          }
          if (hwAttempt === 0) {
            try {
              await new Promise(function(r) {
                setTimeout(r, 1200);
              });
            } catch (e) {
            }
          }
        }
        if (checkData && checkData.results && checkData.results.length > 0) {
          var hwChkRow = checkData.results[0];
          setHwResults(function(prev) {
            return { ...prev, [hw.id]: { score: Number(hwChkRow.score) || 0, maxScore: Number(hwChkRow.maxScore) || 100, resultId: hwChkRow.id } };
          });
          onHwSubmitted(hw.id);
          openHwReview(hw.id);
          return;
        }
        setExpandedHw(isExpanded ? null : hw.id);
      })();
    } : void 0}>
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={"h-9 w-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 " + (isHwSeqLocked ? "bg-red-500/10" : isSubmitted ? "bg-emerald-500/10" : hasQuestions ? "bg-emerald-500/10" : "bg-blue-500/10")}>
                    {isHwSeqLocked ? <Lock className="h-4 w-4 text-red-500" /> : <ClipboardList className={"h-4 w-4 " + (isSubmitted ? "text-emerald-500" : hasQuestions ? "text-emerald-500" : "text-blue-500")} />}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-semibold text-sm">{hw.title}</h3>
                    {isHwSeqLocked && <p className="text-[11px] text-red-500 font-bold leading-relaxed">
                        🔒 الواجب ده هيتفتح أول ما تسلّم الواجب اللي قبله{prevHwTitle ? ' \u2014 "' + prevHwTitle + '"' : ""}
                      </p>}
                    {hw.content && <p className="text-xs text-muted-foreground line-clamp-2">{hw.content}</p>}
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[10px] text-muted-foreground">{new Date(hw.createdAt).toLocaleDateString("ar-EG")}</p>
                      {hasMCQ && <Badge variant="outline" className="text-[10px] border-blue-500/40 text-blue-600">{mcqQuestions.length} اختيارات</Badge>}
                      {hasWriting && <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-600">{writingQuestions.length} مقالي</Badge>}
                      {!hasMCQ && !hasWriting && hasQuestions && <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-600">{allQuestions.length} سؤال</Badge>}
                      {isHwSeqLocked && <Badge className="text-[10px] bg-red-500 text-white gap-0.5"><Lock className="h-2.5 w-2.5" /> مقفول</Badge>}
                      {isSubmitted && existingResult && <Badge className="text-[10px] bg-emerald-500 text-white">النتيجة: {existingResult.score}/{existingResult.maxScore}</Badge>}
                      {isSubmitted && !existingResult && <Badge className="text-[10px] bg-emerald-500 text-white">تم التسليم</Badge>}
                      {
      /* (2026-و114) بادج المحاولة — التسليم التلقائي بياخد بادجه الخاص */
    }
                      {isSubmitted && (function() {
      var ai = hwAttemptInfo[hw.id];
      if (!ai) return null;
      if (ai.autoSubmitted) return <Badge className="text-[10px] bg-emerald-600 text-white gap-0.5">تم التسليم التلقائي ✅</Badge>;
      return <Badge variant="outline" className="text-[10px] border-sky-500/40 text-sky-600">المحاولة {ai.attemptNo} من 7</Badge>;
    })()}
                    </div>
                  </div>
                </div>
                {hw.filePath && !hasQuestions && <FileAttachment filePath={hw.filePath} fileType={hw.fileType} />}
                {hasQuestions && !isHwSeqLocked && <ChevronLeft className={"h-4 w-4 text-muted-foreground transition-transform shrink-0 mt-1 " + (isExpanded ? "rotate-90" : "")} />}
              </div>

              {
      /* (2026-و37) استكمال واجب من مسودة محفوظة بعد reload */
    }
              {!isExpanded && hasQuestions && !isSubmitted && !isHwSeqLocked && hwDrafts[hw.id] && <div className="mt-2">
                  <Button size="sm" variant="outline" className="h-8 border-primary/40 text-primary" title={hwDrafts[hw.id].savedAt ? "\u0622\u062E\u0631 \u062D\u0641\u0638 \u062A\u0644\u0642\u0627\u0626\u064A: " + new Date(hwDrafts[hw.id].savedAt).toLocaleString("ar-EG") : ""} onClick={function() {
      restoreHwDraft(hw);
    }}>
                    كمّل من حيث وقفت
                  </Button>
                </div>}

              {
      /* ACTIVE HOMEWORK - not yet submitted (أو لسه عنده محاولات — و114) */
    }
              {isExpanded && hasQuestions && !isHwSeqLocked && (!isSubmitted || isHwReattempt) && <div className="mt-4 pt-4 border-t space-y-4">
                  {
      /* ===== (2026-و40-w) ورقة العمل: صفحات المصدر مجمعة — بادج دائري
         + جدول يكتب فيه الطالب + رسمة السؤال — زي الورقة بالظبط ===== */
    }
                  {isWorksheet ? <div className="space-y-4" dir="rtl">
                      <p className="text-[11px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">📝 ورقة عمل — اكتب جوه الجداول وخانات الإجابة تحت كل سؤال</p>
                      {groupWorksheetPages(allQuestions).map(function(g, gi) {
      return <div key={g.key || gi} className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20 p-3 space-y-3">
                            <WorksheetPageChip srcName={g.srcName} page={g.page} />
                            {g.items.map(function(item, ii) {
        var q = item.q;
        var displayIdx = item.idx;
        var qIsWriting = isWritingQuestion(q);
        var pts = typeof q.points === "number" && q.points > 0 ? q.points : qIsWriting ? 5 : 1;
        var tVals = hwTableMap[displayIdx] || (q.table ? emptyTableValues(q.table) : void 0);
        return <div key={"ws-" + displayIdx} className="rounded-lg bg-white/80 dark:bg-white/5 border border-amber-200/60 dark:border-amber-900/40 p-3 space-y-2" dir="ltr">
                                  <div className="flex items-start gap-2.5" dir="ltr">
                                    <WorksheetQuestionBadge n={displayIdx + 1} />
                                    <p className="font-medium text-sm flex-1 whitespace-pre-wrap break-words" style={{ textAlign: "left" }}>
                                      <FractionText text={q.question || q.q} />
                                      <span className="text-muted-foreground text-xs"> ({pts} {pts === 1 ? "\u062F\u0631\u062C\u0629" : "\u062F\u0631\u062C\u0627\u062A"})</span>
                                      {qIsWriting && <Badge variant="outline" className="text-[9px] ml-2 border-amber-500/40 text-amber-600">مقالي</Badge>}
                                    </p>
                                  </div>
                                  {q.table && tVals && <WorksheetTableEditable
          table={q.table}
          values={tVals}
          onChange={function(r, c, v) {
            setHwTableAnswers(function(prev) {
              var perHw = { ...prev[hw.id] || {} };
              var vals = perHw[displayIdx] ? perHw[displayIdx].map(function(row) {
                return row.slice();
              }) : emptyTableValues(q.table);
              if (!vals[r]) vals[r] = [];
              vals[r][c] = v;
              perHw[displayIdx] = vals;
              return { ...prev, [hw.id]: perHw };
            });
          }}
        />}
                                  {q.figure && <WorksheetFigure figure={q.figure} />}
                                  {qIsWriting ? <div dir="ltr">
                                      <MathKeyboard
          value={typeof hwAnswers[hw.id]?.[displayIdx] === "string" ? hwAnswers[hw.id]?.[displayIdx] : ""}
          onChange={function(val) {
            setHwAnswers(function(prev) {
              var a = { ...prev };
              a[hw.id] = { ...a[hw.id] || {}, [displayIdx]: val };
              return a;
            });
          }}
          onUploadStateChange={function(busy) {
            setHwPhotoBusy(function(prev) {
              return { ...prev, [hw.id]: busy };
            });
          }}
          placeholder="Type your answer here or upload a photo of your solution..."
          rows={4}
        />
                                    </div> : <div className="space-y-1.5">
                                      {
          /* (و46) قايمة الاختيارات الموحدة — رسومات الاختيارات بتظهر صغيرة */
        }
                                      {mcqChoiceList(q).map(function(ch, oi) {
          var isSelected = myAnswers[displayIdx] === oi;
          return <button
            key={oi}
            onClick={function() {
              setHwAnswers(function(prev) {
                var a = { ...prev };
                a[hw.id] = { ...a[hw.id] || {}, [displayIdx]: oi };
                return a;
              });
            }}
            className={"w-full p-3 rounded-lg border text-sm transition-colors " + (isSelected ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:bg-muted/50")}
            style={{ textAlign: "left" }}
          >
                                            <span className="mr-2 font-bold">{String.fromCharCode(65 + oi)}.</span>{ch.text ? <FractionText text={ch.text} /> : null}
                                            {ch.figUrl && /* (و46) صورة الاختيار — شكل صغير واضح عشان الطالب يختار */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={ch.figUrl} alt={"\u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 " + String.fromCharCode(65 + oi)} className="mt-1 block max-h-24 w-auto max-w-full rounded border border-border bg-white object-contain" />}
                                          </button>;
        })}
                                    </div>}
                                </div>;
      })}
                          </div>;
    })}
                    </div> : null}
                  {
      /* MCQ Section */
    }
                  {!isWorksheet && hasMCQ && <div className="space-y-4">
                      {hasWriting && <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">الأسئلة الاختيارية:</p>}
                      {displayMcq.map(function(q, di) {
      var pts = typeof q.points === "number" && q.points > 0 ? q.points : 1;
      return <div key={"mcq-" + di} className="space-y-2 rounded-lg p-2" dir="ltr">
                            <p className="font-medium text-sm whitespace-pre-wrap break-words" style={{ textAlign: "left" }}>{di + 1}. <FractionText text={q.question || q.q} /> <span className="text-muted-foreground text-xs">({pts} {pts === 1 ? "pt" : "pts"})</span></p>
                            <div className="space-y-1.5">
                              {
        /* (و46) قايمة الاختيارات الموحدة — رسومات الاختيارات بتظهر صغيرة */
      }
                              {mcqChoiceList(q).map(function(ch, oi) {
        var isSelected = myAnswers[di] === oi;
        return <button
          key={oi}
          onClick={function() {
            setHwAnswers(function(prev) {
              var a = { ...prev };
              a[hw.id] = { ...a[hw.id] || {}, [di]: oi };
              return a;
            });
          }}
          className={"w-full p-3 rounded-lg border text-sm transition-colors " + (isSelected ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:bg-muted/50")}
          style={{ textAlign: "left" }}
        >
                                    <span className="mr-2 font-bold">{String.fromCharCode(65 + oi)}.</span>{ch.text ? <FractionText text={ch.text} /> : null}
                                    {ch.figUrl && /* (و46) صورة الاختيار — شكل صغير واضح عشان الطالب يختار */
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={ch.figUrl} alt={"\u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 " + String.fromCharCode(65 + oi)} className="mt-1 block max-h-24 w-auto max-w-full rounded border border-border bg-white object-contain" />}
                                  </button>;
      })}
                            </div>
                          </div>;
    })}
                    </div>}

                  {
      /* Writing Section */
    }
                  {
      /* (2026-و40-w) وضع ورقة العمل بيعرض المقالي جوه صفحاته — القسم القديم مقفول عليه */
    }
                  {!isWorksheet && hasWriting && <div className="space-y-4">
                      {
      /* (2026-و44) رسالة قصيرة فوق الحل — طلب المستر حرفيًا */
    }
                      <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300 rounded-lg border border-sky-300/60 bg-sky-50/70 dark:bg-sky-950/30 dark:border-sky-800/60 px-3 py-2">
                        ✏️ السؤال اللي فيه رسمة: اعمل الرسمة في كشكولك وصوّرها وارفع الصورة 📷. والجدول اكتبه هنا بالكيبورد عادي — الاتنين بيحتسبوا في التصحيح.
                      </p>
                      {hasMCQ && <div className="border-t pt-3"><p className="text-xs font-semibold text-amber-600 dark:text-amber-400">الأسئلة المقالية:</p></div>}
                      {displayWriting.map(function(q, wi2) {
      var displayIdx = displayMcq.length + wi2;
      var pts = typeof q.points === "number" && q.points > 0 ? q.points : 5;
      return <div key={"writing-" + wi2} className="space-y-2 rounded-lg p-2 border border-amber-500/20 bg-amber-50 dark:bg-amber-900/10" dir="ltr">
                            <p className="font-medium text-sm whitespace-pre-wrap break-words" style={{ textAlign: "left" }}>
                              {hasMCQ ? displayMcq.length + wi2 + 1 : wi2 + 1}. <FractionText text={q.question || q.q} />
                              <span className="text-muted-foreground text-xs ml-2">({pts} pts)</span>
                              <Badge variant="outline" className="text-[9px] ml-2 border-amber-500/40 text-amber-600">Writing</Badge>
                            </p>
                            {q.figure && <div dir="rtl" className="pt-1"><WorksheetFigure figure={q.figure} /></div>}
                            <div dir="ltr">
                              <MathKeyboard
        value={typeof hwAnswers[hw.id]?.[displayIdx] === "string" ? hwAnswers[hw.id]?.[displayIdx] : ""}
        onChange={function(val) {
          setHwAnswers(function(prev) {
            var a = { ...prev };
            a[hw.id] = { ...a[hw.id] || {}, [displayIdx]: val };
            return a;
          });
        }}
        onUploadStateChange={function(busy) {
          setHwPhotoBusy(function(prev) {
            return { ...prev, [hw.id]: busy };
          });
        }}
        placeholder="Type your answer here or upload a photo of your solution..."
        rows={4}
      />
                            </div>
                          </div>;
    })}
                    </div>}

                  {
      /* (2026-و76) id=hw-submit-<hwId> — onGiveUp بتدور عليه بالـgetElementById
        عشان التسليم التلقائي عند المغادرة الرابعة يشتغل زي الامتحانات بالظبط
        + data-photo-busy عشان التسليم التلقائي ما يحصلش والصورة لسه بتترفع */
    }

                  {
      /* (2026-و114) تنبيه الخصم قبل التسليم — من المحاولة التالتة */
    }
                  {hwNextAttempt >= 3 && <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 leading-relaxed">
                      في المحاولة رقم {hwNextAttempt} هيتخصم {hwNextAttempt <= 4 ? 2 : 4} درجة من نتيجتك — والنتيجة النهائية بتكون أعلى محاولة
                    </p>}
                  <Button id={"hw-submit-" + hw.id} data-photo-busy={hwPhotoBusy[hw.id] ? "1" : "0"} size="sm" className="w-full sm:w-auto h-11 sm:h-8 mt-1" disabled={Object.keys(myAnswers).length === 0 && Object.keys(hwAnswers[hw.id] || {}).length === 0 || hwSubmitting === hw.id || hwPhotoBusy[hw.id] === true} onClick={async function() {
      setHwSubmitting(hw.id);
      try {
        var mappedAnswers = {};
        Object.keys(myAnswers).forEach(function(di) {
          var displayIdx = parseInt(di);
          var origIdx = shuffleMap[displayIdx] !== void 0 ? shuffleMap[displayIdx] : displayIdx;
          mappedAnswers[origIdx] = myAnswers[di];
        });
        if (hwAnswers[hw.id]) {
          Object.keys(hwAnswers[hw.id]).forEach(function(di) {
            var displayIdx = parseInt(di);
            var origIdx = shuffleMap[displayIdx] !== void 0 ? shuffleMap[displayIdx] : displayIdx;
            mappedAnswers[origIdx] = hwAnswers[hw.id][di];
          });
        }
        var hwTablePayload = {};
        var hwTableMapAll = hwTableAnswers[hw.id] || {};
        allQuestions.forEach(function(q, i) {
          var t = q && q.table;
          if (!t) return;
          var vals = hwTableMapAll[i];
          if (!vals || tableValuesAreEmpty(vals)) return;
          hwTablePayload[String(i)] = vals;
          if (typeof mappedAnswers[i] === "number") return;
          mappedAnswers[i] = buildAnswerWithTable(String(mappedAnswers[i] || ""), t, vals);
        });
        var res = await fetch("/api/homework/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          /* (2026-و66) cheatStrikes — سجل مخالفات منع الغش */
          body: JSON.stringify({ studentId, homeworkId: hw.id, answers: mappedAnswers, tableAnswers: hwTablePayload, cheatStrikes: hwCheatStrikesRef.current || 0 })
        });
        var data = await res.json();
        if (res.ok || data.alreadySubmitted) {
          var hwAttNo = Number(data.attemptNo || 0);
          if (hwAttNo > 0) {
            setHwAttemptInfo(function(prev) {
              return { ...prev, [hw.id]: { attemptNo: hwAttNo, attemptPenalty: Number(data.attemptPenalty || 0), autoSubmitted: Number(data.autoSubmitted || 0) } };
            });
          }
          if (data.autoSubmitted) toast.success("\u062A\u0645 \u062A\u0633\u0644\u064A\u0645 \u0648\u0627\u062C\u0628\u0643 \u062A\u0644\u0642\u0627\u0626\u064A \u2014 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u0633\u0627\u0628\u0639\u0629");
          else if (data.attemptsExhausted) toast("\u062E\u0644\u0635\u062A \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0627\u0644\u0633\u0628\u0639\u0629 \u2014 \u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u062A\u0644\u0642\u0627\u0626\u064A");
          if (data.pendingGrading && data.result && data.result.id) {
            toast.success("\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0641\u064A \u062B\u0627\u0646\u064A\u0629 \u2705 \u0627\u0644\u0645\u0635\u062D\u062D \u0627\u0644\u0630\u0643\u064A \u0628\u064A\u0635\u062D\u062D \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0645\u0642\u0627\u0644\u064A\u0629 \u062F\u0644\u0648\u0642\u062A\u064A \u0648\u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0647\u062A\u0638\u0647\u0631 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B");
            startGradingPoll(data.result.id, hw.id);
          } else {
            toast.success("\u062A\u0645 \u062A\u0642\u062F\u064A\u0645 \u0627\u0644\u0648\u0627\u062C\u0628 \u0628\u0646\u062C\u0627\u062D");
          }
          if (data.result) {
            setHwResults(function(prev) {
              return { ...prev, [hw.id]: { score: data.result.score, maxScore: data.result.maxScore, resultId: data.result.id } };
            });
            if (data.result.wrongQuestions && data.result.wrongQuestions.length > 0) {
              setHwWrongQuestions(function(prev) {
                return { ...prev, [hw.id]: data.result.wrongQuestions };
              });
            }
            setHwAllQuestions(function(prev) {
              return { ...prev, [hw.id]: allQuestions };
            });
            setHwDisplayQuestions(function(prev) {
              return { ...prev, [hw.id]: isWorksheet ? allQuestions : displayQuestions };
            });
            setHwDisplayMap(function(prev) {
              return { ...prev, [hw.id]: shuffleMap };
            });
            if (data.result.writingAnswers && data.result.writingAnswers.length > 0) {
              setHwWritingAnswers(function(prev) {
                return { ...prev, [hw.id]: data.result.writingAnswers };
              });
            }
          }
          onHwSubmitted(hw.id);
          clearHwDraft(hw.id);
          setSubmittedHwId(hw.id);
          setHwSubmitted(true);
          setExpandedHw(null);
        } else {
          toast.error(data.error || "\u062E\u0637\u0623");
        }
      } catch {
        toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
      }
      setHwSubmitting(null);
    }}>{hwPhotoBusy[hw.id] ? <span className="flex items-center gap-1.5"><Loader2 className="h-4 w-4 animate-spin" /> مستني صورة ورقة الحل تترفع كاملة...</span> : hwSubmitting === hw.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "\u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A (" + (isWorksheet ? hwAnsweredSet.size : Object.keys(myAnswers).length) + "/" + allQuestions.length + ")"}</Button>
                </div>}
            </CardContent>
          </Card>;
  })}
      </div>

      {
    /* DONE HOMEWORK SECTION — submitted homeworks collapsed */
  }
      {doneHomework.length > 0 && <div className="space-y-3 pt-2 border-t border-border/50 mt-4">
          <div className="flex items-center gap-2 pt-3">
            <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-bold text-sm text-muted-foreground">
              واجبات مُسلمة ({doneHomework.length})
            </h2>
          </div>
          {doneHomework.map(function(hw) {
    var dScore = hwResults[hw.id];
    var qCount = 0;
    try {
      if (hw.questions) qCount = JSON.parse(hw.questions).length;
    } catch {
    }
    return <button
      key={hw.id}
      onClick={function() {
        openHwReview(hw.id);
      }}
      className="w-full text-right"
    >
                <Card className="border-muted bg-muted/20 hover:bg-muted/40 transition-colors">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    </div>
                    <div className="flex-1 min-w-0 text-right">
                      <p className="text-xs font-medium truncate">{hw.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {dScore && <Badge className="text-[9px] bg-emerald-500 text-white">النتيجة: {dScore.score}/{dScore.maxScore}</Badge>}
                        {
      /* (2026-و114) بادج المحاولة في واجبات مُسلمة — التلقائي بياخد بادجه */
    }
                        {(function() {
      var ai = hwAttemptInfo[hw.id];
      if (!ai) return null;
      if (ai.autoSubmitted) return <Badge className="text-[9px] bg-emerald-600 text-white">تم التسليم التلقائي ✅</Badge>;
      return <Badge variant="outline" className="text-[9px] border-sky-500/40 text-sky-600">المحاولة {ai.attemptNo} من 7</Badge>;
    })()}
                        {qCount > 0 && <span className="text-[10px] text-muted-foreground">{qCount} سؤال</span>}
                      </div>
                    </div>
                    <ChevronLeft className="h-4 w-4 text-muted-foreground shrink-0" />
                  </CardContent>
                </Card>
              </button>;
  })}
        </div>}

      {
    /* (2026-و66) مودال تحذير منع الغش للواجبات
       (2026-و76) kindLabel=الواجب — رسايل التحذير بتقول «كمّل واجبك» مش «امتحانك» */
  }
      <AntiCheatModal open={hwAntiCheat.warningOpen} strikes={hwAntiCheat.strikes} kindLabel="الواجب" onDismiss={hwAntiCheat.dismissWarning} />
    </div>;
}
function isExamScheduledAhead(e) {
  try {
    var s = e && e.scheduledAt;
    if (!s) return false;
    var t = new Date(s).getTime();
    return isFinite(t) && t > Date.now();
  } catch (err) {
    return false;
  }
}
function formatExamClock(ms) {
  var total = Math.max(0, Math.floor(ms / 1e3));
  var m = Math.floor(total / 60);
  var s = total % 60;
  return (m < 10 ? "0" + m : String(m)) + ":" + (s < 10 ? "0" + s : String(s));
}
function normalizeExamWritingItems(raw) {
  if (!raw) return [];
  var src = null;
  try {
    src = raw.writingAnswers || raw.writingResults || null;
    if (!src && typeof raw.writingGrades === "string" && raw.writingGrades.trim()) {
      try {
        src = JSON.parse(raw.writingGrades);
      } catch (e2) {
        src = null;
      }
    } else if (!src && Array.isArray(raw.writingGrades)) {
      src = raw.writingGrades;
    }
  } catch (e) {
    return [];
  }
  if (!Array.isArray(src)) return [];
  return src.filter(function(it) {
    return !(it && typeof it === "object" && it.needsManualKey === true);
  }).map(function(it) {
    if (!it || typeof it !== "object") return { question: "", answer: "", pending: true };
    var pending = it.gradingStatus === "pending" || it.needsGrading === true || it.isCorrect !== true && it.isCorrect !== false && it.isGraded !== true;
    return {
      question: it.question || it.q || "",
      answer: it.answer || it.studentAnswer || "",
      modelAnswer: it.modelAnswer || "",
      isCorrect: typeof it.isCorrect === "boolean" ? it.isCorrect : null,
      awardedPoints: typeof it.awardedPoints === "number" ? it.awardedPoints : void 0,
      maxPoints: typeof it.maxPoints === "number" ? it.maxPoints : it.points,
      feedback: it.aiFeedback || it.feedback || "",
      pending
    };
  });
}
function ExamsTab({ exams, results, completedExamIds, onExamSubmitted, studentId, resultsLoaded, onGoHome }) {
  const [takingExam, setTakingExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [writingAnswers, setWritingAnswers] = useState({});
  const [examTableAnswers, setExamTableAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [examPhotoBusy, setExamPhotoBusy] = useState(false);
  const examPhotoBusyRef = useRef(false);
  useEffect(function() {
    examPhotoBusyRef.current = examPhotoBusy;
  }, [examPhotoBusy]);
  const [examQuestions, setExamQuestions] = useState([]);
  const [examShuffleMap, setExamShuffleMap] = useState([]);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [submittedExamId, setSubmittedExamId] = useState(null);
  const [checkingServer, setCheckingServer] = useState(false);
  const [blockedExamId, setBlockedExamId] = useState(null);
  const [examTimeLimitMs, setExamTimeLimitMs] = useState(null);
  const [examTimeLeftMs, setExamTimeLeftMs] = useState(null);
  const [examTimeUp, setExamTimeUp] = useState(false);
  const [examTimeUpAuto, setExamTimeUpAuto] = useState(false);
  const examDeadlineRef = useRef(null);
  const examAutoSubmitDoneRef = useRef(false);
  const examSubmitInFlightRef = useRef(false);
  const [examSubmitResult, setExamSubmitResult] = useState(null);
  const [examWritingReview, setExamWritingReview] = useState(null);
  const [examWritingDone, setExamWritingDone] = useState(false);
  const [examReviewScore, setExamReviewScore] = useState(null);
  const [examReviewRefreshing, setExamReviewRefreshing] = useState(false);
  const examReviewBusyRef = useRef(false);
  const examAutoRefreshDoneRef = useRef(false);
  const [examMcqNotes, setExamMcqNotes] = useState({});
  const [examMcqNotesLoading, setExamMcqNotesLoading] = useState(false);
  const doSubmitExamRef = useRef(null);
  const antiCheatStrikesRef = useRef(0);
  const antiCheat = useAntiCheat({
    active: !!takingExam && !examSubmitted,
    onGiveUp: function() {
      try {
        toast.error("\u26D4 \u0639\u062F\u0651\u064A\u062A \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0645\u0646 \u0627\u0644\u0645\u063A\u0627\u062F\u0631\u0627\u062A \u2014 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0647\u064A\u062A\u0633\u0644\u0645 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627", { duration: 8e3 });
      } catch (e) {
      }
      try {
        doSubmitExamRef.current?.({ auto: true, cheat: true });
      } catch (e) {
      }
    },
    onStrike: function(s) {
      antiCheatStrikesRef.current = s;
    }
  });
  const [examDrafts, setExamDrafts] = useState({});
  const examDraftKey = function(examId) {
    return "mg_exam_draft_" + examId + "_" + studentId;
  };
  const refreshExamDrafts = function() {
    var map = {};
    try {
      exams.forEach(function(ex) {
        if (completedExamIds.has(ex.id)) return;
        var raw = localStorage.getItem(examDraftKey(ex.id));
        if (raw) {
          var d = JSON.parse(raw);
          var hasAny = d && (d.answers && Object.keys(d.answers).length > 0 || d.writingAnswers && Object.keys(d.writingAnswers).length > 0);
          if (d && Array.isArray(d.questions) && d.questions.length > 0 && Array.isArray(d.shuffleMap) && hasAny) map[ex.id] = d;
        }
      });
    } catch (e) {
    }
    setExamDrafts(map);
  };
  useEffect(function() {
    refreshExamDrafts();
  }, [exams, completedExamIds, takingExam, examSubmitted, submittedExamId]);
  const clearExamDraft = function(examId) {
    try {
      localStorage.removeItem(examDraftKey(examId));
    } catch (e) {
    }
  };
  useEffect(function() {
    if (!takingExam || examSubmitted) return;
    try {
      localStorage.setItem(examDraftKey(takingExam), JSON.stringify({
        answers,
        writingAnswers,
        /* (2026-و40-w) قيم جداول ورقة العمل جزء من مسودة الامتحان */
        tableAnswers: examTableAnswers,
        shuffleMap: examShuffleMap,
        questions: examQuestions,
        savedAt: Date.now()
      }));
    } catch (e) {
    }
  }, [takingExam, answers, writingAnswers, examTableAnswers, examShuffleMap, examQuestions, examSubmitted]);
  const examMarkerInit = useRef(false);
  useEffect(function() {
    if (!examMarkerInit.current) {
      examMarkerInit.current = true;
      return;
    }
    try {
      if (takingExam) {
        sessionStorage.setItem("mg_active_solve", JSON.stringify({ kind: "exam", id: takingExam, savedAt: Date.now() }));
      } else {
        var rawE = sessionStorage.getItem("mg_active_solve");
        if (rawE) {
          var mE = JSON.parse(rawE);
          if (mE && mE.kind === "exam") sessionStorage.removeItem("mg_active_solve");
        }
      }
    } catch (e) {
    }
  }, [takingExam]);
  const examAutoRestoreDone = useRef(false);
  useEffect(function() {
    if (examAutoRestoreDone.current) return;
    if (!exams.length) return;
    examAutoRestoreDone.current = true;
    try {
      var rawX = sessionStorage.getItem("mg_active_solve");
      if (!rawX) return;
      var mX = JSON.parse(rawX);
      if (!mX || mX.kind !== "exam" || !mX.id) return;
      var exX = null;
      for (var iX = 0; iX < exams.length; iX++) {
        if (exams[iX].id === mX.id) {
          exX = exams[iX];
          break;
        }
      }
      if (!exX || completedExamIds.has(exX.id)) return;
      if (takingExam || examSubmitted) return;
      var drX = null;
      try {
        var rX = localStorage.getItem(examDraftKey(exX.id));
        if (rX) drX = JSON.parse(rX);
      } catch (eX) {
      }
      handleStartExam(exX, [], drX || void 0);
    } catch (e) {
    }
  }, [exams, completedExamIds]);
  useEffect(function() {
    var cardRes2 = examSubmitResult && examSubmitResult.showResult === true ? examSubmitResult : null;
    if (!cardRes2 || !Array.isArray(cardRes2.mcqResults)) return;
    var wrongs = cardRes2.mcqResults.filter(function(m) {
      return m && m.isCorrect === false;
    });
    if (wrongs.length === 0) return;
    var prefix = (cardRes2.resultId || "ex") + "|";
    var items = [];
    var keys = [];
    wrongs.forEach(function(m) {
      var k = prefix + (typeof m.origIdx === "number" ? "i" + m.origIdx : "q" + String(m.question || "").slice(0, 80));
      if (examMcqNotes[k]) return;
      items.push({ question: m.question, options: [], studentAnswerText: m.studentAnswer || "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0625\u062C\u0627\u0628\u0629", correctAnswerText: m.correctAnswer || "" });
      keys.push(k);
    });
    if (items.length === 0 || examMcqNotesLoading) return;
    setExamMcqNotesLoading(true);
    var ctrl2 = new AbortController();
    var to2 = setTimeout(function() {
      ctrl2.abort();
    }, 65e3);
    fetch("/api/exams/mcq-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resultId: cardRes2.resultId || "", items }),
      signal: ctrl2.signal
    }).then(function(r) {
      return r.ok ? r.json() : { notes: [] };
    }).then(function(d) {
      var notes = d && d.notes || [];
      var patch = {};
      keys.forEach(function(k, i) {
        if (notes[i]) patch[k] = notes[i];
      });
      if (Object.keys(patch).length > 0) setExamMcqNotes(function(prev) {
        return Object.assign({}, prev, patch);
      });
    }).catch(function() {
    }).finally(function() {
      clearTimeout(to2);
      setExamMcqNotesLoading(false);
    });
  }, [examSubmitResult, examMcqNotes, examMcqNotesLoading]);
  var orderedExams = useMemo(function() {
    return exams.slice().filter(function(e) {
      return !isExamScheduledAhead(e);
    }).sort(function(a, b) {
      var ta = new Date(a.createdAt || 0).getTime();
      var tb = new Date(b.createdAt || 0).getTime();
      return ta - tb;
    });
  }, [exams]);
  var examLockMap = useMemo(function() {
    var map = {};
    if (resultsLoaded === false) return map;
    var prevTrackable = null;
    orderedExams.forEach(function(e) {
      var track = false;
      try {
        var qs = JSON.parse(e.questions || "[]");
        track = Array.isArray(qs) && qs.length > 0;
      } catch (err) {
        track = false;
      }
      if (track && prevTrackable) {
        var prevDone = completedExamIds.has(prevTrackable) || (results || []).some(function(r) {
          return r.examId === prevTrackable;
        });
        map[e.id] = !prevDone;
      } else {
        map[e.id] = false;
      }
      if (track) prevTrackable = e.id;
    });
    return map;
  }, [orderedExams, completedExamIds, results, resultsLoaded]);
  var examPrevMap = useMemo(function() {
    var map = {};
    var prevTrackable = null;
    orderedExams.forEach(function(e) {
      var track = false;
      try {
        var qs = JSON.parse(e.questions || "[]");
        track = Array.isArray(qs) && qs.length > 0;
      } catch (err) {
        track = false;
      }
      if (track && prevTrackable) map[e.id] = prevTrackable;
      if (track) prevTrackable = e.id;
    });
    return map;
  }, [orderedExams]);
  async function submitExamNow(opts) {
    var auto = !!(opts && opts.auto);
    var fromCheat = !!(opts && opts.cheat);
    var examIdLocal = takingExam;
    if (auto) {
      var waitedMs = 0;
      while (examPhotoBusyRef.current && waitedMs < 18e4 && !examSubmitInFlightRef.current) {
        await new Promise(function(r) {
          setTimeout(r, 1500);
        });
        waitedMs += 1500;
      }
    }
    if (!examIdLocal || submitting || examPhotoBusy) return;
    if (examSubmitInFlightRef.current) return;
    examSubmitInFlightRef.current = true;
    setSubmitting(true);
    try {
      var mappedAnswers = {};
      Object.keys(answers).forEach(function(di) {
        var displayIdx = parseInt(di);
        var origIdx = examShuffleMap.length > 0 ? examShuffleMap[displayIdx] : displayIdx;
        if (origIdx === void 0) origIdx = displayIdx;
        mappedAnswers[origIdx] = answers[di];
      });
      Object.keys(writingAnswers).forEach(function(di) {
        var displayIdx = parseInt(di);
        var origIdx = examShuffleMap.length > 0 ? examShuffleMap[displayIdx] : displayIdx;
        if (origIdx === void 0) origIdx = displayIdx;
        mappedAnswers[origIdx] = writingAnswers[di];
      });
      var examTablePayload = {};
      Object.keys(examTableAnswers).forEach(function(di) {
        var displayIdx = parseInt(di);
        var q = examQuestions[displayIdx];
        var vals = examTableAnswers[displayIdx];
        if (!q || !q.table || !vals || tableValuesAreEmpty(vals)) return;
        var origIdx = examShuffleMap.length > 0 ? examShuffleMap[displayIdx] : displayIdx;
        if (origIdx === void 0) origIdx = displayIdx;
        examTablePayload[String(origIdx)] = vals;
        if (typeof mappedAnswers[origIdx] === "number") return;
        mappedAnswers[origIdx] = buildAnswerWithTable(String(mappedAnswers[origIdx] || ""), q.table, vals);
      });
      var submitController = new AbortController();
      var submitTimeout = setTimeout(function() {
        submitController.abort();
      }, 12e4);
      const res = await fetch("/api/exams/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, examId: examIdLocal, answers: mappedAnswers, tableAnswers: examTablePayload, cheatStrikes: antiCheatStrikesRef.current || 0, autoSubmitted: fromCheat ? 1 : 0, penaltyPoints: Math.max(0, (antiCheatStrikesRef.current || 0) - 2) * 5 }),
        signal: submitController.signal
      });
      clearTimeout(submitTimeout);
      const data = await res.json();
      if (res.ok && (data.submitted || data.alreadySubmitted)) {
        if (data.showResult === true) setExamSubmitResult(data);
        else setExamSubmitResult(null);
        if (auto) {
          if (fromCheat) toast.warning("\u26D4 \u0639\u062F\u0651\u064A\u062A \u062D\u062F \u0627\u0644\u0645\u063A\u0627\u062F\u0631\u0627\u062A \u2014 \u062A\u0645 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627");
          else toast.warning("\u0627\u0646\u062A\u0647\u0649 \u0648\u0642\u062A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u2014 \u062A\u0645 \u062A\u0633\u0644\u064A\u0645 \u0625\u062C\u0627\u0628\u0627\u062A\u0643");
          setExamTimeUpAuto(true);
        } else {
          toast.success("\u062A\u0645 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0628\u0646\u062C\u0627\u062D \u2014 \u0627\u0646\u062A\u0638\u0631 \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0631 \u2705");
        }
        try {
          localStorage.removeItem("mg_exam_start_" + examIdLocal + "_" + studentId);
        } catch (e) {
        }
        clearExamDraft(examIdLocal);
        setSubmittedExamId(examIdLocal);
        setExamSubmitted(true);
        onExamSubmitted(examIdLocal);
      } else if (data.blocked || data.alreadySubmitted) {
        clearExamDraft(examIdLocal);
        onExamSubmitted(examIdLocal);
        setBlockedExamId(examIdLocal);
      } else {
        toast.error(data.error || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062A\u0642\u062F\u064A\u0645");
      }
    } catch (e) {
      try {
        var verifyRes = await fetch("/api/exam-results?studentId=" + encodeURIComponent(studentId) + "&examId=" + encodeURIComponent(examIdLocal) + "&phone=" + encodeURIComponent(getMyPhone()));
        var verifyData = await verifyRes.json();
        var vResults = Array.isArray(verifyData) ? verifyData : verifyData.results || [];
        var landed = vResults.some(function(r) {
          return r && r.examId === examIdLocal;
        });
        if (landed) {
          if (auto) {
            toast.warning("\u0627\u0646\u062A\u0647\u0649 \u0648\u0642\u062A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u2014 \u062A\u0645 \u062A\u0633\u0644\u064A\u0645 \u0625\u062C\u0627\u0628\u0627\u062A\u0643");
            setExamTimeUpAuto(true);
          } else {
            toast.success("\u062A\u0645 \u062A\u0642\u062F\u064A\u0645 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u2014 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0648\u0635\u0644 \u2705");
          }
          clearExamDraft(examIdLocal);
          setSubmittedExamId(examIdLocal);
          setExamSubmitted(true);
          onExamSubmitted(examIdLocal);
        } else {
          toast.error("\u062D\u0635\u0644 \u0627\u0646\u0642\u0637\u0627\u0639 \u0648\u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0645\u0627\u0648\u0635\u0644\u0634 \u2014 \u062C\u0631\u0628 \u062A\u0633\u0644\u0651\u0645 \u062A\u0627\u0646\u064A\u060C \u0625\u062C\u0627\u0628\u0627\u062A\u0643 \u0645\u062D\u0641\u0648\u0638\u0629 \u0639\u0646\u062F\u0643");
        }
      } catch (vErr) {
        toast.error("\u062D\u0635\u0644 \u0627\u0646\u0642\u0637\u0627\u0639 \u0641\u064A \u0627\u0644\u0634\u0628\u0643\u0629 \u2014 \u0627\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0646\u062A \u0648\u062C\u0631\u0651\u0628 \u062A\u0633\u0644\u0651\u0645 \u062A\u0627\u0646\u064A");
      }
    }
    examSubmitInFlightRef.current = false;
    setSubmitting(false);
  }
  async function handleStartExam(exam, parsedQuestions, draft) {
    setCheckingServer(true);
    var examCheckData = null;
    for (var exChkAttempt = 0; exChkAttempt < 2; exChkAttempt++) {
      try {
        var checkRes = await fetch("/api/exam-results?studentId=" + studentId + "&examId=" + exam.id + "&phone=" + encodeURIComponent(getMyPhone()));
        var checkData = await checkRes.json();
        if (checkData && Array.isArray(checkData.results)) {
          examCheckData = checkData;
          if (checkData.results.length > 0) break;
        }
      } catch {
      }
      if (exChkAttempt === 0) {
        try {
          await new Promise(function(r) {
            setTimeout(r, 1200);
          });
        } catch (e) {
        }
      }
    }
    if (examCheckData && examCheckData.results && examCheckData.results.length > 0) {
      onExamSubmitted(exam.id);
      setCheckingServer(false);
      setBlockedExamId(exam.id);
      return;
    }
    setCheckingServer(false);
    try {
      if (draft && Array.isArray(draft.questions) && draft.questions.length > 0) {
        setExamQuestions(draft.questions);
        setExamShuffleMap(Array.isArray(draft.shuffleMap) ? draft.shuffleMap : []);
        setAnswers(draft.answers && typeof draft.answers === "object" ? draft.answers : {});
        setWritingAnswers(draft.writingAnswers && typeof draft.writingAnswers === "object" ? draft.writingAnswers : {});
        setExamTableAnswers(draft.tableAnswers && typeof draft.tableAnswers === "object" ? draft.tableAnswers : {});
      } else {
        var indices = parsedQuestions.map(function(_, i) {
          return i;
        });
        var isWorksheetExamStart = isWorksheetQuestionSet(parsedQuestions);
        if (!isWorksheetExamStart) {
          for (var si = indices.length - 1; si > 0; si--) {
            var sj = Math.floor(Math.random() * (si + 1));
            var st = indices[si];
            indices[si] = indices[sj];
            indices[sj] = st;
          }
        }
        var shuffled = indices.map(function(i) {
          return parsedQuestions[i];
        });
        setExamQuestions(shuffled);
        setExamShuffleMap(indices);
        setAnswers({});
        setWritingAnswers({});
        setExamTableAnswers({});
      }
      examAutoSubmitDoneRef.current = false;
      examSubmitInFlightRef.current = false;
      antiCheatStrikesRef.current = 0;
      antiCheat.reset();
      setExamSubmitResult(null);
      setExamWritingReview(null);
      setExamWritingDone(false);
      setExamReviewScore(null);
      examAutoRefreshDoneRef.current = false;
      setExamTimeUpAuto(false);
      var tlMin = Number(exam.timeLimitMin || 0);
      if (isFinite(tlMin) && tlMin > 0) {
        var startKey = "mg_exam_start_" + exam.id + "_" + studentId;
        var startVal = null;
        try {
          startVal = localStorage.getItem(startKey);
        } catch (e) {
        }
        var startNum = startVal ? parseInt(startVal, 10) : NaN;
        if (!isFinite(startNum) || startNum <= 0) {
          startNum = Date.now();
          try {
            localStorage.setItem(startKey, String(startNum));
          } catch (e) {
          }
        }
        examDeadlineRef.current = startNum + tlMin * 60 * 1e3;
        setExamTimeLimitMs(tlMin * 60 * 1e3);
        var remainMs = examDeadlineRef.current - Date.now();
        setExamTimeLeftMs(Math.max(0, remainMs));
        setExamTimeUp(remainMs <= 0);
      } else {
        examDeadlineRef.current = null;
        setExamTimeLimitMs(null);
        setExamTimeLeftMs(null);
        setExamTimeUp(false);
      }
      setTakingExam(exam.id);
    } catch {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629");
    }
  }
  useEffect(function() {
    doSubmitExamRef.current = submitExamNow;
  });
  useEffect(function() {
    if (!takingExam || examSubmitted || !examTimeLimitMs || !examDeadlineRef.current) return;
    var tick = function() {
      var remain = (examDeadlineRef.current || 0) - Date.now();
      if (remain <= 0) {
        setExamTimeLeftMs(0);
        setExamTimeUp(true);
      } else {
        setExamTimeLeftMs(remain);
      }
    };
    tick();
    var iv = setInterval(tick, 1e3);
    return function() {
      clearInterval(iv);
    };
  }, [takingExam, examTimeLimitMs, examSubmitted]);
  useEffect(function() {
    if (!examTimeUp || !takingExam || examSubmitted) return;
    if (examAutoSubmitDoneRef.current) return;
    if (submitting || examPhotoBusy) return;
    examAutoSubmitDoneRef.current = true;
    (async function() {
      try {
        await doSubmitExamRef.current?.({ auto: true });
      } catch (e) {
      }
    })();
  }, [examTimeUp, takingExam, examSubmitted, submitting, examPhotoBusy]);
  async function refreshExamResult() {
    if (!submittedExamId || examReviewBusyRef.current) return;
    examReviewBusyRef.current = true;
    setExamReviewRefreshing(true);
    try {
      var r = await fetch("/api/exam-results?studentId=" + encodeURIComponent(studentId) + "&examId=" + encodeURIComponent(submittedExamId) + "&phone=" + encodeURIComponent(getMyPhone()));
      var d = await r.json();
      var raw = null;
      if (d && Array.isArray(d.results) && d.results.length > 0) raw = d.results[0];
      else if (d && d.result) raw = d.result;
      else if (d && (d.writingAnswers || d.writingResults || d.writingGrades || d.allQuestions || typeof d.score === "number")) raw = d;
      var items = normalizeExamWritingItems(raw);
      if (items.length > 0) setExamWritingReview(items);
      var anyPending = items.some(function(w) {
        return w.pending;
      });
      if (items.length > 0 && !anyPending) setExamWritingDone(true);
      else if (raw && (raw.gradingDone === true || raw.writingPending === false)) setExamWritingDone(true);
      if (raw && typeof raw.score === "number") {
        setExamReviewScore({ score: raw.score, maxScore: typeof raw.maxScore === "number" ? raw.maxScore : examSubmitResult && examSubmitResult.maxScore || 0 });
      }
    } catch (e) {
    }
    examReviewBusyRef.current = false;
    setExamReviewRefreshing(false);
  }
  useEffect(function() {
    if (!examSubmitted || !examSubmitResult || examSubmitResult.writingPending !== true) return;
    if (examWritingDone || examAutoRefreshDoneRef.current) return;
    examAutoRefreshDoneRef.current = true;
    var t = setTimeout(function() {
      refreshExamResult();
    }, 12e3);
    return function() {
      clearTimeout(t);
    };
  }, [examSubmitted, examSubmitResult, examWritingDone]);
  function resetAfterExamView() {
    if (submittedExamId) onExamSubmitted(submittedExamId);
    setExamSubmitted(false);
    setSubmittedExamId(null);
    setTakingExam(null);
    setAnswers({});
    setWritingAnswers({});
    setExamQuestions([]);
    setExamShuffleMap([]);
    setExamTimeLimitMs(null);
    setExamTimeLeftMs(null);
    setExamTimeUp(false);
    setExamTimeUpAuto(false);
    examDeadlineRef.current = null;
    examAutoSubmitDoneRef.current = false;
    setExamSubmitResult(null);
    setExamWritingReview(null);
    setExamWritingDone(false);
    setExamReviewScore(null);
    examAutoRefreshDoneRef.current = false;
    if (onGoHome) onGoHome();
  }
  if (orderedExams.length === 0) return <EmptyState message="لا توجد امتحانات حالياً" />;
  if (blockedExamId) {
    const blockedExam = exams.find((e) => e.id === blockedExamId);
    return <div className="flex flex-col items-center justify-center py-16 px-6 space-y-6">
        <div className="h-24 w-24 rounded-full bg-red-500/10 flex items-center justify-center">
          <X className="h-14 w-14 text-red-500" />
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-xl font-bold text-red-600">تم تقديم هذا الامتحان بالفعل ولا يمكنك إعادته</h2>
          {blockedExam && <p className="text-sm text-muted-foreground">{blockedExam.title}</p>}
          <p className="text-sm text-muted-foreground">انتظر النتيجة من مستر أحمد شعبان</p>
        </div>
        <Button
      onClick={() => {
        onExamSubmitted(blockedExamId);
        setBlockedExamId(null);
      }}
      variant="outline"
      className="mt-4"
    >
          العودة إلى قائمة الامتحانات
        </Button>
        {
      /* (2026-ي2) لو المستر مفعّل «إظهار النتيجة» — الطالب يشوف درجته من شاشة البلوك نفسها */
    }
        {(() => {
      var bxE = exams.find(function(e) {
        return e.id === blockedExamId;
      });
      var bxR = bxE ? results.find(function(r) {
        return r.examId === bxE.id;
      }) : null;
      return bxE && bxE.showResult === true ? <ExamResultViewer studentId={studentId} examId={bxE.id} examTitle={bxE.title} result={bxR} /> : null;
    })()}
      </div>;
  }
  if (examSubmitted) {
    var cardRes = examSubmitResult && examSubmitResult.showResult === true ? examSubmitResult : null;
    if (!cardRes) {
      return <div className="flex flex-col items-center justify-center py-12 px-6 space-y-5">
          <div className="h-24 w-24 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle2 className="h-14 w-14 text-emerald-500" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-xl font-bold text-emerald-600">تم تسليم الامتحان بنجاح</h2>
            <p className="text-sm text-muted-foreground">انتظر النتيجة من المستر</p>
            {
        /* (25-b2) يظهر بس لما العداد سلّم تلقائيًا بعد انتهاء الوقت */
      }
            {examTimeUpAuto && <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">⏰ انتهى وقت الامتحان — تم تسليم إجاباتك تلقائيًا</p>}
          </div>
          <Button onClick={resetAfterExamView} className="mt-2 min-h-[44px] px-6">
            العودة إلى صفحتك
          </Button>
        </div>;
    }
    var writingStillPending = cardRes.writingPending === true && !examWritingDone;
    return <div className="space-y-4 pb-8">
        {
      /* هيدر أخضر «تم تسليم الامتحان بنجاح ✓» */
    }
        <div className="flex flex-col items-center justify-center pt-10 px-6 space-y-3 text-center">
          <div className="h-20 w-20 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
          </div>
          <h2 className="text-xl font-bold text-emerald-600">تم تسليم الامتحان بنجاح ✓</h2>
          {examTimeUpAuto && <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">⏰ انتهى وقت الامتحان — تم تسليم إجاباتك تلقائيًا</p>}
        </div>

        <Card className="border-emerald-500/30 mx-auto w-full max-w-2xl">
          <CardContent className="p-4 sm:p-5 space-y-4">
            {
      /* درجة الاختياري — ولو المقالي اتصحح الدرجة الكلية بتتحدث من التحديث */
    }
            <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                {examReviewScore ? <p className="font-bold text-sm sm:text-base text-emerald-700 dark:text-emerald-400">درجتك: {examReviewScore.score} / {examReviewScore.maxScore}</p> : <p className="font-bold text-sm sm:text-base text-emerald-700 dark:text-emerald-400">
                    درجتك في الاختياري: {typeof cardRes.mcqScore === "number" ? cardRes.mcqScore : 0} / {typeof cardRes.mcqMaxScore === "number" && cardRes.mcqMaxScore > 0 ? cardRes.mcqMaxScore : typeof cardRes.maxScore === "number" ? cardRes.maxScore : 0}
                    {cardRes.writingPending === true && <span className="text-xs font-semibold text-amber-600 dark:text-amber-400"> (المقالي لسه بيتصحح)</span>}
                  </p>}
              </div>
            </div>

            {
      /* قائمة كل سؤال اختياري صح/غلط — سكرول نظيف للقاائم الطويلة */
    }
            {Array.isArray(cardRes.mcqResults) && cardRes.mcqResults.length > 0 && <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">مراجعة أسئلة الاختياري:</p>
                <div className="max-h-96 overflow-y-auto custom-scrollbar space-y-2 pl-0.5">
                  {cardRes.mcqResults.map(function(m, mi) {
      var pts = typeof m.points === "number" ? m.points : null;
      return <div key={"mcqr-" + mi} className={"flex items-start gap-2 p-2.5 rounded-lg border text-sm " + (m.isCorrect ? "border-emerald-500/30 bg-emerald-500/5" : "border-red-500/30 bg-red-500/5")}>
                        {m.isCorrect ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />}
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <p className="text-xs sm:text-sm font-medium break-words" dir="auto">{mi + 1}. <FractionText text={m.question || ""} /></p>
                          {
        /* (2026-و40-w) جدول السؤال معبى + رسمته — عرض فقط */
      }
                          {(function() {
        var qMatch = examQuestions.find(function(qq) {
          return String(qq.question || qq.q || "") === String(m.question || "");
        });
        if (!qMatch || !qMatch.table && !qMatch.figure) return null;
        var tv = typeof m.origIdx === "number" && examTableAnswers[m.origIdx] && !tableValuesAreEmpty(examTableAnswers[m.origIdx]) ? examTableAnswers[m.origIdx] : null;
        if (!tv && qMatch.table) tv = parseTableValuesFromText(m.studentAnswer || "", qMatch.table);
        return <div>
                                {qMatch.table && <WorksheetTableReadonly table={qMatch.table} values={tv} />}
                                {qMatch.figure && <WorksheetFigure figure={qMatch.figure} />}
                              </div>;
      })()}
                          <p className="text-xs text-foreground/90 break-words" dir="auto">
                            إجابتك: <span dir="ltr" className="font-semibold"><FractionText text={m.studentAnswer || "(\u0641\u0627\u0631\u063A)"} /></span>
                            {m.isCorrect ? <span className="text-emerald-600 font-semibold"> — صح ✓</span> : <span> — <span className="text-muted-foreground">الصح:</span> <span dir="ltr" className="text-emerald-600 font-semibold"><FractionText text={m.correctAnswer || ""} /></span></span>}
                          </p>
                          {pts !== null && <p className="text-[10px] font-semibold text-muted-foreground">({pts} {pts === 1 ? "\u062F\u0631\u062C\u0629" : "\u062F\u0631\u062C\u0627\u062A"})</p>}
                          {
        /* (2026-و33) ملاحظة المصحح الذكي تحت الاختياري الغلط — شرح ليه الإجابة دي (طلب المستر) */
      }
                          {!m.isCorrect && (function() {
        var nk = (cardRes.resultId || "ex") + "|" + (typeof m.origIdx === "number" ? "i" + m.origIdx : "q" + String(m.question || "").slice(0, 80));
        var nt = examMcqNotes[nk] || "";
        if (nt) return <div className="mt-1 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                                <p className="text-[11px] font-bold text-emerald-600 mb-0.5">🤖 ملاحظة المصحح الذكي — ليه الإجابة دي:</p>
                                <p className="text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words"><BidiText text={nt} /></p>
                              </div>;
        if (examMcqNotesLoading) return <div className="mt-1 p-2 rounded-lg bg-muted/40 border border-border flex items-center gap-2">
                                <Loader2 className="h-3 w-3 animate-spin text-muted-foreground shrink-0" />
                                <p className="text-[11px] text-muted-foreground">المصحح الذكي بيجهزلك شرح ليه الإجابة دي هي الصح…</p>
                              </div>;
        return null;
      })()}
                        </div>
                      </div>;
    })}
                </div>
              </div>}

            {
      /* مراجعة الأسئلة المقالية بعد ما التصحيح يخلص — «📝 ملاحظة المصحح الذكي» بنفس ستايل مراجعة الواجب */
    }
            {examWritingReview && examWritingReview.length > 0 && <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">مراجعة الأسئلة المقالية:</p>
                {examWritingReview.map(function(w, wi) {
      return <Card key={"ewr-" + wi} className={w.pending ? "border-amber-200 dark:border-amber-900/40" : w.isCorrect ? "border-emerald-200 dark:border-emerald-900/40" : "border-red-200 dark:border-red-900/40"}>
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-start gap-2">
                          <span className={"shrink-0 mt-0.5 text-xs font-bold px-2 py-0.5 rounded-full " + (w.pending ? "bg-amber-500/10 text-amber-600" : w.isCorrect ? "bg-emerald-500/10 text-emerald-600" : !w.isCorrect && (w.awardedPoints || 0) > 0 ? "bg-amber-500/10 text-amber-600" : "bg-red-500/10 text-red-600")}>
                            {
        /* (2026-و29) درجة جزئية/مؤقتة → بادج كهرماني بدل «غلط» —
          المستر هو اللي يأكد من اللوحة */
      }
                            {w.pending ? "Pending" : w.isCorrect ? "Correct" : (w.awardedPoints || 0) > 0 && (w.answer || "").trim() ? "\u062C\u0632\u0626\u064A" : (w.answer || "").trim() ? "Wrong" : "Empty"}
                          </span>
                          <p className="text-sm font-medium flex-1 whitespace-pre-wrap break-words" dir="auto">{wi + 1}. <FractionText text={w.question} /></p>
                        </div>
                        {
        /* (2026-و40-w) جدول السؤال معبى + رسمته — عرض فقط */
      }
                        {(function() {
        var qwMatch = examQuestions.find(function(qq) {
          return String(qq.question || qq.q || "") === String(w.question || "");
        });
        if (!qwMatch || !qwMatch.table && !qwMatch.figure) return null;
        var tw = parseTableValuesFromText(w.answer || "", qwMatch.table || {});
        return <div>
                              {qwMatch.table && <WorksheetTableReadonly table={qwMatch.table} values={tw} />}
                              {qwMatch.figure && <WorksheetFigure figure={qwMatch.figure} />}
                            </div>;
      })()}
                        {
        /* (2026-و30) طلب المستر: «الملاحظات بتاعة الـ AI تبقى هي التانية» — بعد السؤال مباشرة */
      }
                        {!w.pending && w.feedback && <div className={"p-3 rounded-xl border-2 " + (w.isCorrect ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-400 dark:border-emerald-700" : "bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-800")}>
                            <p className={"text-xs font-bold mb-1 flex items-center gap-1.5 " + (w.isCorrect ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
                              <span>📝</span> ملاحظة المصحح الذكي:
                            </p>
                            <p className="text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words"><BidiText text={w.feedback} /></p>
                          </div>}
                        <p className="text-xs text-foreground whitespace-pre-wrap break-words" dir="auto">إجابتك: <FractionText text={w.answer || "(\u0641\u0627\u0631\u063A)"} /></p>
                        {w.modelAnswer && <p className="text-xs text-emerald-600 whitespace-pre-wrap break-words" dir="auto">الإجابة الصحيحة: <FractionText text={w.modelAnswer} /></p>}
                        {!w.pending && w.awardedPoints !== void 0 && <p className="text-[10px] font-semibold text-muted-foreground">الدرجة: {w.awardedPoints}/{w.maxPoints}</p>}
                        {w.pending && <div className="mt-2 p-2 rounded bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/40 flex items-center gap-2">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600 shrink-0" />
                            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">بيتصحح دلوقتي…</p>
                          </div>}
                        {
        /* (2026-و30) الملاحظة اتنقلت لفوق — بقت تاني عنصر في الكارت بعد السؤال */
      }
                      </CardContent>
                    </Card>;
    })}
              </div>}

            {
      /* بانر المقالي — بتصحح بالذكاء الاصطناعي + زرار تحديث واحد (وتلقائي بعد 12 ثانية) */
    }
            {writingStillPending && <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/40 space-y-2.5">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-start gap-2 leading-relaxed">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 mt-0.5" />
                  <span>الأسئلة المقالية بتصحح بالذكاء الاصطناعي دلوقتي — ملاحظات المصحح الذكية هتظهر بعد لحظات</span>
                </p>
                <Button
      variant="outline"
      size="sm"
      className="min-h-[44px] w-full sm:w-auto border-amber-400/60 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40"
      disabled={examReviewRefreshing}
      onClick={function() {
        refreshExamResult();
      }}
    >
                  {examReviewRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>🔄</span>}
                  تحديث الملاحظات
                </Button>
              </div>}
          </CardContent>
        </Card>

        <div className="flex justify-center">
          <Button onClick={resetAfterExamView} className="min-h-[44px] px-6">العودة إلى صفحتك</Button>
        </div>
      </div>;
  }
  if (takingExam) {
    const exam = exams.find((e) => e.id === takingExam);
    if (!exam || examQuestions.length === 0) {
      setTakingExam(null);
      return null;
    }
    var mcqQs = [];
    var writingQs = [];
    examQuestions.forEach(function(q, idx) {
      var isWriting = isWritingQuestion(q);
      if (isWriting) writingQs.push({ q, displayIdx: idx });
      else mcqQs.push({ q, displayIdx: idx });
    });
    var isWorksheetExam = isWorksheetQuestionSet(examQuestions);
    var examPageGroups = isWorksheetExam ? groupWorksheetPages(examQuestions) : [];
    return <div className="space-y-4" dir="ltr">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold truncate min-w-0">{exam.title}</h3>
          <div className="flex items-center gap-2 shrink-0">
            {
      /* (2026-و66) شارة المخالفات — الطالب شايف عداد مغادراته */
    }
            <AntiCheatBadge strikes={antiCheat.strikes} maxStrikes={antiCheat.maxStrikes} />
            <Button variant="outline" size="sm" className="h-11 sm:h-8 shrink-0" onClick={() => {
      setTakingExam(null);
      setAnswers({});
      setWritingAnswers({});
      setExamTableAnswers({});
      setExamQuestions([]);
      setExamShuffleMap([]);
      setExamTimeLimitMs(null);
      setExamTimeLeftMs(null);
      setExamTimeUp(false);
      examDeadlineRef.current = null;
    }}>رجوع</Button>
          </div>
        </div>

        {
      /* (25-b2) العداد التنازلي — ظابط فوق منطقة الحل — primary عادي،
         وأحمر نابض animate-pulse في آخر دقيقة — وعند 0 بيسلّم تلقائيًا */
    }
        {examTimeLimitMs !== null && <div className="sticky top-0 z-40" dir="rtl">
            <div
      className={"flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm shadow-sm border backdrop-blur transition-colors " + (examTimeUp ? "bg-red-100/95 dark:bg-red-900/40 border-red-400/60 text-red-700 dark:text-red-300" : examTimeLeftMs !== null && examTimeLeftMs <= 6e4 ? "bg-destructive text-white border-destructive animate-pulse" : "bg-primary text-primary-foreground border-primary/40")}
    >
              <Timer className="h-4 w-4 shrink-0" />
              {examTimeUp ? <span>انتهى وقت الامتحان — جاري تسليم إجاباتك…</span> : <>
                  <span>الوقت المتبقي:</span>
                  <span dir="ltr" className="tabular-nums">{formatExamClock(examTimeLeftMs || 0)}</span>
                </>}
            </div>
          </div>}

        {
      /* 2026-و19 — ورقة الامتحان جوه شاشة الحل — طلب المستر «الورق ما بيحملش كله»:
         الطالب يقدر يفتح الورقة كاملة في أي لحظة وهو بيحل، ثابتة فوق دايمًا
         (25-b2: لما العداد شغال بينزل تحت العداد عشان الاتنين sticky فوق) */
    }
        {exam.filePath && <a
      href={exam.filePath}
      target="_blank"
      rel="noopener noreferrer"
      className={(examTimeLimitMs !== null ? "sticky top-[48px] z-30" : "sticky top-0 z-30") + " flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-sm text-amber-900 dark:text-amber-300 bg-amber-100/95 dark:bg-amber-900/40 border border-amber-400/60 shadow-sm backdrop-blur hover:bg-amber-200/95 dark:hover:bg-amber-900/60 transition-colors"}
      dir="rtl"
    >
            <FileText className="h-4 w-4 shrink-0" />
            ورقة الامتحان — اضغط في أي وقت لعرضها كاملة
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />
          </a>}
        {
      /* ===== (2026-و40-w) ورقة العمل: صفحات المصدر مجمعة — بادج دائري + جدول
         يكتب فيه الطالب + رسمة السؤال — زي الورقة بالظبط ===== */
    }
        {isWorksheetExam && <div className="space-y-4" dir="rtl">
            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-400">📝 ورقة عمل — اكتب جوه الجداول وخانات الإجابة تحت كل سؤال</p>
            {examPageGroups.map(function(g, gi) {
      return <div key={g.key || gi} className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20 p-3 space-y-3">
                  <WorksheetPageChip srcName={g.srcName} page={g.page} />
                  {g.items.map(function(item, ii) {
        var q = item.q;
        var displayIdx = item.idx;
        var qIsWriting = isWritingQuestion(q);
        var pts = typeof q.points === "number" && q.points > 0 ? q.points : qIsWriting ? 5 : 1;
        var tVals = examTableAnswers[displayIdx] || (q.table ? emptyTableValues(q.table) : void 0);
        return <div key={"wsx-" + displayIdx} className="rounded-lg bg-white/80 dark:bg-white/5 border border-amber-200/60 dark:border-amber-900/40 p-3 space-y-2" dir="ltr">
                        <div className="flex items-start gap-2.5">
                          <WorksheetQuestionBadge n={displayIdx + 1} />
                          <p className="font-medium text-sm flex-1 whitespace-pre-wrap break-words" style={{ textAlign: "left" }}>
                            <FractionText text={q.question || q.q} />
                            <span className="text-muted-foreground text-xs"> ({pts} {pts === 1 ? "\u062F\u0631\u062C\u0629" : "\u062F\u0631\u062C\u0627\u062A"})</span>
                            {qIsWriting && <Badge variant="outline" className="text-[9px] ml-2 border-amber-500/40 text-amber-600">مقالي</Badge>}
                          </p>
                        </div>
                        {q.table && tVals && <div className={examTimeUp ? "pointer-events-none select-none opacity-60" : ""}>
                            <WorksheetTableEditable
          table={q.table}
          values={tVals}
          disabled={examTimeUp}
          onChange={function(r, c, v) {
            setExamTableAnswers(function(prev) {
              var vals = prev[displayIdx] ? prev[displayIdx].map(function(row) {
                return row.slice();
              }) : emptyTableValues(q.table);
              if (!vals[r]) vals[r] = [];
              vals[r][c] = v;
              return { ...prev, [displayIdx]: vals };
            });
          }}
        />
                          </div>}
                        {q.figure && <WorksheetFigure figure={q.figure} />}
                        {qIsWriting ? <div
          dir="ltr"
          className={examTimeUp ? "pointer-events-none select-none opacity-60" : ""}
          onKeyDownCapture={examTimeUp ? function(e) {
            e.preventDefault();
            e.stopPropagation();
          } : void 0}
          aria-disabled={examTimeUp || void 0}
        >
                            <MathKeyboard
          value={writingAnswers[displayIdx] || ""}
          onChange={function(val) {
            setWritingAnswers(function(prev) {
              return { ...prev, [displayIdx]: val };
            });
          }}
          onUploadStateChange={function(busy) {
            setExamPhotoBusy(busy);
          }}
          placeholder="Type your answer here or upload a photo of your solution..."
          rows={4}
        />
                          </div> : <div className="space-y-2">
                            {
          /* (و46) قايمة الاختيارات الموحدة — رسومات الاختيارات بتظهر صغيرة */
        }
                            {mcqChoiceList(q).map((ch, oi) => <button
          key={oi}
          disabled={examTimeUp}
          onClick={() => setAnswers((prev) => ({ ...prev, [displayIdx]: oi }))}
          className={`w-full p-3 rounded-lg border text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${answers[displayIdx] === oi ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:bg-muted/50"}`}
          style={{ textAlign: "left" }}
        >
                                <span className="mr-2 font-bold">{String.fromCharCode(65 + oi)}.</span>{ch.text ? <FractionText text={ch.text} /> : null}
                                {ch.figUrl && /* (و46) صورة الاختيار — شكل صغير واضح عشان الطالب يختار */
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={ch.figUrl} alt={"\u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 " + String.fromCharCode(65 + oi)} className="mt-1 block max-h-24 w-auto max-w-full rounded border border-border bg-white object-contain" />}
                              </button>)}
                          </div>}
                      </div>;
      })}
                </div>;
    })}
          </div>}
        {
      /* MCQ Section */
    }
        {!isWorksheetExam && mcqQs.length > 0 && <div className="space-y-3">
            {writingQs.length > 0 && <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">الأسئلة الاختيارية:</p>}
            {mcqQs.map(function(item, mi) {
      var q = item.q;
      var displayIdx = item.displayIdx;
      var pts = typeof q.points === "number" && q.points > 0 ? q.points : 1;
      var qText = q.question || q.q || "";
      return <Card key={"mcq-" + mi}>
                  <CardContent className="p-4 space-y-3">
                    <p className="font-medium text-sm" style={{ textAlign: "left" }}>{mi + 1}. <FractionText text={qText} /> <span className="text-muted-foreground text-xs">({pts} {pts === 1 ? "\u062F\u0631\u062C\u0629" : "\u062F\u0631\u062C\u0627\u062A"})</span></p>
                    <div className="space-y-2">
                      {
        /* (و46) قايمة الاختيارات الموحدة — رسومات الاختيارات بتظهر صغيرة */
      }
                      {mcqChoiceList(q).map((ch, oi) => <button
        key={oi}
        disabled={examTimeUp}
        onClick={() => setAnswers((prev) => ({ ...prev, [displayIdx]: oi }))}
        className={`w-full p-3 rounded-lg border text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${answers[displayIdx] === oi ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:bg-muted/50"}`}
        style={{ textAlign: "left" }}
      >
                          <span className="mr-2 font-bold">{String.fromCharCode(65 + oi)}.</span>{ch.text ? <FractionText text={ch.text} /> : null}
                          {ch.figUrl && /* (و46) صورة الاختيار — شكل صغير واضح عشان الطالب يختار */
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={ch.figUrl} alt={"\u0635\u0648\u0631\u0629 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 " + String.fromCharCode(65 + oi)} className="mt-1 block max-h-24 w-auto max-w-full rounded border border-border bg-white object-contain" />}
                        </button>)}
                    </div>
                  </CardContent>
                </Card>;
    })}
          </div>}

        {
      /* Writing Section */
    }
        {!isWorksheetExam && writingQs.length > 0 && <div className="space-y-3">
            {
      /* (2026-و44) رسالة قصيرة فوق الحل — طلب المستر حرفيًا */
    }
            <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300 rounded-lg border border-sky-300/60 bg-sky-50/70 dark:bg-sky-950/30 dark:border-sky-800/60 px-3 py-2">
              ✏️ السؤال اللي فيه رسمة: اعمل الرسمة في كشكولك وصوّرها وارفع الصورة 📷. والجدول اكتبه هنا بالكيبورد عادي — الاتنين بيحتسبوا في التصحيح.
            </p>
            {mcqQs.length > 0 && <div className="border-t pt-3"><p className="text-xs font-semibold text-amber-600 dark:text-amber-400">الأسئلة المقالية:</p></div>}
            {writingQs.map(function(item, wi) {
      var q = item.q;
      var displayIdx = item.displayIdx;
      var pts = typeof q.points === "number" && q.points > 0 ? q.points : 5;
      var qText = q.question || q.q || "";
      return <Card key={"writing-" + wi} className="border-amber-500/20">
                  <CardContent className="p-4 space-y-3">
                    <p className="font-medium text-sm" style={{ textAlign: "left" }}>
                      {mcqQs.length > 0 ? mcqQs.length + wi + 1 : wi + 1}. <FractionText text={qText} />
                      <span className="text-muted-foreground text-xs ml-2">({pts} درجات)</span>
                      <Badge variant="outline" className="text-[9px] ml-2 border-amber-500/40 text-amber-600">مقالي</Badge>
                    </p>
                    {
        /* (25-b2) عند انتهاء الوقت: منع تعديل نهائي — pointer-events +
           قفل الكيبورد على الـ MathKeyboard من غير لمس الملف بتاعه */
      }
                    {q.figure && <WorksheetFigure figure={q.figure} />}
                    <div
        dir="ltr"
        className={examTimeUp ? "pointer-events-none select-none opacity-60" : ""}
        onKeyDownCapture={examTimeUp ? function(e) {
          e.preventDefault();
          e.stopPropagation();
        } : void 0}
        aria-disabled={examTimeUp || void 0}
      >
                      <MathKeyboard
        value={writingAnswers[displayIdx] || ""}
        onChange={function(val) {
          setWritingAnswers(function(prev) {
            return { ...prev, [displayIdx]: val };
          });
        }}
        onUploadStateChange={function(busy) {
          setExamPhotoBusy(busy);
        }}
        placeholder="Type your answer here or upload a photo of your solution..."
        rows={4}
      />
                    </div>
                  </CardContent>
                </Card>;
    })}
          </div>}

        {
      /* (25-b2) زرار التسليم — نفس المنطق في submitExamNow (والعداد بيستخدم نفس الدالة).
         مفيش disable عند examTimeUp عشان لو التسليم التلقائي فشل شبكة الطالب يقدر يعيد بنفسه */
    }
        <Button
      className="w-full h-11 sm:h-10"
      disabled={submitting || examPhotoBusy}
      onClick={function() {
        submitExamNow();
      }}
    >
          {examPhotoBusy ? <span className="flex items-center justify-center gap-1.5"><Loader2 className="h-4 w-4 animate-spin" /> مستني صورة ورقة الحل تترفع كاملة...</span> : submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : `\u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 (${Object.keys(answers).length + Object.keys(writingAnswers).length}/${examQuestions.length})`}
        </Button>

        {
      /* (2026-و66) مودال التحذير — بيقفل الشاشة لحد ما الطالب يرجع */
    }
        <AntiCheatModal open={antiCheat.warningOpen} strikes={antiCheat.strikes} onDismiss={antiCheat.dismissWarning} />
      </div>;
  }
  return <div className="space-y-3">
      {
    /* (25-b2) الامتحان المجدول مستقبليًا يتجاهل بصمت من القايمة */
  }
      {exams.filter(function(e) {
    return !isExamScheduledAhead(e);
  }).map((exam) => {
    const examResult = results.find((r) => r.examId === exam.id);
    const isCompleted = examResult || completedExamIds.has(exam.id);
    const isExamSeqLocked = examLockMap[exam.id] === true;
    const prevExamId = examPrevMap[exam.id];
    const prevExamTitle = prevExamId ? (exams.find(function(x) {
      return x.id === prevExamId;
    }) || {}).title || "" : "";
    let hasQuestions = false;
    let parsedQuestions = [];
    try {
      if (exam.questions) {
        parsedQuestions = JSON.parse(exam.questions);
        hasQuestions = parsedQuestions.length > 0;
      }
    } catch {
    }
    const isEnded115 = exam.ended === true;
    return <Card key={exam.id} className={isEnded115 ? "border-red-500/30 opacity-75" : isExamSeqLocked ? "border-red-500/30 opacity-90" : isCompleted ? "border-emerald-500/30" : ""}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={"h-9 w-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 " + (isExamSeqLocked ? "bg-red-500/10" : "bg-orange-500/10")}>
                    {isExamSeqLocked ? <Lock className="h-4 w-4 text-red-500" /> : <FileText className="h-4 w-4 text-orange-500" />}
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <h3 className="font-semibold text-sm">{exam.title}</h3>
                    {
      /* النموذج المخصص للطالب عشوائيًا (لو الامتحان فيه نماذج) */
    }
                    {exam.modelName && <Badge className="text-[10px] bg-purple-500 text-white">
                        📄 {exam.modelName}
                      </Badge>}
                    {
      /* (25-b2) امتحان عليه وقت محدد — العلامة تظهر قبل ما يبدأ */
    }
                    {(function() {
      var tlShow = Number(exam.timeLimitMin || 0);
      return isFinite(tlShow) && tlShow > 0 ? <Badge variant="outline" className="text-[10px] border-primary/40 text-primary w-fit">⏱ {tlShow} دقيقة</Badge> : null;
    })()}
                    {isExamSeqLocked && <p className="text-[11px] text-red-500 font-bold leading-relaxed">
                        🔒 الامتحان ده هيتفتح أول ما تاخد الامتحان اللي قبله{prevExamTitle ? ' \u2014 "' + prevExamTitle + '"' : ""}
                      </p>}
                    {isCompleted ? <div className="flex items-center gap-2 flex-wrap">
                        <Badge className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                          تم تسليم الامتحان
                        </Badge>
                        {exam.showResult === true && <ExamResultViewer
      studentId={studentId}
      examId={exam.id}
      examTitle={exam.title}
      result={examResult}
    />}
                      </div> : isEnded115 ? <div className="flex items-center gap-2 flex-wrap">
                        <Badge className="text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                          ⏰ مدة الامتحان خلصت
                        </Badge>
                      </div> : isExamSeqLocked ? <button
      type="button"
      onClick={function() {
        toast.error('\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u062F\u0647 \u0647\u064A\u062A\u0641\u062A\u062D \u0623\u0648\u0644 \u0645\u0627 \u062A\u0627\u062E\u062F \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647 \u2014 \u0627\u0645\u062A\u062D\u0627\u0646 " ' + (prevExamTitle || "\u0627\u0644\u0644\u064A \u0642\u0628\u0644\u0647") + ' " \u0627\u0644\u0623\u0648\u0644', { duration: 6e3 });
      }}
      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-500 hover:text-red-600 cursor-not-allowed"
      aria-label="الامتحان مقفول — هيتفتح أول ما تاخد الامتحان اللي قبله"
    >
                        <Lock className="h-3.5 w-3.5" />
                        مقفول — سلّم اللي قبله الأول
                      </button> : hasQuestions ? <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                        <Button size="sm" className="h-11 sm:h-8" disabled={checkingServer} onClick={function() {
      handleStartExam(exam, parsedQuestions);
    }}>{checkingServer ? <Loader2 className="h-4 w-4 animate-spin" /> : "\u0627\u0628\u062F\u0623 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646"}</Button>
                        {
      /* (2026-و37) استكمال من مسودة محفوظة بعد reload — نفس الأسئلة بنفس الترتيب وبنفس الإجابات */
    }
                        {examDrafts[exam.id] && <Button size="sm" variant="outline" className="h-11 sm:h-8 border-primary/40 text-primary" disabled={checkingServer} title={examDrafts[exam.id].savedAt ? "\u0622\u062E\u0631 \u062D\u0641\u0638 \u062A\u0644\u0642\u0627\u0626\u064A: " + new Date(examDrafts[exam.id].savedAt).toLocaleString("ar-EG") : ""} onClick={function() {
      handleStartExam(exam, parsedQuestions, examDrafts[exam.id]);
    }}>
                            كمّل من حيث وقفت
                          </Button>}
                      </div> : <Badge variant="secondary" className="text-xs">لم يتم بعد</Badge>}
                    <p className="text-[10px] text-muted-foreground">{new Date(exam.createdAt).toLocaleDateString("ar-EG")}</p>
                  </div>
                </div>
                {exam.filePath && <FileAttachment filePath={exam.filePath} fileType={exam.fileType} />}
              </div>
            </CardContent>
          </Card>;
  })}
    </div>;
}
function AnnouncementsTab({ announcements }) {
  if (announcements.length === 0) return <EmptyState message="لا توجد إعلانات حالياً" />;
  return <div className="space-y-3">
      {announcements.map((ann) => <Card key={ann.id} className="border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Megaphone className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="min-w-0 space-y-1">
                <h3 className="font-semibold text-sm">{ann.title}</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{ann.content}</p>
                <p className="text-[10px] text-muted-foreground">{new Date(ann.createdAt).toLocaleDateString("ar-EG")}</p>
              </div>
            </div>
          </CardContent>
        </Card>)}
    </div>;
}
function DiscussionsTab({ grade, studentId, studentName }) {
  const { currentStudent } = useAppStore();
  const [items, setItems] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);
  const fetchDiscussions = async () => {
    try {
      const res = await fetch(`/api/discussions?grade=${encodeURIComponent(grade)}&pageSize=100`);
      const data = await res.json();
      setItems(data.discussions || []);
    } catch {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0646\u0642\u0627\u0634\u0627\u062A");
    }
  };
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/discussions?grade=${encodeURIComponent(grade)}&pageSize=100`);
        const data = await res.json();
        if (!cancelled) setItems(data.discussions || []);
      } catch {
        if (!cancelled) toast.error("\u062E\u0637\u0623 \u0641\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0646\u0642\u0627\u0634\u0627\u062A");
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [grade]);
  useEffect(() => {
    if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [items]);
  const handleSend = async () => {
    if (!newMessage.trim()) return;
    setSending(true);
    try {
      await fetch("/api/discussions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, studentName: currentStudent?.name || studentName, grade, content: newMessage.trim(), isAdminReply: false })
      });
      setNewMessage("");
      fetchDiscussions();
      toast.success("\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0631\u0633\u0627\u0644\u062A\u0643");
    } catch {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0633\u0627\u0644\u0629");
    }
    setSending(false);
  };
  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  return <div className="space-y-4">
      {items.length === 0 ? <EmptyState message="ابدأ النقاش! اكتب أول رسالة" /> : <div className="space-y-3 max-h-[500px] overflow-y-auto custom-scrollbar">
          {items.map((d) => {
    const isMe = d.studentId === (currentStudent?.id || studentId);
    const isAdmin = d.isAdminReply;
    return <div key={d.id} className={`flex ${isAdmin ? "justify-start" : isMe ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${isAdmin ? "bg-primary/15 dark:bg-primary/20 border border-primary/20 rounded-bl-md" : isMe ? "bg-primary text-primary-foreground rounded-bl-md" : "bg-muted rounded-br-md"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    {
      /* (و63) اسم المستر بس من غير «المعلم» ولا أي بادج — طلب المستر حرفيًا */
    }
                    <p className={`text-xs font-medium ${isAdmin ? "text-primary" : isMe ? "opacity-75" : "text-foreground"}`}>{d.studentName}</p>
                  </div>
                  <p className="text-sm leading-relaxed">{d.content}</p>
                  <p className={`text-[10px] mt-1 ${isAdmin ? "text-primary/60" : isMe ? "opacity-60" : "text-muted-foreground"}`}>{new Date(d.createdAt).toLocaleString("ar-EG")}</p>
                </div>
              </div>;
  })}
          <div ref={chatEndRef} />
        </div>}
      {
    /* (و63) خانة الكتابة تحت — عشان الشات يبقى طبيعي زي أي تطبيق رسايل */
  }
      <div className="flex gap-2 pt-2 border-t">
        <Input
    placeholder="اكتب رسالتك أو سؤالك هنا..."
    value={newMessage}
    onChange={(e) => setNewMessage(e.target.value)}
    onKeyDown={(e) => e.key === "Enter" && handleSend()}
    className="flex-1"
  />
        <Button onClick={handleSend} disabled={sending || !newMessage.trim()} size="icon">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
    </div>;
}
function FileAttachment({ filePath, fileType }) {
  const isImage = fileType?.startsWith("image/");
  const isPdf = fileType === "application/pdf";
  if (isImage) {
    return <a href={filePath} target="_blank" rel="noopener noreferrer" className="inline-block group align-top" title="اضغط لعرض الورقة كاملة">
        <Image src={filePath} alt="ورقة الامتحان — اضغط للعرض الكامل" width={120} height={96} className="max-h-24 w-auto rounded-lg border group-hover:ring-2 ring-primary/60 transition-all" unoptimized />
        <span className="flex items-center gap-1 text-[11px] font-bold text-primary mt-1">
          <Search className="h-3 w-3" />
          اضغط لعرض الورقة كاملة
        </span>
      </a>;
  }
  return <a href={filePath} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-xs font-bold shrink-0">
      <FileDown className="h-4 w-4" />
      {isPdf ? "\u0627\u0641\u062A\u062D \u0627\u0644\u0648\u0631\u0642\u0629 \u0643\u0627\u0645\u0644\u0629 (PDF)" : "\u0627\u0641\u062A\u062D \u0627\u0644\u0645\u0644\u0641 \u0643\u0627\u0645\u0644"}
    </a>;
}
function EmptyState({ message }) {
  return <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
        <MessageSquare className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="text-muted-foreground text-sm">{message}</p>
    </div>;
}
function StudentGuide({ onClose, onEnterPortal }) {
  const steps = [
    {
      icon: Video,
      title: "\u0627\u062A\u0641\u0631\u062C \u0639\u0644\u0649 \u0627\u0644\u062F\u0631\u0648\u0633",
      desc: '\u0627\u0641\u062A\u062D \u062A\u0627\u0628 "\u0627\u0644\u062F\u0631\u0648\u0633" \u0648\u0627\u062A\u0641\u0631\u062C \u0639\u0644\u0649 \u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u0631. \u0643\u0644 \u0645\u0627 \u062A\u0634\u0648\u0641 \u0641\u064A\u062F\u064A\u0648 \u0644\u0622\u062E\u0631\u0647\u060C \u0647\u064A\u062A\u0633\u062C\u0644 \u0625\u0646\u0643 \u062E\u0644\u0635\u062A\u0647 \u0639\u0634\u0627\u0646 \u062A\u0631\u062C\u0639\u0644\u0647 \u0628\u0633\u0647\u0648\u0644\u0629.',
      color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30"
    },
    {
      icon: ClipboardList,
      title: "\u062D\u0644 \u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A",
      desc: '\u0631\u0648\u062D \u0639\u0644\u0649 \u062A\u0627\u0628 "\u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A" \u0648\u062D\u0644 \u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A. \u0643\u0644 \u0648\u0627\u062C\u0628 \u0641\u064A\u0647 \u0623\u0633\u0626\u0644\u0629 \u0627\u062E\u062A\u064A\u0627\u0631\u0627\u062A \u0623\u0648 \u0623\u0633\u0626\u0644\u0629 \u0645\u0642\u0627\u0644\u064A\u0629\u060C \u062A\u0642\u062F\u0631 \u062A\u0631\u0641\u0639 \u0635\u0648\u0631\u0629 \u0644\u062D\u0644\u0643 \u0641\u064A \u0627\u0644\u0645\u0642\u0627\u0644\u064A\u0629.',
      color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30"
    },
    {
      icon: FileText,
      title: "\u0627\u062F\u062E\u0644 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
      desc: '\u062A\u0627\u0628 "\u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A" \u0641\u064A\u0647 \u0643\u0644 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0627\u0644\u0644\u064A \u0627\u0644\u0645\u0633\u062A\u0631 \u0646\u0632\u0644\u0647\u0627 \u0644\u0635\u0641\u0643. \u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0648\u0627\u062F\u062E\u0644 \u062D\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629\u060C \u0648\u0646\u062A\u064A\u062C\u062A\u0643 \u0647\u062A\u0638\u0647\u0631 \u0644\u0645\u0633\u062A\u0631 \u0648\u0627\u0626\u0644 \u0628\u0639\u062F \u0645\u0627 \u062A\u0633\u0644\u0651\u0645.',
      color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30"
    },
    {
      icon: Megaphone,
      title: "\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A",
      desc: '\u062A\u0627\u0628 "\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A" \u0641\u064A\u0647 \u0643\u0644 \u0627\u0644\u0625\u0639\u0644\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0647\u0645\u0629 \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0631 - \u0645\u0648\u0627\u0639\u064A\u062F\u060C \u0623\u062E\u0628\u0627\u0631\u060C \u0648\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0645\u0647\u0645\u0629. \u062F\u0627\u064A\u0645\u0627\u064B \u062A\u0627\u0628\u0639\u0647\u0627.',
      color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30"
    }
  ];
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <Card className="w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={function(e) {
    e.stopPropagation();
  }}>
        <CardContent className="p-6 space-y-4">
          {
    /* Header */
  }
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-full bg-primary/15 flex items-center justify-center">
                <HelpCircle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="font-bold text-base">دليل التعامل</h2>
                <p className="text-[10px] text-muted-foreground">إزاي تستخدم صفحتك</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {
    /* Steps */
  }
          <div className="space-y-3">
            {steps.map(function(step, i) {
    return <div key={i} className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <div className={"h-9 w-9 rounded-lg flex items-center justify-center shrink-0 " + step.color}>
                    <step.icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold bg-muted text-muted-foreground rounded-full h-5 w-5 flex items-center justify-center shrink-0">{i + 1}</span>
                      <h3 className="font-semibold text-sm">{step.title}</h3>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                  </div>
                </div>;
  })}
          </div>

          {
    /* Footer tip */
  }
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/15">
            <p className="text-xs text-foreground leading-relaxed">
              <span className="font-bold">نصيحة:</span> لو لقيت واجب أو امتحان مكتوب عليه "محتاجة تتسلم" أو "لسه متقدمتش" يبقى لازم تخلصه. اضغط عليه وادخل تخلصه على طول.
            </p>
          </div>

          {
    /* CTA */
  }
          <Button onClick={onEnterPortal} className="w-full gap-2 min-h-[44px] font-semibold">
            <Rocket className="h-4 w-4" />
            يلا نبدأ
          </Button>
        </CardContent>
      </Card>
    </div>;
}
function CountdownTimer({ unlockAt }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    var interval = setInterval(function() {
      var now = Date.now();
      var diff = unlockAt.getTime() - now;
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        clearInterval(interval);
        return;
      }
      var days = Math.floor(diff / (1e3 * 60 * 60 * 24));
      var hours = Math.floor(diff % (1e3 * 60 * 60 * 24) / (1e3 * 60 * 60));
      var minutes = Math.floor(diff % (1e3 * 60 * 60) / (1e3 * 60));
      var seconds = Math.floor(diff % (1e3 * 60) / 1e3);
      setTimeLeft({ days, hours, minutes, seconds });
    }, 1e3);
    return function() {
      clearInterval(interval);
    };
  }, [unlockAt]);
  return <div className="flex items-center justify-center gap-2 text-white">
      {timeLeft.days > 0 && <div className="text-center">
          <div className="text-2xl font-bold bg-white/10 rounded-lg px-2 py-1 min-w-[40px]">{timeLeft.days}</div>
          <div className="text-[9px] text-white/70">يوم</div>
        </div>}
      <div className="text-center">
        <div className="text-2xl font-bold bg-white/10 rounded-lg px-2 py-1 min-w-[40px]">{String(timeLeft.hours).padStart(2, "0")}</div>
        <div className="text-[9px] text-white/70">ساعة</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-bold bg-white/10 rounded-lg px-2 py-1 min-w-[40px]">{String(timeLeft.minutes).padStart(2, "0")}</div>
        <div className="text-[9px] text-white/70">دقيقة</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-bold bg-white/10 rounded-lg px-2 py-1 min-w-[40px]">{String(timeLeft.seconds).padStart(2, "0")}</div>
        <div className="text-[9px] text-white/70">ثانية</div>
      </div>
    </div>;
}
