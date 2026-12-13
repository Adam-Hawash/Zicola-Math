// @ts-nocheck
var bundleCache = null;
export function buildPortalUrls(grade, studentId) {
  var g = encodeURIComponent(String(grade || ""));
  var sid = String(studentId || "");
  return [
    /* (2026-ص5) studentId في رابط الفيديوهات — عشان السيرفر يفرق الطالب عن
       الزائر: الطالب يشوف الحصص البرايفت بتاعته (تاب «برايفت»)، والزائر
       الحقيقي (من غير studentId) بيفضل من غير البرايفت خالص */
    "/api/videos?grade=" + g + "&pageSize=100&studentId=" + encodeURIComponent(sid),
    "/api/homework?grade=" + g + "&pageSize=50&studentId=" + encodeURIComponent(sid),
    "/api/exams?grade=" + g + "&pageSize=50&studentId=" + encodeURIComponent(sid),
    "/api/announcements?grade=" + g + "&pageSize=10",
    "/api/exam-results?studentId=" + sid,
    "/api/activities?studentId=" + sid + "&action=watched_video&pageSize=200",
    "/api/payments?studentId=" + sid + "&status=approved&pageSize=200",
    "/api/video-access?studentId=" + sid,
    "/api/video-progress?studentId=" + sid,
    "/api/homework-results?studentId=" + sid
  ];
}
export function fetchPortalBundle(grade, studentId) {
  var key = String(grade || "") + "|" + String(studentId || "");
  if (bundleCache && bundleCache.key === key) return bundleCache.promise;
  var urls = buildPortalUrls(grade, studentId);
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
export function fetchPortalBundleOnce(grade, studentId) {
  var urls = buildPortalUrls(grade, studentId);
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
export function startPortalBundle(grade, studentId) {
  try {
    fetchPortalBundle(grade, studentId);
  } catch (e) {
  }
}
export function takePortalBundle(grade, studentId) {
  var key = String(grade || "") + "|" + String(studentId || "");
  if (bundleCache && bundleCache.key === key) {
    var p = bundleCache.promise;
    bundleCache = null;
    return p;
  }
  return null;
}
