// @ts-nocheck
// @ts-ignore — موك fetch عالمي
import { Database } from "bun:sqlite";
var PHASE = process.env.PHASE || "1";
var DB_PATH = "/home/z/my-project/db/custom.db";
var sq = new Database(DB_PATH);
sq.query("CREATE TABLE IF NOT EXISTS AiModelCache (key TEXT PRIMARY KEY, value TEXT)").run();
process.env.GEMINI_API_KEY = "fake-test-key-77";
process.env.DATABASE_URL = "file:" + DB_PATH;
var attempts = [];
globalThis.fetch = async function(url, opts) {
  var u = String(url);
  if (u.indexOf(":generateContent") < 0 && u.indexOf(":streamGenerateContent") < 0) {
    return new Response(JSON.stringify({ models: [] }), { status: 200 });
  }
  var m = u.match(/models\/([^:]+):/);
  var model = m ? m[1] : "?";
  var isStream = u.indexOf(":streamGenerateContent") >= 0;
  var bodyStr = String(opts && opts.body || "");
  if (model === "dead-model-404") {
    attempts.push(model);
    return new Response(JSON.stringify({ error: { code: 404, message: "model not found" } }), { status: 404 });
  }
  if (bodyStr.indexOf("thinkingConfig") >= 0) {
    attempts.push(model + "[400]");
    return new Response(JSON.stringify({ error: { code: 400, message: "thinkingConfig unsupported" } }), { status: 400 });
  }
  attempts.push(model);
  if (isStream) {
    var sse = "data: " + JSON.stringify({ candidates: [{ content: { parts: [{ text: "\u0642\u0627\u0646\u0648\u0646 " }] } }] }) + "\n\ndata: " + JSON.stringify({ candidates: [{ content: { parts: [{ text: "\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u0645\u062B\u0644\u062B = \xBD \xD7 \u0627\u0644\u0642\u0627\u0639\u062F\u0629 \xD7 \u0627\u0644\u0627\u0631\u062A\u0641\u0627\u0639" }] } }] }) + "\n\n";
    return new Response(sse, { status: 200, headers: { "content-type": "text/event-stream" } });
  }
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "\u0631\u062F \u062C\u064A\u0633\u0648\u0646 \u0645\u0646 \u0627\u0644\u0645\u0648\u062F\u064A\u0644 " + model }] } }] }), { status: 200 });
};
var mod = await import("../src/lib/gemini.ts");
var ok = true;
function check(name, cond) {
  console.log((cond ? "\u2705 PASS" : "\u274C FAIL") + " \u2014 " + name);
  if (!cond) ok = false;
}
if (PHASE === "1") {
  sq.query("INSERT OR REPLACE INTO AiModelCache (key, value) VALUES ('working_model', 'cached-first-model-77')").run();
  sq.query("INSERT OR REPLACE INTO AiModelCache (key, value) VALUES ('models_json', ?)").run(JSON.stringify(["json-cache-model-77", "cached-first-model-77"]));
  var deltas = [];
  var r1 = await mod.streamGemini({
    parts: [{ text: "\u0627\u062E\u062A\u0628\u0627\u0631" }],
    generationConfig: { temperature: 0.3, maxOutputTokens: 100 },
    timeoutMs: 1e4,
    thinking: "low",
    onDelta: function(d) {
      deltas.push(d);
    }
  });
  console.log("S1 attempts:", JSON.stringify(attempts));
  check("S1 streamGemini \u0646\u062C\u062D", r1.ok === true);
  check("S1 \u0623\u0648\u0644 \u0645\u062D\u0627\u0648\u0644\u0629 = working_model \u0645\u0646 \u0643\u0627\u0634 \u0627\u0644\u062F\u0627\u062A\u0627\u0628\u064A\u0632 (cached-first-model-77)", attempts[0] === "cached-first-model-77");
  check("S1 \u062F\u0644\u062A\u0627 progressive (\u0642\u0637\u0639\u062A\u064A\u0646)", JSON.stringify(deltas) === JSON.stringify(["\u0642\u0627\u0646\u0648\u0646 ", "\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u0645\u062B\u0644\u062B = \xBD \xD7 \u0627\u0644\u0642\u0627\u0639\u062F\u0629 \xD7 \u0627\u0644\u0627\u0631\u062A\u0641\u0627\u0639"]));
  check("S1 \u0627\u0644\u0646\u0635 \u0627\u0644\u0645\u062C\u0645\u0639 = \u0627\u0644\u062F\u0644\u062A\u0627", r1.text === "\u0642\u0627\u0646\u0648\u0646 \u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u0645\u062B\u0644\u062B = \xBD \xD7 \u0627\u0644\u0642\u0627\u0639\u062F\u0629 \xD7 \u0627\u0644\u0627\u0631\u062A\u0641\u0627\u0639");
  sq.query("INSERT OR REPLACE INTO AiModelCache (key, value) VALUES ('working_model', 'dead-model-404')").run();
  sq.query("INSERT OR REPLACE INTO AiModelCache (key, value) VALUES ('models_json', ?)").run(JSON.stringify(["json-cache-model-77", "cached-first-model-77"]));
}
if (PHASE === "3") {
  sq.query("INSERT OR REPLACE INTO AiModelCache (key, value) VALUES ('working_model', 'gemini-3.6-flash')").run();
  var r3 = await mod.streamGemini({ parts: [{ text: "\u0627\u062E\u062A\u0628\u0627\u0631" }], timeoutMs: 1e4, thinking: "low" });
  console.log("S3 attempts:", JSON.stringify(attempts));
  check("S3 \u0646\u062C\u062D \u0628\u0639\u062F retry \u0628\u062F\u0648\u0646 thinking", r3.ok === true && r3.text === "\u0642\u0627\u0646\u0648\u0646 \u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u0645\u062B\u0644\u062B = \xBD \xD7 \u0627\u0644\u0642\u0627\u0639\u062F\u0629 \xD7 \u0627\u0644\u0627\u0631\u062A\u0641\u0627\u0639");
  check("S3 \u0627\u0644\u062A\u0631\u062A\u064A\u0628: gemini-3.6-flash[400] \u062B\u0645 gemini-3.6-flash", attempts.length === 2 && attempts[0] === "gemini-3.6-flash[400]" && attempts[1] === "gemini-3.6-flash");
}
if (PHASE === "2") {
  sq.query("INSERT OR REPLACE INTO AiModelCache (key, value) VALUES ('working_model', 'dead-model-404')").run();
  var r2 = await mod.callGemini({
    parts: [{ text: "\u0627\u062E\u062A\u0628\u0627\u0631" }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 100 },
    timeoutMs: 1e4
  });
  console.log("S2 attempts:", JSON.stringify(attempts));
  check("S2 callGemini \u0646\u062C\u062D \u0628\u0639\u062F 404", r2.ok === true && r2.model === "gemini-3.6-flash");
  check(
    "S2 \u0627\u0644\u062A\u0631\u062A\u064A\u0628: dead-model-404 \u0623\u0648\u0644\u064B\u0627 (\u0645\u0646 \u0643\u0627\u0634 \u0627\u0644\u062F\u0627\u062A\u0627\u0628\u064A\u0632) \u062B\u0645 gemini-3.6-flash (\u0627\u0644\u062B\u0627\u0628\u062A \u0627\u0644\u0623\u0648\u0644)",
    attempts[0] === "dead-model-404" && attempts[1] === "gemini-3.6-flash"
  );
  await new Promise(function(r) {
    setTimeout(r, 800);
  });
  var row = sq.query("SELECT value FROM AiModelCache WHERE key = 'working_model'").get();
  check("S2 working_model \u0641\u064A \u0627\u0644\u062F\u0627\u062A\u0627\u0628\u064A\u0632 \u0627\u062A\u062D\u062F\u0651\u062B \u0644\u0640 gemini-3.6-flash", row && row.value === "gemini-3.6-flash");
}
sq.close();
console.log(ok ? "ALL PASS" : "SOME FAILED");
process.exit(ok ? 0 : 1);
export {};
