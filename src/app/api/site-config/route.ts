// @ts-nocheck
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-session";
import { rateLimitRequest, clientIp } from "@/lib/rate-limit";
import { invalidateSiteConfigCache } from "@/lib/site-config";
var SECRET_KEY_PATTERN = /apikey|secret|token|password|webhook|private|bearer|credential|vapidprivate/i;
export async function GET() {
  try {
    /* التحصين v2: مفاتيح الأسرار (سر جلسة الأدمن، مفاتيح API...) عمرها ما تخرج
       في response عام — كان ممكن يفتح باب تزوير جلسة الأدمن */
    const configs = await db.siteConfig.findMany({ orderBy: { updatedAt: "desc" } });
    var safe = [];
    for (var i = 0; i < configs.length; i++) {
      if (SECRET_KEY_PATTERN.test(String(configs[i].key || ""))) continue;
      safe.push({ key: configs[i].key, value: configs[i].value, updatedAt: configs[i].updatedAt });
    }
    return NextResponse.json(safe);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch configs" }, { status: 500 });
  }
}
export async function PUT(request) {
  try {
    /* التحصين v2: كتابة إعدادات الحماية — للأدمن بس + 10/دقيقة */
    var scBlocked = rateLimitRequest(request, { key: "site-config-w:ip:" + clientIp(request), limit: 10, message: "طلبات كتابة كتيرة أوي — استنى دقيقة" });
    if (scBlocked) return scBlocked;
    const { key, value } = await request.json();
    if (typeof key !== "string" || key.length === 0 || key.length > 120) {
      return NextResponse.json({ error: "\u0645\u0641\u062A\u0627\u062D \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" }, { status: 400 });
    }
    if (key === "session_secret" || key === "admin_session_secret") {
      return NextResponse.json({ error: "\u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0645\u064A" }, { status: 403 });
    }
    if (!await verifyAdminRequest()) {
      return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
    }
    const updated = await db.siteConfig.upsert({
      where: { key },
      update: { value, updatedAt: /* @__PURE__ */ new Date() },
      create: { key, value }
    });
    invalidateSiteConfigCache();
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update config" }, { status: 500 });
  }
}
export async function POST(request) {
  try {
    /* التحصين v2: نفس حماية PUT — للأدمن بس + 10/دقيقة */
    var scBlocked2 = rateLimitRequest(request, { key: "site-config-w:ip:" + clientIp(request), limit: 10, message: "طلبات كتابة كتيرة أوي — استنى دقيقة" });
    if (scBlocked2) return scBlocked2;
    const { key, value } = await request.json();
    if (typeof key !== "string" || key.length === 0 || key.length > 120) {
      return NextResponse.json({ error: "\u0645\u0641\u062A\u0627\u062D \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" }, { status: 400 });
    }
    if (key === "session_secret" || key === "admin_session_secret") {
      return NextResponse.json({ error: "\u0645\u0641\u062A\u0627\u062D \u0645\u062D\u0645\u064A" }, { status: 403 });
    }
    if (!await verifyAdminRequest()) {
      return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D" }, { status: 401 });
    }
    const created = await db.siteConfig.create({ data: { key, value } });
    invalidateSiteConfigCache();
    return NextResponse.json(created);
  } catch (error) {
    return NextResponse.json({ error: "Failed to create config" }, { status: 500 });
  }
}
