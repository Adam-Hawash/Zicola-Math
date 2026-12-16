import crypto from "crypto";
import { db } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-session";

/* سر توقيع توكنات الفيديو — بقى من متغير البيئة VIDEO_TOKEN_SECRET لو
   متضبط، وإلا بيتولّد عشوائي قوي (32 bytes) ويتخزن في قاعدة البيانات
   (siteConfig) — مفيش أي سر مكتوب في الكود (الكود عمومي على GitHub).
   أول مرة بعد النشر بيتم دوران السر: التوكنات القديمة (عمرها ساعتين
   كحد أقصى) بتقع والمستخدم يظبط نفسه بتحديث الصفحة — تأثير لحظي فقط. */

var _videoSecretCache = "";
var _videoSecretChecked = false;

export async function getVideoTokenSecret() {
  if (_videoSecretChecked && _videoSecretCache) return _videoSecretCache;
  var envSecret = String(process.env.VIDEO_TOKEN_SECRET || "");
  if (envSecret.length >= 32) {
    _videoSecretCache = envSecret;
    _videoSecretChecked = true;
    return envSecret;
  }
  try {
    var row = null;
    try {
      row = await db.siteConfig.findUnique({ where: { key: "video_token_secret" } });
    } catch (e0) {}
    if (row && row.value && String(row.value).length >= 32) {
      _videoSecretCache = String(row.value);
      _videoSecretChecked = true;
      return _videoSecretCache;
    }
    var rnd = crypto.randomBytes(32).toString("hex");
    try {
      await db.siteConfig.upsert({
        where: { key: "video_token_secret" },
        update: { value: rnd },
        create: { key: "video_token_secret", value: rnd },
      });
      _videoSecretCache = rnd;
    } catch (e1) {
      try {
        var row2 = await db.siteConfig.findUnique({ where: { key: "video_token_secret" } });
        if (row2 && row2.value) _videoSecretCache = String(row2.value);
        else _videoSecretCache = rnd;
      } catch (e2) {
        _videoSecretCache = rnd;
      }
    }
  } catch (e) {
    _videoSecretCache = crypto.randomBytes(32).toString("hex");
  }
  _videoSecretChecked = true;
  return _videoSecretCache;
}

