import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { AIAssistant } from "@/components/student/AIAssistant";
import { FloatingInstallButton } from "@/components/InstallPwaButton";
import { RecordingGuard } from "@/components/RecordingGuard";
import { DevToolsGuard } from "@/components/DevToolsGuard";
import { DeviceMessages } from "@/components/DeviceMessages";
import { SwSelfHeal } from "@/components/SwSelfHeal";
import { LangBoot } from "@/lib/i18n";
import { GATE_PATCH } from "@/lib/gate";
import { RadixDirection } from "@/components/RadixDirection";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"]
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"]
});
var SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : void 0) || (process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : void 0) || "https://zicola-in-math.vercel.app";
export const dynamic = "force-dynamic";
export var metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Zicola In Math | Mr. Ahmed Shaban",
  description: "\u0645\u0646\u0635\u0629 Zicola In Math \u2014 \u0645\u0633\u062A\u0631 \u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646: \u0645\u0646\u0635\u0629 \u0631\u064A\u0627\u0636\u064A\u0627\u062A \u0645\u062A\u0643\u0627\u0645\u0644\u0629. \u062A\u0628\u0633\u064A\u0637 \u0627\u0644\u0631\u064A\u0627\u0636\u064A\u0627\u062A\u060C \u0648\u0627\u062C\u0628\u0627\u062A \u0623\u0633\u0628\u0648\u0639\u064A\u0629\u060C \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0645\u0646\u062A\u0638\u0645\u0629\u060C \u0648\u0645\u062A\u0627\u0628\u0639\u0629 \u0645\u0633\u062A\u0645\u0631\u0629 \u0644\u0644\u062A\u0642\u062F\u0645.",
  openGraph: {
    title: "Zicola In Math | Mr. Ahmed Shaban",
    description: "\u0645\u0646\u0635\u0629 Zicola In Math \u2014 \u0645\u0633\u062A\u0631 \u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646: \u0645\u0646\u0635\u0629 \u0631\u064A\u0627\u0636\u064A\u0627\u062A \u0645\u062A\u0643\u0627\u0645\u0644\u0629. \u062A\u0628\u0633\u064A\u0637 \u0627\u0644\u0631\u064A\u0627\u0636\u064A\u0627\u062A\u060C \u0648\u0627\u062C\u0628\u0627\u062A \u0623\u0633\u0628\u0648\u0639\u064A\u0629\u060C \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0645\u0646\u062A\u0638\u0645\u0629\u060C \u0648\u0645\u062A\u0627\u0628\u0639\u0629 \u0645\u0633\u062A\u0645\u0631\u0629 \u0644\u0644\u062A\u0642\u062F\u0645.",
    type: "website",
    siteName: "Zicola In Math",
    images: [
      {
        url: "/images/the-scholar-nav.png",
        width: 512,
        height: 512,
        alt: "Zicola In Math \u2014 \u0645\u0633\u062A\u0631 \u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Zicola In Math | Mr. Ahmed Shaban",
    description: "\u0645\u0646\u0635\u0629 Zicola In Math \u2014 \u0645\u0633\u062A\u0631 \u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646: \u0645\u0646\u0635\u0629 \u0631\u064A\u0627\u0636\u064A\u0627\u062A \u0645\u062A\u0643\u0627\u0645\u0644\u0629. \u062A\u0628\u0633\u064A\u0637 \u0627\u0644\u0631\u064A\u0627\u0636\u064A\u0627\u062A\u060C \u0648\u0627\u062C\u0628\u0627\u062A \u0623\u0633\u0628\u0648\u0639\u064A\u0629\u060C \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0645\u0646\u062A\u0638\u0645\u0629\u060C \u0648\u0645\u062A\u0627\u0628\u0639\u0629 \u0645\u0633\u062A\u0645\u0631\u0629 \u0644\u0644\u062A\u0642\u062F\u0645.",
    images: ["/images/the-scholar-nav.png"]
  },
  /* (Z-6) PWA — المنصة تتنصّب كتطبيق من كروم على الموبايل
     باسم المنصة وأيقونة الفافيكون (نفس نمط باقي المنصات) */
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Zicola In Math"
  }
};
export default async function RootLayout({
  children
}) {
  var initialConfig = {};
  try {
    var cfgModule = await import("@/lib/site-config");
    var configs = await cfgModule.getSiteConfigRaw();
    /* (و157) التحصين الأمني الحرج — منقولة من منصة مستر وائل (و151) بالحرف:
       منع أي أسرار من الوصول للمتصفح إطلاقًا — admin_session_secret (سر
       توقيع جلسات الأدمن) وأي مفتاح شكله سر/توكن/باسورد/ويبهوك ما يخرجش
       من السيرفر أبدًا — نفس فلترة الأسرار بتاعة مسارات الـ API */
    var SECRET_CONFIG_KEYS = ["admin_session_secret", "msg_channel", "session_secret", "student_session_secret", "pw_vault_backfill_v1", "admin_session_epoch"];
    var SECRET_KEY_PATTERN = /apikey|secret|token|password|webhook|private|bearer|credential|vapidprivate|pwd|device/i;
    var SYSTEM_KEYS = ["adminsessionsecret", "sessionsecretv1", "studentsessionsecret", "pwdsecurev1", "pwdforcereset", "deviceresetv5", "adminsecretrotatedv1", "adminsecretrotatedv2", "msgchannel", "adminsessionepoch", "pwvaultbackfillv1", "logintablev1", "logintimeoutv1"];
    var JUNK_KEYS = ["id", "isadmin", "role", "name", "totalpoints", "testcheckonly"];
    var layoutIsSecretKey = function(key) {
      var k = String(key || "").toLowerCase().replace(/[\s_-]+/g, "");
      if (SECRET_CONFIG_KEYS.indexOf(String(key || "")) !== -1) return true;
      if (SYSTEM_KEYS.indexOf(k) !== -1) return true;
      if (JUNK_KEYS.indexOf(k) !== -1) return true;
      return SECRET_KEY_PATTERN.test(k);
    };
    for (var cfgKey in configs) {
      if (layoutIsSecretKey(cfgKey)) continue;
      initialConfig[cfgKey] = configs[cfgKey];
    }
  } catch (e) {
  }
  var faviconUrl = initialConfig.favicon_url || "/images/the-scholar-favicon.png";
  if (typeof faviconUrl !== "string" || faviconUrl === "" || faviconUrl.indexOf("logo.svg") !== -1) {
    faviconUrl = "/images/the-scholar-favicon.png";
  }
  var heroPhotoUrl = String(initialConfig.instructor_photo || "/images/the-scholar-full.png");
  return <html lang="en" dir="ltr" translate="no" suppressHydrationWarning>
      <head>
        {
    /* (ص113) منع الترجمة الأوتوماتيكية نهائيًا — سبب حقيقي: الصفحة معلنة lang="en"
       وخيارات الصفوف دايمًا عربي (g.ar) → كروم على موبايل الطالب بيترجم الصفحة
       «إنجليزي → عربي» وبيعيد ترجمة العربي نفسه فبيطلع كلام مكسور
       («مسؤول اريش G4»، «مكافة يابانية s1») — المنصة فيها نظام لغتين جاهز
       فمفيش أي داعي لمترجم كروم أصلاً. translate=no + meta google
       notranslate = حماية مزدوجة (الأولى ستاندرد والتانية خاصة بكروم) */
  }
        <meta name="google" content="notranslate" />
        {
    /* (و64) سكريبت مبكر — الثيم (ليلي/نهاري) واللغة بيتريّكوا قبل أول رسم
       عشان مفيش وميض غلط: الثيم من مفتاح next-themes «theme» والافتراضي ليلي،
       (10-b) اللغة: الافتراضي إنجليزي LTR — بس لو mg_lang محفوظ «ar»
       الاتجاه بيرجع RTL قبل أول رسم عشان العربي مايشوفش وميض */
  }
        <script
    dangerouslySetInnerHTML={{
      __html: "try{var t=localStorage.getItem('theme');var c=(t==='light'?'light':'dark');var el=document.documentElement;el.classList.remove('dark','light');el.classList.add(c);el.style.colorScheme=c;el.setAttribute('translate','no');if(localStorage.getItem('mg_lang')==='ar'){el.lang='ar';el.dir='rtl'}else{el.lang='en';el.dir='ltr'}}catch(e){}"
    }}
  />
        {
    /* Cairo via Google Fonts CDN (avoids Turbopack build error) */
  }
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
    rel="preconnect"
    href="https://fonts.gstatic.com"
    crossOrigin="anonymous"
  />
        <link
    href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap"
    rel="stylesheet"
  />

        {
    /* Favicon — user's custom image, NO Z logo */
  }
        <link rel="icon" href={faviconUrl} />

        {
    /* (Z-6) PWA — تثبيت المنصة كتطبيق: اسمها Zicola In Math
       وأيقونتها رسمة الفافيكون (pwa-icon من نفس الصورة بجودات أعلى)،
       theme-color داكن زي الهيرو، وسپلاش iOS بأيقونة المنصة */
  }
        <meta name="theme-color" content="#0F0D0A" />
        {
    /* (Z-6) سفاري/iOS لسه بيقرا النسخة بـ apple- prefix — Next 16 مش بيطلعها */
  }
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)" href="/splash-1290x2796.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3)" href="/splash-1284x2778.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)" href="/splash-1179x2556.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)" href="/splash-1170x2532.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)" href="/splash-1125x2436.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2)" href="/splash-828x1792.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)" href="/splash-750x1334.png" />

        {
    /* (و98) تحميل صورة المستر يبدأ فورًا مع الـ HTML — مش بعد الهيدريشن */
  }
        <link rel="preload" as="image" href={heroPhotoUrl} fetchPriority="high" />

        {
    /* Inject config server-side for instant client access */
  }
                <script
    dangerouslySetInnerHTML={{
      __html: "(function(){try{var rx=/(?:\\+?20|0)?1[0125][0-9]{8}/g;var clean=function(s){try{return String(s).replace(rx,'01**** ****')}catch(e){return s}};var wrap=function(fn){if(typeof fn!=='function')return fn;return function(){try{var a=Array.prototype.slice.call(arguments||[]);for(var i=0;i<a.length;i++){if(typeof a[i]==='string')a[i]=clean(a[i]);else if(a[i]&&typeof a[i]==='object'){try{a[i]=JSON.parse(clean(JSON.stringify(a[i])))}catch(e2){}}}return fn.apply(console,a)}catch(e3){try{return fn.apply(console,arguments)}catch(e4){}}}};try{console.log=wrap(console.log);console.warn=wrap(console.warn);console.error=wrap(console.error);console.info=wrap(console.info);console.debug=wrap(console.debug)}catch(e5){}}catch(e){}});"
    }}
  />
