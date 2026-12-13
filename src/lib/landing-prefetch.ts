// @ts-nocheck
import { fetchWithRetry } from "@/lib/fetch-with-retry";
var cache = {};
export function prefetchLanding(url) {
  if (!cache[url]) {
    cache[url] = fetchWithRetry(url).then(function(r) {
      return r.json();
    }).catch(function() {
      delete cache[url];
      return null;
    });
  }
  return cache[url];
}
export function takeLanding(url) {
  var p = cache[url] || null;
  if (p) delete cache[url];
  return p;
}
