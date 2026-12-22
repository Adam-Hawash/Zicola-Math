"use client";

/* ============================================================
   (و156) حاجز الأخطاء على مستوى التطبيق
   ------------------------------------------------------------
   المشكلة المُثبتة: مفيش error.tsx في src/app، فأي استثناء جافاسكريبت
   واحد جوه أي كومبوننت بيطلّع صفحة Next المدمجة «This page couldn't
   load / Reload to try again, or go back.» وبتقفل المنصة كلها للمستر.
   الحاجز ده بيمسك الخطأ، بيسيب المنصة شغالة، وبيوري نص الخطأ الحقيقي
   عشان يتشخص في ثانية — وبيعيد المحاولة تلقائيًا مرة واحدة لو السبب
   تحميل chunk قديم بعد نشر (أشهر سبب لكسر لوحة الأدمن لحظة فتحها).
   ============================================================ */

import { useEffect, useState } from "react";

export default function AppErrorBoundary({ error, reset }) {
  var message = "";
  try {
    message = String((error && (error.message || error.toString())) || "Unknown error");
  } catch (eM) {
    message = "Unknown error";
  }
  var isChunkError = /chunk|dynamically imported module|importing a module script failed|loading css chunk/i.test(message);

  var stackState = useState("");
  var stack = stackState[0];
  var setStack = stackState[1];

  useEffect(function () {
    try {
      console.error("[app-error]", message, error && error.stack);
    } catch (eC) {}
  }, [message]);

  /* تحميل chunk قديم بعد نشر: إعادة تحميل واحدة تلقائيًا (بحد زمني
     عشان ما يحصلش لوب لو الفشل مستمر) */
  useEffect(function () {
    if (!isChunkError) return;
    try {
      var KEY = "mg_chunk_retry_at";
      var last = Number(sessionStorage.getItem(KEY) || 0);
      if (Date.now() - last > 20000) {
        sessionStorage.setItem(KEY, String(Date.now()));
        window.location.reload();
      }
    } catch (eR) {}
  }, [isChunkError]);

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center px-4 py-10 bg-background text-foreground">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 text-right">
        <h1 className="text-lg font-bold mb-2">حصل خطأ في الصفحة دي</h1>
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          الصفحة وقفت بسبب خطأ في الكود نفسه، مش بسبب النت. جرّب «إعادة المحاولة» الأول،
          ولو رجع تاني ابعت النص اللي تحت للمطور.
        </p>
        <pre dir="ltr" className="text-[11px] leading-5 bg-muted/40 border border-border rounded-lg p-3 mb-4 whitespace-pre-wrap break-words max-h-40 overflow-auto">
          {message}
        </pre>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={function () { try { reset(); } catch (e) {} }}
            className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold"
          >
            إعادة المحاولة
          </button>
          <button
            type="button"
            onClick={function () { try { window.location.reload(); } catch (e) {} }}
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold"
          >
            تحديث الصفحة
          </button>
          <button
            type="button"
            onClick={function () {
              try {
                var text = message + "\n" + (error && error.stack ? error.stack : "");
                navigator.clipboard.writeText(text).then(function () {
                  setStack("تم نسخ النص");
                }).catch(function () {
                  setStack(text);
                });
              } catch (e) {
                setStack(message);
              }
            }}
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold"
          >
            نسخ تفاصيل الخطأ
          </button>
        </div>
        {stack ? (
          <pre dir="ltr" className="mt-4 text-[11px] leading-5 bg-muted/40 border border-border rounded-lg p-3 whitespace-pre-wrap break-words max-h-40 overflow-auto">
            {stack}
          </pre>
        ) : null}
      </div>
    </div>
  );
}
