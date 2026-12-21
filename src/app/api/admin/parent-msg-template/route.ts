// @ts-nocheck
import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { DEFAULT_PARENT_TEMPLATE } from "@/lib/parent-message";
import { verifyAdminRequest } from "@/lib/admin-session";
export const dynamic = "force-dynamic";
var KEY = "parent_msg_template";
export async function GET() {
  try {
    var row = await db.siteConfig.findUnique({ where: { key: KEY } });
    return NextResponse.json({ ok: true, template: row && row.value ? row.value : null, fallback: DEFAULT_PARENT_TEMPLATE });
  } catch (e) {
    return NextResponse.json({ ok: true, template: null, fallback: DEFAULT_PARENT_TEMPLATE });
  }
}
export async function POST(request) {
  /* (و150 التحصين) بوابة الأدمن — العملية دي إدارية: من غير جلسة أدمن حقيقية (كوكي موقّع) مرفوضة فورًا */
  try {
    var _aidAdmin = await verifyAdminRequest();
    if (!_aidAdmin) return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  } catch (_eGate) {
    return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
  }
  try {
    var body = await request.json();
    var template = String(body && body.template || "").trim();
    if (!template) {
      return NextResponse.json({ ok: false, error: "\u0627\u0644\u0642\u0627\u0644\u0628 \u0641\u0627\u0636\u064A" }, { status: 400 });
    }
    if (template.length > 6e3) template = template.slice(0, 6e3);
    await safeWrite(function() {
      return db.siteConfig.upsert({
        where: { key: KEY },
        update: { value: template, updatedAt: /* @__PURE__ */ new Date() },
        create: { key: KEY, value: template }
      });
    });
    return NextResponse.json({ ok: true, template });
  } catch (error) {
    console.error("parent-msg-template save error:", error);
    return NextResponse.json({ ok: false, error: error.message || "Server error" }, { status: 500 });
  }
}
