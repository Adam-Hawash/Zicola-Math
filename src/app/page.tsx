"use client";
import { useAppStore } from "@/stores/app-store";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import dynamic from "next/dynamic";
import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { PlatformLoader } from "@/components/PlatformLoader";
import { Reveal } from "@/components/landing/Reveal";
import { DailyInfoToast } from "@/components/student/DailyInfoToast";
import { prefetchLanding } from "@/lib/landing-prefetch";
import { fetchWithRetry } from "@/lib/fetch-with-retry";
const StudentPendingView = dynamic(() => import("@/components/landing/StudentPendingView").then((m) => ({ default: m.default || m.StudentPendingView })), { ssr: false });
const StudentPaymentView = dynamic(() => import("@/components/landing/StudentPaymentView").then((m) => ({ default: m.default || m.StudentPaymentView })), { ssr: false });
const LoginView = dynamic(() => import("@/components/landing/AuthPages").then((m) => ({ default: m.LoginView })), { ssr: false });
const RegisterView = dynamic(() => import("@/components/landing/AuthPages").then((m) => ({ default: m.RegisterView })), { ssr: false });
const HeroSection = dynamic(() => import("@/components/landing/HeroSection"), {
  loading: () => <div className="min-h-[70vh] bg-background" />
});
const FeaturesGuideSection = dynamic(() => import("@/components/landing/FeaturesGuideSection"), {
  loading: () => <div className="h-20" />
});
const FeaturesSection = dynamic(() => import("@/components/landing/FeaturesSection").then(function(m) {
  return { default: m.FeaturesSection };
}), {
  loading: () => <div className="h-20" />
});
const GradesSection = dynamic(() => import("@/components/landing/GradesSection").then(function(m) {
  return { default: m.GradesSection };
}), {
  loading: () => <div className="h-20" />
});
const GallerySection = dynamic(() => import("@/components/landing/GallerySection"), {
  loading: () => <div className="h-20" />
});
const IntroVideoSection = dynamic(() => import("@/components/landing/IntroVideoSection"), {
  loading: () => <div className="h-20" />
});
const TeacherVideoSection = dynamic(() => import("@/components/landing/TeacherVideoSection"), {
  loading: () => <div className="h-20" />
});
const ChallengesSection = dynamic(() => import("@/components/landing/ChallengesSection"), {
  loading: () => <div className="h-20" />
});
const LessonsSection = dynamic(() => import("@/components/landing/LessonsSection"), {
  loading: () => <div className="h-20" />,
  ssr: false
});
const WhatsAppButton = dynamic(() => import("@/components/landing/WhatsAppButton").then((m) => ({ default: m.WhatsAppButton })), {
  ssr: false
});
const FloatingLoginButton = dynamic(() => import("@/components/landing/FloatingLoginButton").then(function(m) {
  return { default: m.FloatingLoginButton };
}), {
  ssr: false
});
const VideoProtection = dynamic(() => import("@/components/landing/VideoProtection").then((m) => ({ default: m.VideoProtection })), {
  ssr: false
});
const StudentPortal = dynamic(() => import("@/components/student/StudentPortal").then((m) => ({ default: m.default || m.StudentPortal })), {
  /* (ر8) ssr:false — البورتات شاشات ما بعد الدخول (مفيش SEO) — من غيرها
     كود البورتات كله بيتلفّ في باندل السيرفر/الـ Worker بتاع كلاود فلير
     وبيضخّمه فوق حد الخطة المجانية (3MB مضغوط) */
  ssr: false,
  loading: () => <div className="flex items-center justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>
});
const ParentPortal = dynamic(() => import("@/components/parent/ParentPortal").then((m) => ({ default: m.ParentPortal })), {
  /* (ر8) ssr:false — نفس سبب StudentPortal فوق */
  ssr: false,
  loading: () => <div className="flex items-center justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>
});
const ParentLoginView = dynamic(() => import("@/components/parent/ParentAuthPages").then((m) => ({ default: m.ParentLoginView })), {
  /* (ر8) ssr:false — نفس سبب StudentPortal فوق */
  ssr: false,
  loading: () => <div className="flex items-center justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>
});
const ParentRegisterView = dynamic(() => import("@/components/parent/ParentAuthPages").then((m) => ({ default: m.ParentRegisterView })), {
  /* (ر8) ssr:false — نفس سبب StudentPortal فوق */
  ssr: false,
  loading: () => <div className="flex items-center justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>
});
/* (و156) تحميل لوحة الأدمن: لو الـ chunk فشل (نسخة قديمة محفوظة في
   المتصفح بعد نشر جديد) بنعمل إعادة تحميل واحدة تلقائيًا — وبعدها بنرمي
   الخطأ للحاجز في src/app/error.tsx اللي بيعرض النص بدل ما المنصة تقع */
