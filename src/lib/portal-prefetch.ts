// @ts-nocheck
var bundleCache = null;
/* التحصين v3 (الملكية): روابط بيانات الطالب الخاصة بقت محتاجة رقم
   التليفون مع الطلب عشان السيرفر يأكد الملكية — الرقم بيتحدد من
   المتصل (بوابة الدخول أو البورتال) ويتبعت مع كل الروابط الحساسة */
export function buildPortalUrls(grade, studentId, phone) {
  var g = encodeURIComponent(String(grade || ""));
  var sid = String(studentId || "");
  var ph = encodeURIComponent(String(phone || ""));
  return [
    /* (2026-ص5) studentId في رابط الفيديوهات — عشان السيرفر يفرق الطالب عن
       الزائر: الطالب يشوف الحصص البرايفت بتاعته (تاب «برايفت»)، والزائر
       الحقيقي (من غير studentId) بيفضل من غير البرايفت خالص */
    "/api/videos?grade=" + g + "&pageSize=100&studentId=" + encodeURIComponent(sid),
    "/api/homework?grade=" + g + "&pageSize=50&studentId=" + encodeURIComponent(sid),
    "/api/exams?grade=" + g + "&pageSize=50&studentId=" + encodeURIComponent(sid),
    "/api/announcements?grade=" + g + "&pageSize=10",
    "/api/exam-results?studentId=" + sid + "&phone=" + ph,
    "/api/activities?studentId=" + sid + "&action=watched_video&pageSize=200&phone=" + ph,
    "/api/payments?studentId=" + sid + "&phone=" + ph + "&status=approved&pageSize=200",
    "/api/video-access?studentId=" + sid + "&phone=" + ph,
    "/api/video-progress?studentId=" + sid + "&phone=" + ph,
    "/api/homework-results?studentId=" + sid + "&phone=" + ph
  ];
}
export function fetchPortalBundle(grade, studentId, phone) {
  var key = String(grade || "") + "|" + String(studentId || "") + "|" + String(phone || "");
  if (bundleCache && bundleCache.key === key) return bundleCache.promise;
  var urls = buildPortalUrls(grade, studentId, phone);
  var promise = Promise.all([
    fetch(urls[0]).then(function(r) {
      return r.json();
    }),
    fetch(urls[1]).then(function(r) {
      return r.json();
    }),
    fetch(urls[2]).then(function(r) {
      return r.json();
    }),
    fetch(urls[3]).then(function(r) {
      return r.json();
    }),
    fetch(urls[4]).then(function(r) {
      return r.ok ? r.json() : { results: [], _fetchFailed: true };
    }).catch(function() {
      return { results: [], _fetchFailed: true };
    }),
    fetch(urls[5]).then(function(r) {
      return r.json();
    }),
    fetch(urls[6]).then(function(r) {
      return r.json();
    }),
    fetch(urls[7]).then(function(r) {
      return r.json();
    }).catch(function() {
      return { accesses: [] };
    }),
    fetch(urls[8]).then(function(r) {
      return r.json();
    }).catch(function() {
      return { progress: [] };
    }),
    fetch(urls[9]).then(function(r) {
      return r.json();
    }).catch(function() {
      return { results: [] };
    })
  ]).catch(function() {
    return [{}, {}, {}, {}, { results: [], _fetchFailed: true }, {}, {}, { accesses: [] }, { progress: [] }, { results: [] }];
  });
  bundleCache = { key, promise };
  return promise;
}
export function fetchPortalBundleOnce(grade, studentId, phone) {
  var urls = buildPortalUrls(grade, studentId, phone);
  return Promise.all([
    fetch(urls[0]).then(function(r) {
      return r.json();
    }),
    fetch(urls[1]).then(function(r) {
      return r.json();
    }),
    fetch(urls[2]).then(function(r) {
      return r.json();
    }),
    fetch(urls[3]).then(function(r) {
      return r.json();
    }),
    fetch(urls[4]).then(function(r) {
      return r.ok ? r.json() : { results: [], _fetchFailed: true };
    }).catch(function() {
      return { results: [], _fetchFailed: true };
    }),
    fetch(urls[5]).then(function(r) {
      return r.json();
    }),
    fetch(urls[6]).then(function(r) {
      return r.json();
    }),
    fetch(urls[7]).then(function(r) {
      return r.json();
    }).catch(function() {
      return { accesses: [] };
    }),
    fetch(urls[8]).then(function(r) {
      return r.json();
    }).catch(function() {
      return { progress: [] };
    }),
    fetch(urls[9]).then(function(r) {
      return r.json();
    }).catch(function() {
      return { results: [] };
    })
  ]).catch(function() {
    return [{}, {}, {}, {}, { results: [], _fetchFailed: true }, {}, {}, { accesses: [] }, { progress: [] }, { results: [] }];
  });
}
export function startPortalBundle(grade, studentId, phone) {
  try {
    fetchPortalBundle(grade, studentId, phone);
  } catch (e) {
  }
}
export function takePortalBundle(grade, studentId, phone) {
  var key = String(grade || "") + "|" + String(studentId || "") + "|" + String(phone || "");
  if (bundleCache && bundleCache.key === key) {
    var p = bundleCache.promise;
    bundleCache = null;
    return p;
  }
  return null;
}
