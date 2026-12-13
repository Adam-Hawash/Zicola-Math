import { NextResponse } from "next/server";
var HSTS = "max-age=31536000";
var CSP_UPGRADE = "upgrade-insecure-requests";
var ADMIN_COOKIE = "mg_admin_sess";
function hasAdmin(request) {
  try {
    return !!(request.cookies.get(ADMIN_COOKIE) && request.cookies.get(ADMIN_COOKIE).value);
  } catch (e) {
    return false;
  }
}
function forbidden() {
  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}
export function proxy(request) {
  var proto = String(request.headers.get("x-forwarded-proto") || "");
  var p = String(request.nextUrl.pathname || "");
  var m = String(request.method || "GET");
  var admin = hasAdmin(request);
  if (!admin) {
    if (p === "/api/users" || p.indexOf("/api/users/") === 0) return forbidden();
    if ((p === "/api/admin" || p.indexOf("/api/admin/") === 0) && p !== "/api/admin/login") return forbidden();
    if (p === "/api/students" && (m === "GET" || m === "HEAD") && !request.nextUrl.searchParams.has("phone")) return forbidden();
    if (p === "/api/students/analytics") return forbidden();
    if (p.indexOf("/api/students/") === 0 && p !== "/api/students/track-login") return forbidden();
    if (p === "/api/video-progress/admin") return forbidden();
    if (p === "/api/video-access/grant") return forbidden();
    if (p === "/api/stats") return forbidden();
    if ((p === "/api/config" || p.indexOf("/api/site-config") === 0) && m !== "GET" && m !== "HEAD") return forbidden();
  }
  if (p === "/api" || p.indexOf("/api/") === 0) {
    var apiRes = NextResponse.next();
    apiRes.headers.set("Cache-Control", "no-store");
    apiRes.headers.set("X-Content-Type-Options", "nosniff");
    apiRes.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    return apiRes;
  }
  if (p.indexOf("/_next/") === 0 || p === "/favicon.ico" || p === "/sw.js" || p === "/manifest.json" || p.indexOf("/images/") === 0 || p.indexOf("/files/") === 0 || p.indexOf("/icons/") === 0) {
    return NextResponse.next();
  }
  if (proto && proto.indexOf("https") === -1 && proto.indexOf("http") !== -1) {
    var url = request.nextUrl.clone();
    url.protocol = "https:";
    var redirect = NextResponse.redirect(url, 308);
    redirect.headers.set("Strict-Transport-Security", HSTS);
    return redirect;
  }
  var response = NextResponse.next();
  response.headers.set("Strict-Transport-Security", HSTS);
  response.headers.set("Content-Security-Policy", CSP_UPGRADE);
  return response;
}
export var config = {
  matcher: ["/api/:path*", "/((?!api|_next/static|_next/image|favicon.ico|sw.js|images|files|icons|manifest).*)"]
};
