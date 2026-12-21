// @ts-nocheck
import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { sanitizePlayerConfig } from "@/lib/player-config";
import { verifyAdminRequest } from "@/lib/admin-session";
export const dynamic = "force-dynamic";
var KEY = "player_config";
export async function GET() {
  try {
    var row = await db.siteConfig.findUnique({ where: { key: KEY } });
    if (!row || !row.value) return NextResponse.json({ ok: true, config: null });
    return NextResponse.json({ ok: true, config: sanitizePlayerConfig(JSON.parse(row.value)) });
  } catch (e) {
    return NextResponse.json({ ok: true, config: null });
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
    var config = sanitizePlayerConfig(body && body.config ? body.config : body);
    var value = JSON.stringify(config);
    await safeWrite(function() {
      return db.siteConfig.upsert({
        where: { key: KEY },
        update: { value, updatedAt: /* @__PURE__ */ new Date() },
        create: { key: KEY, value }
      });
    });
    return NextResponse.json({ ok: true, config });
  } catch (error) {
    console.error("player-config save error:", error);
    return NextResponse.json({ ok: false, error: error.message || "Server error" }, { status: 500 });
  }
}
