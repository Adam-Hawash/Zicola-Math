// @ts-nocheck
import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-session";
export const dynamic = "force-dynamic";
var KEY = "msg_channel";
function maskSecret(v) {
  var s = String(v || "");
  if (!s) return "";
  if (s.length <= 4) return "\u2022\u2022\u2022\u2022";
  return "\u2022\u2022\u2022\u2022\u2022\u2022" + s.slice(-3);
}
function readChannel(raw) {
  var c = raw && typeof raw === "object" ? raw : {};
  return {
    channel: c.channel === "sms" || c.channel === "waapi" ? c.channel : "manual",
    provider: String(c.provider || "").slice(0, 60),
    apiUrl: String(c.apiUrl || "").slice(0, 400),
    apiKey: String(c.apiKey || "").slice(0, 300),
    username: String(c.username || "").slice(0, 120),
    password: String(c.password || "").slice(0, 200),
    sender: String(c.sender || "").slice(0, 60)
  };
}
export async function GET() {
  try {
    var row = await db.siteConfig.findUnique({ where: { key: KEY } });
    if (!row || !row.value) return NextResponse.json({ ok: true, channel: readChannel(null), hasSecrets: false });
    var saved = readChannel(JSON.parse(row.value));
    var hasSecrets = !!(saved.apiKey || saved.password);
    return NextResponse.json({
      ok: true,
      hasSecrets,
      channel: {
        channel: saved.channel,
        provider: saved.provider,
        apiUrl: saved.apiUrl,
        username: saved.username,
        sender: saved.sender,
        apiKey: maskSecret(saved.apiKey),
        password: maskSecret(saved.password)
      }
    });
  } catch (e) {
    return NextResponse.json({ ok: true, channel: readChannel(null), hasSecrets: false });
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
    var cfg = readChannel(body);
    if (cfg.apiKey.indexOf("\u2022\u2022\u2022\u2022") === 0 || cfg.password.indexOf("\u2022\u2022\u2022\u2022") === 0) {
      var old = await db.siteConfig.findUnique({ where: { key: KEY } });
      if (old && old.value) {
        var savedOld = readChannel(JSON.parse(old.value));
        if (cfg.apiKey.indexOf("\u2022\u2022\u2022\u2022") === 0) cfg.apiKey = savedOld.apiKey;
        if (cfg.password.indexOf("\u2022\u2022\u2022\u2022") === 0) cfg.password = savedOld.password;
      }
    }
    var value = JSON.stringify(cfg);
    await safeWrite(function() {
      return db.siteConfig.upsert({
        where: { key: KEY },
        update: { value, updatedAt: /* @__PURE__ */ new Date() },
        create: { key: KEY, value }
      });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("msg-channel save error:", error);
    return NextResponse.json({ ok: false, error: error.message || "Server error" }, { status: 500 });
  }
}
