// @ts-nocheck
import { db } from "@/lib/db";
var TTL_MS = 30 * 1e3;
var cache = { map: null, at: 0 };
async function loadFromDb() {
  var configs = await db.siteConfig.findMany();
  var map = {};
  for (var i = 0; i < configs.length; i++) {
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