export async function signVideoToken(mediaId, requesterId, ttlSeconds = 60 * 60 * 2) {
  const secret = await getVideoTokenSecret();
  const payload = { f: mediaId, s: requesterId, exp: Date.now() + ttlSeconds * 1e3 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return body + "." + sig;
}
export async function verifyVideoToken(token, mediaId, requesterId) {
  if (!token) return false;
  const parts = String(token).split(".");
  if (parts.length !== 2) return false;
  const [body, sig] = parts;
  const secret = await getVideoTokenSecret();
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  if (sig.length !== expected.length) return false;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    return payload.f === mediaId && payload.s === requesterId && payload.exp > Date.now();
  } catch {
    return false;
  }
}
export function getYouTubeId(url) {
  if (!url) return null;
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/|live\/))([\w-]{11})/);
  return m ? m[1] : null;
}
export function mediaIdFromPath(filePath) {
  const m = String(filePath || "").match(/\/api\/files\/([\w-]+)/);
  return m ? m[1] : "";
}
export async function isAdmin(adminId) {
  if (!adminId) return false;
  try {
    const a = await db.admin.findUnique({ where: { id: String(adminId) } });
    if (!a) return false;
    const sess = await verifyAdminRequest(String(adminId));
    return Boolean(sess);
  } catch {
    return false;
  }
}
var _ticketTableReady = false;
export async function ensurePlayTicketTable(force = false) {
  if (_ticketTableReady && !force) return;
  try {
    await db.$executeRawUnsafe(
      'CREATE TABLE IF NOT EXISTS PlayTicket (id TEXT PRIMARY KEY, videoId TEXT NOT NULL, studentId TEXT DEFAULT "", createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, expiresAt DATETIME NOT NULL, consumed INTEGER NOT NULL DEFAULT 0)'
    );
    _ticketTableReady = true;
  } catch (e) {
    console.error("ensurePlayTicketTable error:", e);
  }
}
var _videoTableReady = false;
export async function ensureVideoTable(force = false) {
  if (_videoTableReady && !force) return;
  try {
    await db.$queryRawUnsafe(
      "SELECT id, title, url, filePath, fileType, thumbnail, price, groupKey, orderIndex, durationSec, sortIndex, grade FROM Video LIMIT 1"
    );
    _videoTableReady = true;
    return;
  } catch (eProbe) {
  }
  try {
    await db.$executeRawUnsafe(
      'CREATE TABLE IF NOT EXISTS Video (id TEXT PRIMARY KEY, title TEXT NOT NULL, url TEXT DEFAULT "", filePath TEXT DEFAULT "", fileType TEXT DEFAULT "", thumbnail TEXT DEFAULT "", grade TEXT NOT NULL, price REAL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)'
    );
    var cols = [
      ["url", "TEXT", "DEFAULT ''"],
      ["filePath", "TEXT", "DEFAULT ''"],
      ["fileType", "TEXT", "DEFAULT ''"],
      ["thumbnail", "TEXT", "DEFAULT ''"],
      ["price", "REAL", "DEFAULT 0"],
      /* (و104) درس بفيديوهات متعددة — نفس groupKey = نفس الدرس وorderIndex = الترتيب */
      ["groupKey", "TEXT", "DEFAULT ''"],
      ["orderIndex", "INTEGER", "DEFAULT 0"],
      // (2026-د) مدة الفيديو بالثواني — بادج ⏱ على كروت الفيديوهات
      ["durationSec", "INTEGER", "DEFAULT 0"],
      // (2026-ص) ترتيب الدروس اليدوي — المستر يرتب ب▲▼ من لوحة التحكم
      ["sortIndex", "INTEGER", "DEFAULT 0"]
    ];
    for (var i = 0; i < cols.length; i++) {
      try {
        await db.$executeRawUnsafe("ALTER TABLE Video ADD COLUMN " + cols[i][0] + " " + cols[i][1] + " " + cols[i][2]);
      } catch (eCol) {
      }
    }
    _videoTableReady = true;
  } catch (e) {
    console.error("ensureVideoTable error:", e);
  }
}
export async function getStudentAnyStatus(studentId) {
  if (!studentId) return null;
  try {
    return await db.student.findUnique({ where: { id: String(studentId) } });
  } catch {
    return null;
  }
}
export async function getActiveStudent(studentId) {
  const s = await getStudentAnyStatus(studentId);
  return s && (s.status === "approved" || s.status === "paid" || s.status === "active") ? s : null;
}
export async function computePlayback(videoId, studentId) {
  const video = await db.video.findUnique({ where: { id: videoId } });
  if (!video) return { ok: false, code: 404, reason: "\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" };
  const isFree = !video.price || Number(video.price) <= 0;
  if (isFree) return { ok: true, code: 200, reason: "free", video };
  if (!studentId) return { ok: false, code: 401, reason: "\u0633\u062C\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u0623\u0648\u0644" };
  const student = await getActiveStudent(studentId);
  if (!student) return { ok: false, code: 401, reason: "\u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0645\u0641\u0639\u0644" };
  try {
    const access = await db.videoAccess.findUnique({
      where: { videoId_studentId: { videoId, studentId } }
    });
    if (access) return { ok: true, code: 200, reason: "granted", video };
    const payment = await db.payment.findFirst({
      where: { studentId, videoId, status: "approved" }
    });
    if (payment) return { ok: true, code: 200, reason: "paid", video };
  } catch {
  }
  return { ok: false, code: 402, reason: "\u0645\u062D\u062A\u0627\u062C \u062A\u0633\u062F\u064A\u062F \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u062F\u0647 \u0627\u0644\u0623\u0648\u0644" };
}
export const SEQ_UNLOCK_RATIO = 0.97;
/* (وN18) فتح كل الفيديوهات بطلب المستر الحرفي: «الفيديوهات بتاعت الطلاب
   احنا عاملينها ان كل طالب لازم يشوف الفيديو الأول، أول فيديو وبعد كده
   تاني فيديو عشان كله يتفتح له — لا، انا عاوز كل الفيديوهات تبقى مفتوحة —
   الطالب اللي لسه داخل المنصة عادي ممكن يشوف الفيديو الأخير، مش لازم
   يشوف الفيديو الأول والتاني والتالت» — البوابة التتابعية اتلغت نهائيًا
   من السيرفر: الدالة بترجّع مسموح دايمًا لحد ما تشيل المستر إلغاءها.
   التقدم والاستمرارية لسه بيتسجلوا زي ما هما، بس مش شرط لفتح أي فيديو —
   والجداول الزمنية (هيفتح بعد الحصة) وإخفاء الدروس لسه شغالة زي ما هي. */
export async function checkSequentialUnlock(videoId, studentId) {
  return { ok: true };
}
export function safeThumb(video) {
  if (video.thumbnail) return video.thumbnail;
  if (getYouTubeId(video.url || "")) return "/api/video-thumb/" + video.id;
  return "";
}
