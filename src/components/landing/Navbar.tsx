"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { InstallPwaButton } from "@/components/InstallPwaButton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppStore } from "@/stores/app-store";
import {
  LogOut,
  UserPlus,
  LogIn,
  Menu,
  X,
  Loader2,
  LayoutDashboard,
  Shield,
  Youtube,
  Shapes,
  CalendarClock
} from "lucide-react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/platform-toggles";
import { useLangStore, pickConfig } from "@/lib/i18n";
function LangPillToggle() {
  var lang = useLangStore(function(s) {
    return s.lang;
  });
  var setLang = useLangStore(function(s) {
    return s.setLang;
  });
  return <div
    className="inline-flex items-center rounded-full border border-border bg-muted/60 p-0.5 text-[11px] font-bold"
    role="group"
    aria-label="Language / اللغة"
  >
      <button
    type="button"
    onClick={function() {
      setLang("en");
    }}
    aria-pressed={lang === "en"}
    className={"rounded-full px-2.5 py-1 transition-colors cursor-pointer " + (lang === "en" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
  >
        EN
      </button>
      <button
    type="button"
    onClick={function() {
      setLang("ar");
    }}
    aria-pressed={lang === "ar"}
    className={"rounded-full px-2.5 py-1 transition-colors cursor-pointer " + (lang === "ar" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
  >
        عربي
      </button>
    </div>;
}
export function Navbar() {
  const [mobileMenu, setMobileMenu] = useState(false);
  var lang = useLangStore(function(s) {
    return s.lang;
  });
  const {
    currentView,
    setView,
    showAdminLogin,
    setShowAdminLogin,
    currentStudent,
    currentAdmin,
    isAdminLoggedIn,
    setCurrentAdmin,
    setAdminLoggedIn,
    logout,
    siteConfig
  } = useAppStore();
  const cfg = siteConfig;
  const instructorPhoto = cfg.navbar_photo || cfg.instructor_photo || "";
  const youtubeLink = cfg.social_youtube || "";
  const navName = pickConfig(cfg, "navbar_brand", lang, "Zicola In Math", "Zicola In Math");
  const isAuthenticated = !!currentStudent || isAdminLoggedIn;
  const isAuthPage = currentView === "auth-login" || currentView === "auth-register";
  const handleLogout = () => {
    /* (و152) مسح كوكي جلسة الطالب الموقعة مع الخروج — الأجهزة المشتركة ما تفضلش شايفة الجلسة */
    try {
      fetch("/api/student-session/logout", { method: "POST" }).catch(function() {});
    } catch (eSess) {}
    logout();
    setMobileMenu(false);
    toast.success("\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C \u0628\u0646\u062C\u0627\u062D");
  };
  const handleGoHome = () => {
    if (currentAdmin && isAdminLoggedIn) return;
    setView("landing");
    setMobileMenu(false);
  };
  const handleLoginClick = () => {
    setView("auth-login");
    setMobileMenu(false);
  };
  const handleRegisterClick = () => {
    setView("auth-register");
    setMobileMenu(false);
  };
  return <>
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
        {
    /* (و43) توقيع المطور فوق النافبار — نص عادي من غير قلب ولا ألوان ولا أيقونات */
  }
        {currentView === "landing" && <div className="w-full border-b border-border/50 bg-background/95">
            <a
    href={cfg.hero_developer_url || "https://prime-developer-portfolio-11.vercel.app"}
    target="_blank"
    rel="noopener noreferrer"
    title="Developer Portfolio"
    className="flex items-center justify-center py-2 text-[13px] font-medium md:text-[15px] text-muted-foreground hover:text-foreground hover:underline underline-offset-2 transition-colors"
  >
              <span dir="ltr">
                {
    /* (10-b) توقيع المطور الرسمي «Adam Hawash» (من غير h) بطلب صاحب المنصة */
  }
                {cfg.footer_made_by_label || "Developed by Adam Hawash"}
              </span>
            </a>
          </div>}
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          {
    /* Brand - Right side (RTL start) — shrink-0 عشان الصورة ما تتضغطش */
  }
          <button
    onClick={handleGoHome}
    className="flex items-center gap-2 transition-opacity hover:opacity-80 cursor-pointer shrink-0"
  >
            {instructorPhoto ? <img
    src={instructorPhoto}
    alt="Zicola In Math"
    width={36}
    height={36}
    loading="eager"
    className="h-9 w-9 rounded-xl object-cover border border-primary/40 shadow-sm"
  /> : <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <span className="text-xs font-bold">ZM</span>
              </div>}
            <div className="hidden sm:block">
              {
    /* Zicola In Math — بالإنجليزي في الاتجاهين (و72) */
  }
              <h1 dir="ltr" className="text-sm font-bold leading-tight text-foreground whitespace-nowrap">
                {navName}
              </h1>
            </div>
          </button>

          {
    /* Desktop Nav */
  }
          <nav className="hidden md:flex items-center gap-2">
            {
    /* (و70) زرار أوائل الطلبة اتشال من الديسك توب بطلب المستر (حاجات الطلاب) */
  }
            {
    /* Geometry Laws — قوانين الهندسة (طلب المستر: حاجة اسمها بالانجليزي جنب الرئيسية) */
  }
            <a
    href="/geometry-laws"
    title="Geometry Laws — all geometry laws: areas, perimeters and volumes"
    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-sm font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
  >
              <Shapes className="h-4 w-4" />
              Geometry Laws
            </a>
            {
    /* (Z-7) زرار «التطبيق» في الرئيسية — زي Maths-Genius: ظاهر دايمًا في الديسكتوب لكل الحالات */
  }
            <InstallPwaButton variant="outline" size="sm" className="min-h-[44px] rounded-xl" />
            {
    /* (و43) مواعيد السنتر اتشالت من النافبار الديسك توب بطلب المستر —
      بتفضل في قايمة الموبايل وصفحة /schedule شغالة زي ما هي */
  }
            {currentStudent ? <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">
                  Welcome,{" "}
                  <span className="font-semibold text-foreground">
                    {currentStudent.name}
                  </span>
                </span>
                <Button
    variant="outline"
    size="sm"
    className="min-h-[44px]"
    onClick={handleLogout}
  >
                  <LogOut className="h-4 w-4 ml-1" />
                  Logout
                </Button>
              </div> : isAdminLoggedIn && currentAdmin ? <div className="flex items-center gap-3">
                <Button
    variant="ghost"
    size="sm"
    className="min-h-[44px] text-foreground"
    onClick={() => setView("admin-dashboard")}
  >
                  <LayoutDashboard className="h-4 w-4 ml-1" />
                  Dashboard
                </Button>
                <Button
    variant="outline"
    size="sm"
    className="min-h-[44px]"
    onClick={handleLogout}
  >
                  <LogOut className="h-4 w-4 ml-1" />
                  Logout
                </Button>
              </div> : <>
                <Button
    variant="outline"
    size="sm"
    className="min-h-[44px] bg-card border-border hover:bg-muted text-foreground rounded-xl transition-all duration-200"
    onClick={handleLoginClick}
  >
                  <LogIn className="h-4 w-4 ml-1" />
                  Login
                </Button>
                <Button
    size="sm"
    className="min-h-[44px] bg-[#0F3D3E] hover:bg-[#0a2e2f] dark:bg-[#1e3a5f] dark:hover:bg-[#16294a] text-white rounded-xl transition-all duration-200 shadow-sm"
    onClick={handleRegisterClick}
  >
                  <UserPlus className="h-4 w-4 ml-1" />
                  Sign Up
                </Button>
              </>}
          </nav>

          {
    /* YouTube + Theme Toggle + Mobile Menu Button */
  }
          <div className="flex items-center gap-2">
            {
    /* (و70) زرار الأوائل في الموبايل اتشال بطلب المستر */
  }
            {
    /* Geometry Laws — ظاهر على طول في الموبايل فوق من غير فتح القائمة
       (طلب المستر: «عاوزه يبقى باين في الموبايل»)
       (2026-و29) طلب المستر: الأيقونة لوحدها مش كفاية — اكتبوا Geometry جنبها */
  }
            <a
    href="/geometry-laws"
    title="Geometry Laws"
    aria-label="Geometry Laws"
    className="md:hidden flex items-center gap-1 min-h-[36px] px-2 rounded-lg text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition-colors"
  >
              <Shapes className="h-4 w-4" />
              <span dir="ltr" className="text-[11px] font-bold">Geometry</span>
            </a>
            {youtubeLink && <a
    href={youtubeLink}
    target="_blank"
    rel="noopener noreferrer"
    className="hidden sm:flex items-center justify-center min-h-[44px] min-w-[44px] text-muted-foreground hover:text-red-500 transition-colors"
    title="YouTube"
  >
                <Youtube className="h-4 w-4" />
              </a>}

            <ThemeToggle />

            {
    /* Mobile Hamburger */
  }
            <Button
    variant="ghost"
    size="icon"
    className="md:hidden h-9 w-9 min-h-[36px] min-w-[36px]"
    onClick={() => setMobileMenu(!mobileMenu)}
    aria-label={mobileMenu ? "Close menu" : "Open menu"}
  >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            {
    /* (2-c) سويتش اللغة الحبة — آخر عنصر في الصف (أقصى الطرف):
       باين دايمًا على الموبايل والديسكتوب في كل الحالات (زائر/طالب/أدمن)
       من غير فتح القايمة — والتعريف نفسه فوق زي ما هو */
  }
            <LangPillToggle />
          </div>
        </div>

        {
    /* Mobile Menu */
  }
        {mobileMenu && <div className="md:hidden border-t bg-background/95 backdrop-blur-md px-4 py-3 space-y-2">
            {
    /* (و70) أوائل الطلبة اتشال من قايمة الموبايل بطلب المستر */
  }
            {
    /* (2-c) YouTube — أول عنصر في قايمة الموبايل (اتخفى من صف النافبار
       على الموبايل عشان الـoverflow، فاتنقل هنا مكانه) */
  }
            {youtubeLink && <a
    href={youtubeLink}
    target="_blank"
    rel="noopener noreferrer"
    onClick={() => setMobileMenu(false)}
    className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border border-border bg-muted/40 text-foreground font-bold text-sm"
  >
                <Youtube className="h-4 w-4" />
                YouTube
              </a>}
            {
    /* Geometry Laws — قوانين الهندسة (ظاهر للكل: زائر/طالب/أدمن) */
  }
            <a
    href="/geometry-laws"
    onClick={() => setMobileMenu(false)}
    className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-bold text-sm"
  >
              <Shapes className="h-4 w-4" />
              Geometry Laws
            </a>
            {
    /* (و35) مواعيد السنتر في قايمة الموبايل */
  }
            <a
    href="/schedule"
    onClick={() => setMobileMenu(false)}
    className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border border-border bg-muted/40 text-foreground font-bold text-sm"
  >
              <CalendarClock className="h-4 w-4" />
              Center Schedule
            </a>
            {
    /* (Z-7) زر تثبيت المنصة كتطبيق على الموبايل — PWA */
  }
            <div className="flex [&_button]:w-full [&_button]:justify-center [&_button]:min-h-[44px]">
              <InstallPwaButton variant="outline" />
            </div>
            {currentStudent ? <>
                <p className="text-sm text-muted-foreground py-2">
                  Welcome,{" "}
                  <span className="font-semibold text-foreground">
                    {currentStudent.name}
                  </span>
                </p>
                <Button
    variant="outline"
    size="sm"
    className="w-full min-h-[44px]"
    onClick={handleLogout}
  >
                  <LogOut className="h-4 w-4 ml-1" />
                  Logout
                </Button>
              </> : isAdminLoggedIn && currentAdmin ? <>
                <Button
    variant="ghost"
    size="sm"
    className="w-full min-h-[44px] justify-start text-foreground"
    onClick={() => {
      setView("admin-dashboard");
      setMobileMenu(false);
    }}
  >
                  <LayoutDashboard className="h-4 w-4 ml-2" />
                  Dashboard
                </Button>
                <Button
    variant="outline"
    size="sm"
    className="w-full min-h-[44px]"
    onClick={handleLogout}
  >
                  <LogOut className="h-4 w-4 ml-1" />
                  Logout
                </Button>
              </> : <>
                <Button
    variant="outline"
    size="sm"
    className="w-full min-h-[44px] bg-card border-border hover:bg-muted text-foreground rounded-xl transition-all duration-200"
    onClick={handleLoginClick}
  >
                  <LogIn className="h-4 w-4 ml-1" />
                  Login
                </Button>
                <Button
    size="sm"
    className="w-full min-h-[44px] bg-[#0F3D3E] hover:bg-[#0a2e2f] dark:bg-[#1e3a5f] dark:hover:bg-[#16294a] text-white rounded-xl transition-all duration-200 shadow-sm"
    onClick={handleRegisterClick}
  >
                  <UserPlus className="h-4 w-4 ml-1" />
                  Sign Up
                </Button>
              </>}
          </div>}
      </header>

      {
    /* (2026-و29) دايلوج أوائل الطلبة — أول 3 طلاب */
  }
      {
    /* (و70) دايلوج أوائل الطلبة اتشال بالكامل بطلب المستر (حاجات الطلاب) */
  }

      {
    /* Admin Login Dialog - Hidden Entry Point */
  }
      <AdminLoginDialog />
    </>;
}
function AdminLoginDialog() {
  const {
    showAdminLogin,
    setShowAdminLogin,
    setCurrentAdmin,
    setAdminLoggedIn,
    setView
  } = useAppStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const handleLogin = async () => {
    if (!email || !password) {
      toast.error("\u0627\u0644\u0631\u062C\u0627\u0621 \u0625\u062F\u062E\u0627\u0644 \u0627\u0644\u0628\u0631\u064A\u062F \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631");
      return;
    }
    if (loading) return;
    setLoading(true);
    setStatusMsg("\u062C\u0627\u0631\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0633\u064A\u0631\u0641\u0631...");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3e4);
    try {
      setStatusMsg("\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A...");
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        signal: controller.signal
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg("\u062C\u0627\u0631\u064A \u062A\u062D\u0645\u064A\u0644 \u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645...");
        setCurrentAdmin(data.admin);
        setAdminLoggedIn(true);
        setShowAdminLogin(false);
        setView("admin-dashboard");
        toast.success("\u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643 \u0641\u064A \u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645");
      } else {
        toast.error(data.error || "\u062E\u0637\u0623 \u0641\u064A \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644");
      }
    } catch (err) {
      if (err.name === "AbortError") {
        toast.error("\u0627\u0646\u062A\u0647\u062A \u0645\u0647\u0644\u0629 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u2014 \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649");
      } else {
        toast.error("\u062D\u062F\u062B \u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
      }
    } finally {
      clearTimeout(timeout);
      setLoading(false);
      setStatusMsg("");
    }
  };
  return <Dialog open={showAdminLogin} onOpenChange={(open) => {
    if (!loading) setShowAdminLogin(open);
  }}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-lg">
            <Shield className="h-5 w-5 text-primary" />
            دخول المشرفين
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          {/* (و150 التحصين) حقول دخول الأدمن داخل فورم صحيح — تحذير كروم */}
          <form noValidate autoComplete="on" onSubmit={function(e) { e.preventDefault(); }}>
          <div className="space-y-2">
            <Label htmlFor="admin-dialog-email" className="text-foreground">
              اسم المستخدم أو البريد الإلكتروني
            </Label>
            <Input
    id="admin-dialog-email"
    type="text"
    placeholder="اسم المستخدم أو البريد الإلكتروني"
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    onKeyDown={(e) => e.key === "Enter" && !loading && handleLogin()}
    dir="ltr"
    className="min-h-[44px]"
    disabled={loading}
    autoComplete="username"
  />
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-dialog-password" className="text-foreground">
              كلمة المرور
            </Label>
            <Input
    id="admin-dialog-password"
    type="password"
    placeholder="كلمة المرور"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    onKeyDown={(e) => e.key === "Enter" && !loading && handleLogin()}
    dir="ltr"
    className="min-h-[44px]"
    disabled={loading}
    autoComplete="current-password"
  />
          </div>
          {statusMsg && <p className="text-xs text-center text-muted-foreground animate-pulse">{statusMsg}</p>}
          <Button
    className="w-full min-h-[44px] font-semibold"
    onClick={handleLogin}
    disabled={loading}
  >
            {loading ? <>
                <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                جاري تسجيل الدخول...
              </> : "\u062F\u062E\u0648\u0644 \u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0643\u0645"}
          </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>;
}
