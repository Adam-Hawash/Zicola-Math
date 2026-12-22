// @ts-nocheck
import { db } from "@/lib/db";
var TTL_MS = 30 * 1e3;
var cache = { map: null, at: 0 };
/* (و151) التحصين الأمني الحرج: أي سر/توكن/باسورد/ويبهوك في إعدادات المنصة
   عمره ما يخرج من السيرفر — الفاحص اكتشف إن admin_session_secret (سر توقيع
   جلسات الأدمن) كان بيتسرّل للصفحات عبر window.__INITIAL_CONFIG__ — الفلتر
   هنا على المصدر يقطع الطريق على أي استهلاك للإعدادات في العميل */
var SECRET_CONFIG_KEYS_Z = ["admin_session_secret", "msg_channel", "session_secret"];
var SECRET_KEY_PATTERN_Z = /apikey|secret|token|password|webhook|private|bearer|credential|vapidprivate|pwd|device/i;
var SYSTEM_KEYS_Z = ["adminsessionsecret", "sessionsecretv1", "pwdsecurev1", "pwdforcereset", "deviceresetv5", "adminsecretrotatedv1", "adminsecretrotatedv2", "msgchannel"];
var JUNK_KEYS_Z = ["id", "isadmin", "role", "name", "totalpoints", "testcheckonly"];
function isSecretKeyZ(key) {
  var k = String(key || "").toLowerCase().replace(/[\s_-]+/g, "");
  if (SECRET_CONFIG_KEYS_Z.indexOf(String(key || "")) !== -1) return true;
  if (SYSTEM_KEYS_Z.indexOf(k) !== -1) return true;
  if (JUNK_KEYS_Z.indexOf(k) !== -1) return true;
  return SECRET_KEY_PATTERN_Z.test(k);
}
async function loadFromDb() {
  var configs = await db.siteConfig.findMany();
  var map = {};
  for (var i = 0; i < configs.length; i++) {
    if (isSecretKeyZ(configs[i].key)) continue;
    map[configs[i].key] = configs[i].value;
  }
  return map;
}
export async function getSiteConfigRaw() {
  var now = Date.now();
  if (cache.map && now - cache.at < TTL_MS) return cache.map;
  var map = await loadFromDb();
  cache = { map, at: Date.now() };
  return map;
}
export function invalidateSiteConfigCache() {
  cache = { map: null, at: 0 };
}
