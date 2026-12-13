// @ts-nocheck
export var GEMINI_MODELS = ["gemini-3.6-flash", "gemini-flash-latest"];
export var GEMINI_GRADING_MODELS = ["gemini-3.6-pro", "gemini-pro-latest"];
import { db } from "@/lib/db";
var _dbCacheReady = false;
var _cachedWorkingModel = "";
var _cachedModelsJson = "";
async function cacheGet(key) {
  try {
    var rows = await db.$queryRawUnsafe("SELECT value FROM AiModelCache WHERE key = ? LIMIT 1", key);
    if (rows && rows.length > 0) return String(rows[0].value || "") || null;
    return null;
  } catch (e) {
    return null;
  }
}
async function cacheSet(key, value) {
  try {
    await db.$executeRawUnsafe(
      "INSERT INTO AiModelCache (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      key,
      value
    );
  } catch (e) {
  }
}
async function ensureModelCache() {
  if (_dbCacheReady) return;
  try {
    await db.$executeRawUnsafe("CREATE TABLE IF NOT EXISTS AiModelCache (key TEXT PRIMARY KEY, value TEXT)");
    var wm = await cacheGet("working_model");
    if (wm) _cachedWorkingModel = wm;
    var mj = await cacheGet("models_json");
    if (mj) _cachedModelsJson = mj;
  } catch (e) {
  } finally {
    _dbCacheReady = true;
  }
}
var GEMINI_BASE = (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
const QUOTA_HINT = "\u062D\u062F \u0644\u0645\u0641\u0627\u062A\u064A\u062D Gemini \u062E\u0644\u0635 (429) \u2014 \u0644\u0648 \u0627\u0644\u0645\u0646\u0635\u0629 \u0631\u062C\u0639\u062A \u0627\u0634\u062A\u063A\u0644\u062A \u0628\u0639\u062F \u0627\u0633\u062A\u0646\u0627\u062F\u0629 \u0642\u0635\u064A\u0631\u0629 \u0623\u0648 \u0631\u064A\u0644\u0648\u062F \u0641\u062F\u0647 \u062D\u062F \u0627\u0644\u062F\u0642\u064A\u0642\u0629 \u0648\u0628\u064A\u0631\u0648\u062D \u0644\u0648\u062D\u062F\u0647\u060C \u0648\u0644\u0648 \u0641\u0636\u0644\u062A \u0648\u0627\u0642\u0641\u0629 \u0644\u0622\u062E\u0631 \u0627\u0644\u064A\u0648\u0645 \u0641\u062F\u0647 \u0627\u0644\u062D\u062F \u0627\u0644\u064A\u0648\u0645\u064A \u0648\u0627\u0644\u062D\u0644: \u0636\u064A\u0641 \u0645\u0641\u0627\u062A\u064A\u062D \u062A\u0627\u0646\u064A\u0629 (\u0645\u0646 \u062D\u0633\u0627\u0628\u0627\u062A Google \u0645\u062E\u062A\u0644\u0641\u0629 \u2014 \u0643\u0644 \u0645\u0641\u062A\u0627\u062D \u0628\u064A\u0627\u062E\u062F \u062D\u0635\u0629 \u0645\u0633\u062A\u0642\u0644\u0629) \u0641\u064A \u0644\u0648\u062D\u0629 \u0643\u0644\u0627\u0648\u062F \u0641\u0644\u064A\u0631 \u2192 Workers & Pages \u2192 zicola-math \u2192 Settings \u2192 Variables and Secrets \u2192 \u0639\u062F\u0651\u0644 GEMINI_API_KEYS (\u0645\u0641\u0635\u0648\u0644\u0629 \u0628\u0641\u0648\u0627\u0635\u0644) \u0648\u0627\u0639\u0645\u0644 Redeploy\u060C \u0623\u0648 \u0641\u0639\u0651\u0644 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0646 Google AI Studio.";
const LOCATION_HINT = "Google \u0631\u0641\u0636 \u0627\u0644\u0637\u0644\u0628 \u0644\u0623\u0646 \u0645\u0648\u0642\u0639 \u0633\u064A\u0631\u0641\u0631 \u0627\u0644\u0634\u0628\u0643\u0629 \u0645\u0634 \u0645\u0646 \u0627\u0644\u0645\u0646\u0627\u0637\u0642 \u0627\u0644\u0645\u062F\u0639\u0648\u0645\u0629 (User location is not supported) \u2014 \u062F\u0647 \u0628\u064A\u062D\u0635\u0644 \u0645\u0646 \u0645\u0646\u0627\u0637\u0642 \u0645\u0639\u064A\u0646\u0629 \u0628\u0633 \u0648\u0628\u064A\u062E\u062A\u0644\u0641 \u0645\u0646 \u0637\u0644\u0628 \u0644\u0637\u0644\u0628 \u062D\u0633\u0628 \u0623\u0642\u0631\u0628 \u0646\u0642\u0637\u0629 \u0643\u0644\u0627\u0648\u062F \u0641\u0644\u064A\u0631. \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A \u0628\u0639\u062F \u0634\u0648\u064A\u0629 \u2014 \u0648\u0627\u0644\u062D\u0644 \u0627\u0644\u062C\u0630\u0631\u064A: \u062A\u0648\u062C\u064A\u0647 \u0637\u0644\u0628\u0627\u062A Gemini \u0639\u0644\u0649 \u0628\u0631\u0648\u0643\u0633\u064A \u0641\u064A \u0645\u0646\u0637\u0642\u0629 \u0645\u062F\u0639\u0648\u0645\u0629 \u0639\u0628\u0631 \u0645\u062A\u063A\u064A\u0631 GEMINI_BASE_URL \u0641\u064A \u0646\u0641\u0633 \u0645\u0643\u0627\u0646 \u0627\u0644\u0645\u062A\u063A\u064A\u0631\u0627\u062A \u0628\u0643\u0644\u0627\u0648\u062F \u0641\u0644\u064A\u0631.";
export function getGeminiApiKeys() {
  var keys = [];
  var multi = process.env.GEMINI_API_KEYS || "";
  var single = process.env.GEMINI_API_KEY || "";
  if (multi.trim()) {
    var parts = multi.split(/[,،;\n\r\t]+/);
    for (var i = 0; i < parts.length; i++) {
      var k = parts[i].replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
      if (k) keys.push(k);
    }
  }
  if (single.trim()) keys.push(single.replace(/[\u200B-\u200D\uFEFF]/g, "").trim());
  var seen = {};
  var unique = [];
  for (var j = 0; j < keys.length; j++) {
    if (!seen[keys[j]]) {
      seen[keys[j]] = true;
      unique.push(keys[j]);
    }
  }
  return unique;
}
export function hasGeminiKey() {
  return getGeminiApiKeys().length > 0;
}
function isAuthKey(key) {
  return typeof key === "string" && key.indexOf("AQ.") === 0;
}
function partsToInteractionBlocks(parts) {
  var out = [];
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i] || {};
    if (p.text) out.push({ type: "text", text: String(p.text) });
    else if (p.inlineData || p.inline_data) {
      var il = p.inlineData || p.inline_data;
      out.push({ type: "image", mime_type: il.mimeType || il.mime_type || "image/png", data: il.data });
    }
  }
  if (out.length === 0) out.push({ type: "text", text: " " });
  return out;
}
function extractInteractionText(data) {
  var text = "";
  try {
    var steps = data.steps || [];
    for (var i = 0; i < steps.length; i++) {
      if (steps[i].type && steps[i].type !== "model_output") continue;
      var blocks = steps[i].content || [];
      for (var j = 0; j < blocks.length; j++) {
        if (blocks[j].type === "text" && blocks[j].text) text += blocks[j].text;
      }
    }
  } catch (e) {
  }
  return text.trim();
}
async function attemptInteractions(model, apiKey, parts, generationConfig, timeoutMs, thinkingMode) {
  var controller = new AbortController();
  var timeoutHandle = setTimeout(function() {
    controller.abort();
  }, timeoutMs);
  try {
    var gc = {};
    if (generationConfig) {
      if (generationConfig.maxOutputTokens) gc.max_output_tokens = generationConfig.maxOutputTokens;
      if (generationConfig.temperature != null) gc.temperature = generationConfig.temperature;
    }
    if (thinkingMode === "low") gc.thinking_level = "low";
    else if (thinkingMode === "off") gc.thinking_level = "minimal";
    var body = {
      model,
      input: partsToInteractionBlocks(parts),
      generation_config: gc,
      store: false,
      stream: false
    };
    var res = await fetch(GEMINI_BASE + "/v1beta/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    var errBody = "";
    if (!res.ok) {
      try {
        errBody = await res.text();
      } catch (e) {
      }
      var quotaDayInter = res.status === 429 && /per\s?day/i.test(errBody);
      return { ok: false, error: "interactions/" + model + ": " + res.status + " " + (errBody || "").substring(0, 250), status: res.status, quotaDay: quotaDayInter };
    }
    var data = await res.json();
    var text = extractInteractionText(data);
    if (text) return { ok: true, text, model };
    return { ok: false, error: "interactions/" + model + ": response had no text", status: 200 };
  } catch (e) {
    var msg = e && e.name === "AbortError" ? "timeout after " + timeoutMs + "ms" : e && e.message || "network error";
    return { ok: false, error: "interactions/" + model + ": " + msg };
  } finally {
    clearTimeout(timeoutHandle);
  }
}
function isAuthKeyPathError(status, errBody) {
  if (status === 401) return true;
  if (status === 400 && (errBody.indexOf("ACCESS_TOKEN_TYPE_UNSUPPORTED") >= 0 || errBody.indexOf("API key not valid") >= 0)) return true;
  return false;
}
var discoveredModels = [];
var discoveredAt = 0;
function rankScore(modelId) {
  var m = modelId.toLowerCase();
  if (m === "gemini-3.6-flash") return 100;
  if (m.indexOf("3.6") >= 0 && m.indexOf("flash") >= 0) return 95;
  if (m.indexOf("3.6") >= 0 && m.indexOf("lite") >= 0) return 92;
  if (m.indexOf("3.6") >= 0) return 90;
  if (m === "gemini-flash-latest") return 85;
  if (m === "gemini-flash-lite-latest") return 82;
  if (m === "gemini-pro-latest") return 80;
  if (m.indexOf("gemini-3") === 0 && m.indexOf("flash") >= 0) return 75;
  if (m.indexOf("gemini-3") === 0 && m.indexOf("lite") >= 0) return 72;
  if (m.indexOf("gemini-3") === 0) return 70;
  if (m.indexOf("2.5") >= 0 && m.indexOf("flash") >= 0 && m.indexOf("lite") < 0) return 65;
  if (m.indexOf("2.5") >= 0 && m.indexOf("flash") >= 0) return 62;
  if (m.indexOf("2.5") >= 0) return 60;
  if (m.indexOf("flash") >= 0) return 50;
  if (m.indexOf("pro") >= 0) return 40;
  return 10;
}
function rankModels(list) {
  return list.slice().sort(function(a, b) {
    var diff = rankScore(b) - rankScore(a);
    if (diff !== 0) return diff;
    return a.localeCompare(b, void 0, { numeric: true }) || a.length - b.length;
  });
}
async function discoverModels() {
  var keys = getGeminiApiKeys();
  if (keys.length === 0) return [];
  var now = Date.now();
  if (discoveredModels.length > 0 && now - discoveredAt < 10 * 60 * 1e3) return discoveredModels;
  var found = [];
  for (var i = 0; i < keys.length && found.length === 0; i++) {
    try {
      var controller = new AbortController();
      var to = setTimeout(function() {
        controller.abort();
      }, 8e3);
      var res = await fetch(GEMINI_BASE + "/v1beta/models?pageSize=200", {
        method: "GET",
        headers: { "x-goog-api-key": keys[i] },
        signal: controller.signal
      });
      clearTimeout(to);
      if (!res.ok) continue;
      var data = await res.json();
      var models = data && data.models || [];
      for (var mi = 0; mi < models.length; mi++) {
        var mm = models[mi];
        var name = (mm.name || "").replace(/^models\//, "");
        var methods = mm.supportedGenerationMethods || [];
        if (!name || name.indexOf("gemini") !== 0) continue;
        if (name.indexOf("embedding") >= 0 || name.indexOf("aqa") >= 0 || name.indexOf("imagen") >= 0 || name.indexOf("veo") >= 0 || name.indexOf("tts") >= 0 || name.indexOf("live") >= 0) continue;
        if (methods.indexOf("generateContent") < 0) continue;
        found.push(name);
      }
    } catch (e) {
    }
  }
  if (found.length > 0) {
    discoveredModels = rankModels(found);
    discoveredAt = Date.now();
    try {
      console.log("[Gemini] Available models for this key:", discoveredModels.slice(0, 8).join(", "));
    } catch (e) {
    }
    try {
      cacheSet("models_json", JSON.stringify(discoveredModels));
    } catch (e) {
    }
  }
  return discoveredModels;
}
function getStaticChain() {
  var chain = [];
  if (_cachedWorkingModel && chain.indexOf(_cachedWorkingModel) < 0) chain.push(_cachedWorkingModel);
  for (var i = 0; i < GEMINI_MODELS.length; i++) if (chain.indexOf(GEMINI_MODELS[i]) < 0) chain.push(GEMINI_MODELS[i]);
  for (var j = 0; j < discoveredModels.length; j++) if (chain.indexOf(discoveredModels[j]) < 0) chain.push(discoveredModels[j]);
  if (_cachedModelsJson) {
    try {
      var arr = JSON.parse(_cachedModelsJson);
      if (Array.isArray(arr)) {
        for (var k = 0; k < arr.length; k++) {
          if (typeof arr[k] === "string" && arr[k] && chain.indexOf(arr[k]) < 0) chain.push(arr[k]);
        }
      }
    } catch (e) {
    }
  }
  return chain;
}
function buildThinkingConfig(model, mode) {
  if (mode === "default") return null;
  var m = (model || "").toLowerCase();
  if (m.indexOf("gemini-3") === 0) {
    return { thinkingConfig: { thinkingLevel: "low" } };
  }
  if (m.indexOf("2.5") >= 0 && m.indexOf("flash") >= 0) {
    return mode === "off" ? { thinkingConfig: { thinkingBudget: 0 } } : { thinkingConfig: { thinkingBudget: 512 } };
  }
  return null;
}
function mergeConfig(base, extra) {
  if (!extra) return base;
  return Object.assign({}, base, extra);
}
function extractText(data) {
  var text = "";
  try {
    var parts = data.candidates[0].content.parts || [];
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].thought) continue;
      if (parts[i].text) text += parts[i].text;
    }
  } catch (e) {
  }
  return text.trim();
}
async function attempt(model, apiKey, parts, generationConfig, timeoutMs, thinkingMode) {
  if (isAuthKey(apiKey)) {
    return attemptInteractions(model, apiKey, parts, generationConfig, timeoutMs, thinkingMode);
  }
  var controller = new AbortController();
  var timeoutHandle = setTimeout(function() {
    controller.abort();
  }, timeoutMs);
  try {
    var modelUrl = GEMINI_BASE + "/v1beta/models/" + model + ":generateContent";
    var withThinking = mergeConfig(generationConfig, buildThinkingConfig(model, thinkingMode));
    var res = await fetch(modelUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: withThinking }),
      signal: controller.signal
    });
    if (res.ok) {
      var data = await res.json();
      var text = extractText(data);
      if (text) return { ok: true, text, model };
      var curTokens = generationConfig && generationConfig.maxOutputTokens || 8192;
      if (curTokens < 32768) {
        var biggerConfig = Object.assign({}, generationConfig, { maxOutputTokens: Math.min(32768, curTokens * 4) });
        var withThinking2 = mergeConfig(biggerConfig, buildThinkingConfig(model, thinkingMode));
        var controller2 = new AbortController();
        var timeoutHandle2 = setTimeout(function() {
          controller2.abort();
        }, timeoutMs);
        try {
          var res2 = await fetch(modelUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({ contents: [{ parts }], generationConfig: withThinking2 }),
            signal: controller2.signal
          });
          if (res2.ok) {
            var data2 = await res2.json();
            var text2 = extractText(data2);
            if (text2) return { ok: true, text: text2, model };
          }
        } catch (e) {
        } finally {
          clearTimeout(timeoutHandle2);
        }
      }
      return { ok: false, error: model + ": response had no text", status: 200 };
    }
    var errBody = "";
    try {
      errBody = await res.text();
    } catch (e) {
    }
    if (res.status === 400 && withThinking !== generationConfig) {
      var controller3 = new AbortController();
      var timeoutHandle3 = setTimeout(function() {
        controller3.abort();
      }, timeoutMs);
      try {
        var res3 = await fetch(modelUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({ contents: [{ parts }], generationConfig }),
          signal: controller3.signal
        });
        if (res3.ok) {
          var data3 = await res3.json();
          var text3 = extractText(data3);
          if (text3) return { ok: true, text: text3, model };
        }
      } catch (e) {
      } finally {
        clearTimeout(timeoutHandle3);
      }
    }
    if (isAuthKeyPathError(res.status, errBody) && !isAuthKey(apiKey)) {
      var inter = await attemptInteractions(model, apiKey, parts, generationConfig, timeoutMs, thinkingMode);
      if (inter.ok) return inter;
    }
    var quotaDay = res.status === 429 && /per\s?day/i.test(errBody);
    return { ok: false, error: model + ": " + res.status + " " + (errBody || "").substring(0, 300), status: res.status, quotaDay };
  } catch (e) {
    var msg = e && e.name === "AbortError" ? "timeout after " + timeoutMs + "ms" : e.message || "network error";
    return { ok: false, error: model + ": " + msg };
  } finally {
    clearTimeout(timeoutHandle);
  }
}
export async function callGemini(opts) {
  var keys = getGeminiApiKeys();
  if (keys.length === 0) {
    return { ok: false, error: "GEMINI_API_KEY not found \u2014 \u0636\u064A\u0641 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0641\u064A \u0644\u0648\u062D\u0629 \u0643\u0644\u0627\u0648\u062F \u0641\u0644\u064A\u0631 \u2192 Workers & Pages \u2192 zicola-math \u2192 Settings \u2192 Variables and Secrets \u0628\u0627\u0633\u0645 GEMINI_API_KEYS \u0648\u0627\u0639\u0645\u0644 Redeploy (\u0623\u0648 \u0641\u064A \u0645\u0644\u0641 .env.local \u0644\u0644\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0645\u062D\u0644\u064A)" };
  }
  var generationConfig = opts.generationConfig || { temperature: 0.1, maxOutputTokens: 8192 };
  var timeoutMs = opts.timeoutMs || 3e4;
  var thinkingMode = opts.thinking || "default";
  var lastError = "";
  var sawQuota = false;
  var sawLocation = false;
  var sawQuotaDay = false;
  var attemptIndex = 0;
  var budgetStart = Date.now();
  function budgetExceeded() {
    return !!opts.budgetMs && Date.now() - budgetStart > opts.budgetMs;
  }
  try {
    await ensureModelCache();
  } catch (e) {
  }
  var discoveryPromise = discoverModels();
  var staticModels = opts.models && opts.models.length > 0 ? opts.models.slice() : getStaticChain();
  var tryModels = async function(models) {
    for (var pass = 0; pass < 2; pass++) {
      if (pass > 0) {
        if (!sawQuota) break;
        await new Promise(function(r) {
          setTimeout(r, 2500);
        });
      }
      for (var mi = 0; mi < models.length; mi++) {
        for (var ki = 0; ki < keys.length; ki++) {
          if (budgetExceeded()) return null;
          attemptIndex++;
          var t = timeoutMs;
          if (attemptIndex === 1 && opts.fastFailFirstMs) t = opts.fastFailFirstMs;
          var result = await attempt(models[mi], keys[ki], opts.parts, generationConfig, t, thinkingMode);
          if (result.ok) {
            if (result.model) {
              try {
                cacheSet("working_model", result.model);
              } catch (e) {
              }
            }
            return result;
          }
          lastError = result.error || "";
          if (result.status === 429) {
            sawQuota = true;
            if (result.quotaDay) sawQuotaDay = true;
            await new Promise(function(r) {
              setTimeout(r, 400);
            });
          } else if (result.status === 400 && /location is not supported/i.test(result.error || "")) {
            sawLocation = true;
          } else if (result.status === 404) {
            break;
          } else if (result.status === 401 || result.status === 403) {
            continue;
          }
        }
      }
    }
    return null;
  };
  var win = await tryModels(staticModels);
  if (win) return win;
  try {
    var fresh = await discoveryPromise;
    var extra = [];
    for (var fi = 0; fi < fresh.length; fi++) if (staticModels.indexOf(fresh[fi]) < 0) extra.push(fresh[fi]);
    if (extra.length > 0) {
      win = await tryModels(extra);
      if (win) return win;
    }
  } catch (e) {
  }
  if (sawQuota) {
    lastError = QUOTA_HINT + (sawQuotaDay ? " [quota:day]" : " [quota:minute]") + " [" + lastError + "]";
  } else if (sawLocation && /location is not supported/i.test(lastError)) {
    lastError = LOCATION_HINT + " [" + lastError + "]";
  }
  return { ok: false, error: lastError, status: sawQuota ? 429 : void 0 };
}
async function streamAttempt(model, apiKey, parts, generationConfig, timeoutMs, thinkingMode, onDelta) {
  var emitted = 0;
  if (isAuthKey(apiKey)) {
    return attemptInteractions(model, apiKey, parts, generationConfig, timeoutMs, thinkingMode);
  }
  var runStream = async function(cfg) {
    var controller = new AbortController();
    var timeoutHandle = setTimeout(function() {
      controller.abort();
    }, timeoutMs);
    try {
      var modelUrl = GEMINI_BASE + "/v1beta/models/" + model + ":streamGenerateContent?alt=sse";
      var res = await fetch(modelUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({ contents: [{ parts }], generationConfig: cfg }),
        signal: controller.signal
      });
      if (!res.ok || !res.body) {
        var errBody = "";
        try {
          errBody = await res.text();
        } catch (e) {
        }
        var quotaDayStream = res.status === 429 && /per\s?day/i.test(errBody);
        return { ok: false, error: model + ": " + res.status + " " + (errBody || "").substring(0, 300), status: res.status, quotaDay: quotaDayStream };
      }
      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var buf = "";
      var full = "";
      while (true) {
        var chunk = await reader.read();
        if (chunk.done) break;
        buf += decoder.decode(chunk.value, { stream: true });
        var lines = buf.split("\n");
        buf = lines.pop() || "";
        for (var li = 0; li < lines.length; li++) {
          var line = lines[li].trim();
          if (!line || line.indexOf("data:") !== 0) continue;
          var payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            var j = JSON.parse(payload);
            var cps = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || [];
            for (var pi = 0; pi < cps.length; pi++) {
              if (cps[pi].thought) continue;
              if (cps[pi].text) {
                full += cps[pi].text;
                emitted++;
                if (onDelta) onDelta(cps[pi].text);
              }
            }
          } catch (e) {
          }
        }
      }
      if (full.trim()) return { ok: true, text: full.trim(), model };
      return { ok: false, error: model + ": stream had no text", status: 200 };
    } catch (e) {
      if (emitted > 0) return { ok: true, text: full.trim(), model };
      var msg = e && e.name === "AbortError" ? "timeout after " + timeoutMs + "ms" : e && e.message || "network error";
      return { ok: false, error: model + ": " + msg };
    } finally {
      clearTimeout(timeoutHandle);
    }
  };
  var withThinking = mergeConfig(generationConfig, buildThinkingConfig(model, thinkingMode));
  var first = await runStream(withThinking);
  if (first.ok) return first;
  if (first.status === 400 && withThinking !== generationConfig) {
    var second = await runStream(generationConfig);
    if (second.ok) return second;
    return second;
  }
  if (first.status && isAuthKeyPathError(first.status, first.error || "") && emitted === 0) {
    var inter = await attemptInteractions(model, apiKey, parts, generationConfig, timeoutMs, thinkingMode);
    if (inter.ok) return inter;
  }
  return first;
}
export async function streamGemini(opts) {
  var keys = getGeminiApiKeys();
  if (keys.length === 0) {
    return { ok: false, error: "GEMINI_API_KEY not found \u2014 \u0636\u064A\u0641 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0641\u064A \u0644\u0648\u062D\u0629 \u0643\u0644\u0627\u0648\u062F \u0641\u0644\u064A\u0631 \u2192 Workers & Pages \u2192 zicola-math \u2192 Settings \u2192 Variables and Secrets \u0628\u0627\u0633\u0645 GEMINI_API_KEYS \u0648\u0627\u0639\u0645\u0644 Redeploy (\u0623\u0648 \u0641\u064A \u0645\u0644\u0641 .env.local \u0644\u0644\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0645\u062D\u0644\u064A)" };
  }
  var generationConfig = opts.generationConfig || { temperature: 0.3, maxOutputTokens: 2048 };
  var timeoutMs = opts.timeoutMs || 3e4;
  var thinkingMode = opts.thinking || "low";
  var lastError = "";
  var sawQuota = false;
  var sawLocation = false;
  var sawQuotaDay = false;
  var budgetStart = Date.now();
  function budgetExceeded() {
    return !!opts.budgetMs && Date.now() - budgetStart > opts.budgetMs;
  }
  try {
    await ensureModelCache();
  } catch (e) {
  }
  var discoveryPromise = discoverModels();
  var staticModels = getStaticChain();
  var tryList = async function(models) {
    for (var mi = 0; mi < models.length; mi++) {
      for (var ki = 0; ki < keys.length; ki++) {
        if (budgetExceeded()) return null;
        var t = timeoutMs;
        if (mi === 0 && ki === 0 && opts.fastFailFirstMs) t = opts.fastFailFirstMs;
        var result = await streamAttempt(models[mi], keys[ki], opts.parts, generationConfig, t, thinkingMode, opts.onDelta);
        if (result.ok) {
          if (result.model) {
            try {
              cacheSet("working_model", result.model);
            } catch (e) {
            }
          }
          return result;
        }
        lastError = result.error || "";
        if (result.status === 429) {
          sawQuota = true;
          if (result.quotaDay) sawQuotaDay = true;
          await new Promise(function(r) {
            setTimeout(r, 400);
          });
        } else if (result.status === 400 && /location is not supported/i.test(result.error || "")) {
          sawLocation = true;
        } else if (result.status === 404) {
          break;
        } else if (result.status === 401 || result.status === 403) {
          continue;
        }
      }
    }
    return null;
  };
  var win = await tryList(staticModels);
  if (win) return win;
  try {
    var fresh = await discoveryPromise;
    var extra = [];
    for (var fi = 0; fi < fresh.length; fi++) if (staticModels.indexOf(fresh[fi]) < 0) extra.push(fresh[fi]);
    if (extra.length > 0) {
      win = await tryList(extra);
      if (win) return win;
    }
  } catch (e) {
  }
  if (sawQuota) lastError = QUOTA_HINT + (sawQuotaDay ? " [quota:day]" : " [quota:minute]") + " [" + lastError + "]";
  else if (sawLocation && /location is not supported/i.test(lastError)) lastError = LOCATION_HINT + " [" + lastError + "]";
  return { ok: false, error: lastError, status: sawQuota ? 429 : void 0 };
}
export var callGeminiStream = streamGemini;
export function parseGeminiJson(text) {
  if (!text || !text.trim()) return null;
  var jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  try {
    return JSON.parse(jsonMatch[0]);
  } catch (e) {
    return null;
  }
}
