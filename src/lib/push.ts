import webpush from "web-push";
import { db } from "@/lib/db";
var VAPID_PUBLIC_KEY = "BIE6J6fRy5AS1lV8sg8uVW3YWrygq5BnkU56J2zdHIbDukKqSiw2c1dY1erHr90zt8Frpun6a-Yey6YBUB7NTb0";
var VAPID_PRIVATE_KEY = "odySJC_hkCWJ-iemRSGbYJKTOIQUSTV6ZrXq7urpIq0";
var VAPID_SUBJECT = "mailto:zicolainmath@platform.com";
var _vapidReady = false;
function ensureVapid() {
  if (_vapidReady) return;
  try {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    _vapidReady = true;
  } catch (e) {
    console.error("[push] setVapidDetails failed:", e);
  }
}
export function getParentPushPublicKey() {
  ensureVapid();
  return VAPID_PUBLIC_KEY;
}
var _ppsTableReady = false;
export async function ensureParentPushTable(force) {
  if (_ppsTableReady && !force) return;
  try {
    await db.$executeRawUnsafe("CREATE TABLE IF NOT EXISTS ParentPushSubscription (id TEXT PRIMARY KEY, parentId TEXT NOT NULL DEFAULT '', endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL DEFAULT '', auth TEXT NOT NULL DEFAULT '', userAgent TEXT NOT NULL DEFAULT '', createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)");
    try {
      await db.$executeRawUnsafe("CREATE INDEX IF NOT EXISTS idx_pps_parent ON ParentPushSubscription(parentId)");
    } catch (e) {
    }
    _ppsTableReady = true;
  } catch (e) {
    console.error("[push] ensure table failed (ignored):", e);
  }
}
export async function saveParentPushSubscription(parentId, sub, userAgent) {
  try {
    await ensureParentPushTable();
    var endpoint = String(sub.endpoint || "");
    if (!parentId || !endpoint) return false;
    var existing = null;
    try {
      existing = await db.parentPushSubscription.findUnique({ where: { endpoint } });
    } catch (e) {
    }
    if (existing && existing.id) {
      await db.parentPushSubscription.update({
        where: { endpoint },
        data: { parentId, p256dh: String(sub.p256dh || ""), auth: String(sub.auth || ""), userAgent: String(userAgent || "").slice(0, 250) }
      });
    } else {
      await db.parentPushSubscription.create({
        data: { parentId, endpoint, p256dh: String(sub.p256dh || ""), auth: String(sub.auth || ""), userAgent: String(userAgent || "").slice(0, 250) }
      });
    }
    return true;
  } catch (e) {
    try {
      await ensureParentPushTable(true);
      await db.parentPushSubscription.create({
        data: { parentId, endpoint: String(sub.endpoint || ""), p256dh: String(sub.p256dh || ""), auth: String(sub.auth || ""), userAgent: String(userAgent || "").slice(0, 250) }
      });
      return true;
    } catch (e2) {
      console.error("[push] save subscription failed (ignored):", e2);
      return false;
    }
  }
}
export async function deleteParentPushSubscription(endpoint) {
  try {
    await ensureParentPushTable();
    await db.parentPushSubscription.deleteMany({ where: { endpoint: String(endpoint || "") } });
  } catch (e) {
    console.error("[push] delete subscription failed (ignored):", e);
  }
}
export async function sendParentPush(parentId, payload) {
  var out = { sent: 0, failed: 0 };
  try {
    if (!parentId) return out;
    await ensureParentPushTable();
    var subs = [];
    try {
      subs = await db.parentPushSubscription.findMany({ where: { parentId: String(parentId) } });
    } catch (e) {
      subs = [];
    }
    if (!subs || !subs.length) return out;
    ensureVapid();
    var body = JSON.stringify(payload || {});
    await Promise.all(subs.map(async function(s) {
      if (!s || !s.endpoint) return;
      try {
        await Promise.race([
          webpush.sendNotification(
            { endpoint: String(s.endpoint), keys: { p256dh: String(s.p256dh || ""), auth: String(s.auth || "") } },
            body,
            { TTL: 86400 }
          ),
          new Promise(function(_, rej) {
            setTimeout(function() {
              rej(new Error("push timeout"));
            }, 8e3);
          })
        ]);
        out.sent++;
      } catch (err) {
        out.failed++;
        var status = err && err.statusCode ? Number(err.statusCode) : 0;
        if (status === 404 || status === 410) {
          try {
            await db.parentPushSubscription.deleteMany({ where: { endpoint: String(s.endpoint) } });
          } catch (eDel) {
          }
        }
        console.error("[push] send failed (ignored): status=" + status + " " + String(err && err.message || err).slice(0, 120));
      }
    }));
  } catch (e) {
    console.error("[push] sendParentPush failed (ignored):", e);
  }
  return out;
}