<script
    dangerouslySetInnerHTML={{
      __html: "window.__INITIAL_CONFIG__=" + JSON.stringify(initialConfig)
    }}
  />
      </head>
      <body
    className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
    style={{ fontFamily: "Cairo, sans-serif" }}
  >
        {/* بوابة العملاء — بتشتغل قبل أي كود تاني: كل نداءات API من
            المنصة بتبعت X-App-Gate، ونداءات الكونسول اليدوية بترجّع
            Forbidden من الـ proxy بطلب المستر الحرفي */}
        <script dangerouslySetInnerHTML={{ __html: GATE_PATCH }} />
        <ThemeProvider><RadixDirection>{children}</RadixDirection></ThemeProvider>
        {
    /* (و64) قراءة اللغة المحفوظة وتطبيقها على <html> */
  }
        <LangBoot />
        {
    /* (و47) المساعد الذكي رجع زي ما كان — المستر طلب رجوعه بنفس المميزات (شيرين بس هي اللي اتشالت) */
  }
        <AIAssistant />
        {
    /* (Z-7) الزرار العايم الثابت «ثبّت التطبيق» — شمال تحت في كل الصفحات (زي Maths-Genius) */
  }
        <FloatingInstallButton />
        {
    /* حماية عامة من التسجيل/التصوير + أدوات المطوّر في كل الصفحات */
  }
        <RecordingGuard />
        {
    /* (ز19) حارس أدوات المطوّر — شاشة سودة + عداد 35 ثانية + مسح الحساب (طلب المستر) */
  }
        <DevToolsGuard />
        {
    /* (2026-و111) رسايل حل الشكاوى للجهاز — أول ما الطالب يفتح المنصة
       من الجهاز اللي بعت منه الشكوى تظهرله رسالة الأدمن بالحل */
  }
        <DeviceMessages />
        {
    /* (و153) الشفاء الذاتي للـ Service Worker */
  }
        <SwSelfHeal />
        <Toaster />
        {
    /* Toaster بتاع sonner — كل رسائل التنبيه في المنصة بتستخدمه (toast من sonner) */
  }
        <SonnerToaster position="top-center" richColors closeButton expand={false} />
        {
    /* (2026-Z32) تسجيل Service Worker من أول تحميل — من غيره كروم مش بيعتبر
       المنصة قابلة للتثبيت (زرار «التطبيق» بيطلع تعليمات يدوية بدل نافذة
       التثبيت الرسمية) وكمان تفعيل إشعارات ولي الأمر كان بيفشل أول زيارة */
  }
        <script
    dangerouslySetInnerHTML={{
      __html: "try{if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}}catch(e){}"
    }}
  />
      </body>
    </html>;
}
