"use client";
/* ============================================================
   (وN17 + تصحيح و134) تحدي الإكس بي اليومي — بانر فوق صفحة
   الطالب بيقول للحالة الصادقة بالظبط، من غير أي كذب:
   - طالب لسه ما بدأش (مفيش سلسلة): رسالة ترحيب «حل سؤال النهاردة
     يبدأ سلسلتك» — من غير أي تهديد «فوت يوم» لأنه ما فاتهش حاجة.
   - حلّيت النهاردة: أخضر ✓.
   - سلسلة موجودة وسليمة (الفائت الوحيد هو يوم العطل الفني):
     «سلسلتك محفوظة — بس لازم تحل النهاردة عشان تكمّل».
   - سلسلة اتقطعت فعلًا (فات يوم حقيقي مش يوم العطل): نفس كلمة
     المستر «هترجع من الأول» — بس للحالة دي بس.
   - يوم العطل الفني نفسه (لو اتحدد يوم استثناء = النهاردة):
     «النهاردة مش بيتحسب — سلسلتك محفوظة».
   المصدر: /api/xp/streak — الهوية من رقم الطالب المسجل في
   الستور (نفس قواعد الملكية بتاعة المنصة).
   ============================================================ */
import { useEffect, useState, useCallback } from "react";
import { Flame, CheckCircle2, CircleDashed, Info, Rocket, Scissors } from "lucide-react";
import { getMyPhone } from "@/lib/my-identity";

export function XpChallengeBanner() {
  var [st, setSt] = useState(null);
  var [hidden, setHidden] = useState(false);

  var load = useCallback(async function() {
    try {
      var phone = getMyPhone();
      if (!phone) return;
      var r = await fetch("/api/xp/streak?phone=" + encodeURIComponent(phone), { cache: "no-store" });
      if (!r.ok) return;
      var d = await r.json();
      if (d && d.ok) setSt(d);
    } catch (e) {
    }
  }, []);

  useEffect(function() {
    load();
    var onXp = function() {
      setTimeout(load, 800);
    };
    try {
      window.addEventListener("mg-xp-bump", onXp);
    } catch (e) {
    }
    var iv = setInterval(load, 90000);
    return function() {
      try {
        window.removeEventListener("mg-xp-bump", onXp);
      } catch (e2) {
      }
      clearInterval(iv);
    };
  }, [load]);

  if (hidden || !st || !st.ok) return null;
  var streak = Number(st.streak || 0);
  var best = Math.max(streak, Number(st.best || 0));
  var solved = !!st.solvedToday;
  var exempt = !!st.exemptToday;
  var broken = !!st.broken;
  var hasRow = !!st.hasRow;
  var safeToday = !!st.safeToday;
  /* الرسالة الصادقة حسب الحالة بالظبط — مفيش «فوت يوم» لطالب ما فاتهش حاجة */
  var icon = null;
  var msg = null;
  if (solved) {
    icon = <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />;
    msg = <>حلّيت سؤال النهاردة — سلسلتك في أمان، كمل كده!</>;
  } else if (exempt && streak > 0) {
    icon = <Info className="h-3.5 w-3.5 text-amber-600 shrink-0" />;
    msg = <>النهاردة يوم استثناء (العطل الفني) — سلسلتك محفوظة وبتكمل من حيث وقفت. من بكره لازم تحل سؤال كل يوم!</>;
  } else if (broken) {
    icon = <Scissors className="h-3.5 w-3.5 text-red-500 shrink-0" />;
    msg = <>سلسلتك اتقطعت لأنك فوتت يوم حقيقي من غير حل — حِل سؤال واحد النهاردة (تحدي المستر / فلاش كاردز / واجب / امتحان) وهتبدأ سلسلة جديدة من أول يوم.</>;
  } else if (streak > 0 && (safeToday || hasRow)) {
    icon = <CircleDashed className="h-3.5 w-3.5 text-amber-600 shrink-0" />;
    msg = <>سلسلتك محفوظة لحد ما تحل — لازم تحل سؤال واحد النهاردة (تحدي المستر / فلاش كاردز / واجب / امتحان) عشان تكمّل، لأن يوم من غير حل حقيقي بيرجعك من الأول.</>;
  } else {
    icon = <Rocket className="h-3.5 w-3.5 text-orange-500 shrink-0" />;
    msg = <>حِل سؤال واحد النهاردة (تحدي المستر / فلاش كاردز / واجب / امتحان) يبدأ سلسلتك — وبعده كل يوم متتالي بيزوّد سلسلتك، يوم من غير حل حقيقي بيرجعها من الأول.</>;
  }
  return <div
      className="mb-4 rounded-xl border px-4 py-3 flex items-start gap-3 bg-gradient-to-l from-orange-500/10 via-amber-500/10 to-transparent border-amber-500/40"
      dir="rtl"
      role="status"
      aria-live="polite"
    >
      <Flame className={"h-5 w-5 shrink-0 mt-0.5 " + (streak > 0 ? "text-orange-500" : "text-muted-foreground")} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-foreground leading-relaxed">
          تحدي الإكس بي اليومي{streak > 0 ? <> — سلسلتك: <span dir="ltr" className="text-orange-600 dark:text-orange-400">{streak}</span> يوم</> : null}
          {best > 0 ? <span className="text-muted-foreground font-medium"> · أفضل سلسلة: <span dir="ltr">{best}</span></span> : null}
        </p>
        <p className="text-xs text-muted-foreground leading-relaxed mt-1 flex items-start gap-1.5 flex-wrap">
          {icon}
          <span className="flex-1 min-w-0">{msg}</span>
        </p>
      </div>
      <button
        onClick={function() {
          setHidden(true);
        }}
        className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        aria-label="إخفاء بانر التحدي"
        title="إخفاء"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    </div>;
}