function importAdminDashboard() {
  return import("@/components/admin/AdminDashboard").then(function(m) {
    return { default: m.default || m.AdminDashboard };
  }).catch(function(e) {
    try {
      var KEY = "mg_admin_chunk_retry_at";
      var last = Number(sessionStorage.getItem(KEY) || 0);
      if (Date.now() - last > 2e4) {
        sessionStorage.setItem(KEY, String(Date.now()));
        window.location.reload();
      }
    } catch (e2) {
    }
    throw e;
  });
}
const AdminDashboard = dynamic(importAdminDashboard, {
  /* (ر8) ssr:false — لوحة الأدمن أضخم كومبوننت في المنصة — من غيرها
     كودها كله بيتلفّ في باندل السيرفر وبيضخّم الـ Worker فوق حد الخطة المجانية */
  ssr: false,
  loading: () => <div className="flex items-center justify-center py-20"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>
});
var MIN_LOADING_MS = 600;
var MAX_LOADING_MS = 3e3;
/* (و150 التحصين) بوابة الأدمن على العميل — ضد استغلال الكونسول: أي حد
   يفتح لوحة الأدمن من Fiber/Zustand أو الكونسول من غير جلسة أدمن حقيقية
   موقّعة (كوكي) بيتصرف فورًا: النداء /api/admin/whoami بيفشل فبنمسح
   بيانات الأدمن الوهمية من الحالة وlocalStorage ونرجّع اللاندينغ */
