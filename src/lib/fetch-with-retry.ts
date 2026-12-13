export async function fetchWithRetry(url, init, attempts = 3) {
  var lastErr = null;
  for (var attempt = 0; attempt < attempts; attempt++) {
    try {
      if (attempt > 0) {
        await new Promise(function(r) {
          setTimeout(r, 350 * attempt);
        });
      }
      var res = await fetch(url, init);
      if (res && res.status >= 500 && res.status <= 599 && attempt < attempts - 1) {
        lastErr = new Error("HTTP " + res.status);
        continue;
      }
      return res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("\u0641\u0634\u0644 \u0627\u0644\u0646\u062F\u0627\u0621 \u0628\u0639\u062F " + attempts + " \u0645\u062D\u0627\u0648\u0644\u0627\u062A");
}