function AdminGate() {
  const [gateOk, setGateOk] = useState(false);
  const [gateDone, setGateDone] = useState(false);
  useEffect(() => {
    var dead = false;
    fetch("/api/admin/whoami", { cache: "no-store" }).then(function(r) {
      if (dead) return;
      if (r.ok) {
        setGateOk(true);
      } else {
        setGateDone(true);
        try {
          localStorage.removeItem("mg_admin");
          localStorage.removeItem("mg_admin_community_seen");
        } catch (e0) {}
        try {
          useAppStore.getState().logout();
        } catch (e1) {}
        /* (و152) رسالة واضحة بدل الهدوء المبهم — الجلسة القديمة اتبطلت
           بعد تدوير السر، والدخول من جديد بيفتح اللوحة فورًا */
        try {
          toast.error("انتهت جلسة الأدمن — سجّل دخول من جديد", { duration: 6000 });
        } catch (eT) {}
      }
    }).catch(function() {
      if (!dead) setGateDone(true);
    });
    return function() { dead = true; };
  }, []);
  if (gateOk) return <AdminDashboard />;
  if (gateDone) return null;
  return <div className="flex items-center justify-center py-20" aria-busy="true"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
}
export default function HomePage() {
  var store = useAppStore();
  var currentView = store.currentView || "landing";
  var setGalleryImages = store.setGalleryImages || function() {
  };
  var siteConfig = store.siteConfig || {};
  var configLoaded = store.configLoaded;
  var setSiteConfig = store.setSiteConfig;
  var setConfigLoaded = store.setConfigLoaded;
  var setStats = store.setStats;
  var preloadPhoto = function(url) {
    try {
      var u = String(url || "");
      if (!u || typeof window === "undefined") return;
      var im = new Image();
      im.src = u;
    } catch (e) {
    }
  };
  const [appReady, setAppReady] = useState(false);
  const startTimeRef = useRef(Date.now());
  useEffect(function() {
    try {
      prefetchLanding("/api/videos?pageSize=50");
    } catch (ePV) {
    }
    try {
      prefetchLanding("/api/challenges/active");
    } catch (ePC) {
    }
    try {
      import("@/components/landing/HeroSection");
    } catch (ePH) {
    }
    try {
      var ic = typeof window !== "undefined" && window.__INITIAL_CONFIG__ || {};
      preloadPhoto(ic.instructor_photo);
      preloadPhoto(ic.navbar_photo);
    } catch (eIc) {
    }
    try {
      var h = String(window.location.hash || "").replace("#", "");
      if (h === "parent-login") {
        var par = store.currentParent;
        store.setView && store.setView(par && par.id ? "parent-portal" : "parent-login");
        if (window.history && window.history.replaceState) window.history.replaceState(null, "", window.location.pathname);
      }
    } catch (eHash) {
    }
    try {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function() {
        });
        navigator.serviceWorker.addEventListener("message", function(ev) {
          var d = ev && ev.data ? ev.data : null;
          if (!d || d.type !== "parent-notification-click") return;
          try {
            var st = store;
            if (st.currentParent && st.currentParent.id) st.setView && st.setView("parent-portal");
            else st.setView && st.setView("parent-login");
          } catch (eSwp) {
          }
        });
      }
    } catch (eSw) {
    }
    var dataReady = false;
    var minTimerDone = false;
    var minTimer = setTimeout(function() {
      minTimerDone = true;
      if (dataReady) setAppReady(true);
    }, MIN_LOADING_MS);
    var maxTimer = setTimeout(function() {
      setAppReady(true);
    }, MAX_LOADING_MS);
    Promise.all([
      fetchWithRetry("/api/config").then(function(r) {
        return r.json();
      }).catch(function() {
        return {};
      }),
      fetchWithRetry("/api/gallery").then(function(r) {
        return r.json();
      }).catch(function() {
        return {};
      }),
      fetchWithRetry("/api/stats").then(function(r) {
        return r.json();
      }).catch(function() {
        return {};
      })
    ]).then(function(results) {
      var cfg = results[0];
      var gal = results[1];
      var sta = results[2];
      if (cfg && cfg.error && cfg.defaults) {
        cfg = cfg.defaults;
      }
      if (cfg && !configLoaded) {
        setSiteConfig(cfg);
        setConfigLoaded(true);
      }
      try {
        preloadPhoto(cfg.instructor_photo);
        preloadPhoto(cfg.navbar_photo);
      } catch (ePc) {
      }
      if (gal && gal.images) {
        setGalleryImages(gal.images);
      }
      if (sta && sta.totalStudents !== void 0) {
        setStats(sta);
      }
      dataReady = true;
      if (minTimerDone) {
        clearTimeout(maxTimer);
        setAppReady(true);
      }
    });
    return function() {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, []);
  const showFooter = currentView === "landing";
  const showWhatsApp = currentView === "landing" || currentView === "auth-login" || currentView === "auth-register";
  if (!appReady) {
    return <PlatformLoader variant="full" />;
  }
  return <div className="min-h-screen flex flex-col">
      <VideoProtection />
      <Navbar />

      {
    /* (ر22) معلومة/حكمة اليوم بطلب المستر — عامة للكل على الصفحة الرئيسية
       جنب الهيرو سيكشن حتى اللي مش مسجلين، وبتفضل ثابتة معاه حتى بعد تسجيل
       الدخول — وبتتقفل بس لما يدوس على الـ X — من غير أي وقت خالص */
  }
      {currentView !== "admin-dashboard" && <DailyInfoToast />}

      {currentView === "landing" && <main className="flex-1">
          <HeroSection />
          {
    /* (و111-b) تأثير «لما بنزل الحاجات بتتكون» — كل قسم بيظهر بتلاشي وصعود (نفس منصة صبري) — من غير الهيرو */
  }
          <Reveal><IntroVideoSection /></Reveal>
          <Reveal><FeaturesGuideSection /></Reveal>
          <Reveal><FeaturesSection /></Reveal>
          <Reveal><GradesSection /></Reveal>
          {
    /* (2026-و29) أفضل 3 طلاب بقوا في النافبار (زرار أوائل الطلبة) بدل الرئيسية
       (و70) زرار أوائل الطلبة اتشال من النافبار بطلب المستر (حاجات الطلاب) */
  }
          <Reveal><LessonsSection /></Reveal>
          <Reveal><ChallengesSection /></Reveal>
          {
    /* (Z-5) فيديو تعريف المستر — فوق قسم المعرض بالظبط بطلب المستر */
  }
          <Reveal><TeacherVideoSection /></Reveal>
          <Reveal><GallerySection /></Reveal>
        </main>}

      {currentView === "auth-login" && <main className="flex-1">
          <LoginView />
        </main>}

      {currentView === "auth-register" && <main className="flex-1">
          <RegisterView />
        </main>}

      {currentView === "student-pending" && <StudentPendingView />}
      {currentView === "student-portal" && <StudentPortal />}
      {currentView === "student-payment" && <StudentPaymentView />}
      {currentView === "admin-dashboard" && <AdminGate />}

      {
    /* (2026-و37) شاشات ولي الأمر */
  }
      {currentView === "parent-login" && <main className="flex-1">
          <ParentLoginView />
        </main>}
      {currentView === "parent-register" && <main className="flex-1">
          <ParentRegisterView />
        </main>}
      {currentView === "parent-portal" && <ParentPortal />}

      {showFooter && <Footer />}
      {showWhatsApp && <WhatsAppButton />}
      {showWhatsApp && <FloatingLoginButton />}
    </div>;
}
