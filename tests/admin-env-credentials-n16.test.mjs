/* (وN16) إثبات قبول دخول الأدمن من البيئة بس — اختبار حي على قاعدة محلية حقيقية (Zicola) */
process.env.DATABASE_URL = "file:/tmp/zicola-e2e.db";
delete process.env.ADMIN_EMAIL;
delete process.env.ADMIN_PASSWORD;
delete process.env.ADMIN_PHONE;

const { POST } = await import("../src/app/api/admin/login/route.ts");
const { db } = await import("../src/lib/db.ts");

let pass = 0, fail = 0;
function eq(name, got, want) {
  if (String(got) === String(want)) { pass++; console.log("PASS |", name, "→", got); }
  else { fail++; console.log("FAIL |", name, "→ got:", got, "want:", want); }
}
async function login(body, env) {
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_PHONE;
  if (env) for (const k of Object.keys(env)) process.env[k] = env[k];
  const req = new Request("http://localhost/api/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const res = await POST(req);
  let j = null;
  try { j = await res.json(); } catch (e) {}
  return { status: res.status, json: j };
}

/* 1 — بدون حساب وبدون بيئة → 503 fail-closed */
var r1 = await login({ email: "x@y.com", password: "whatever1" });
eq("1) بدون إعداد → 503 fail-closed", r1.status, 503);
eq("1) الرسالة بتوضح المتغيرات", (r1.json && r1.json.error || "").indexOf("ADMIN_EMAIL") !== -1, true);

/* 2 — أول دخول من البيئة → 200 + حساب bcrypt */
var r2 = await login({ email: "zicola.admin@example.com", password: "New-Secret-9" }, { ADMIN_EMAIL: "zicola.admin@example.com", ADMIN_PASSWORD: "New-Secret-9" });
eq("2) أول دخول من البيئة → 200", r2.status, 200);
var rows = await db.$queryRawUnsafe("SELECT email, password FROM Admin LIMIT 1");
eq("2) الحساب بالإيميل من البيئة", rows[0] && rows[0].email, "zicola.admin@example.com");
eq("2) bcrypt", /^\$2[aby]\$/.test(String(rows[0] && rows[0].password || "")), true);

/* 3 — كلمة غلط → 401 */
var r3 = await login({ email: "zicola.admin@example.com", password: "wrong" });
eq("3) غلط → 401", r3.status, 401);

/* 4 — الهوية القديمة (زicolainmath26) مع كلمة الحساب الصحيحة → 200 (الاسم القديم اسم دخول بس) */
var r4 = await login({ email: "zicolainmath26", password: "New-Secret-9" });
eq("4) الهوية القديمة + كلمة الحساب → 200", r4.status, 200);

/* 5 — الهوية القديمة + كلمة السر القديمة المسربة → 401 (اتشالت من الكود) */
var r5 = await login({ email: "zicolainmath26", password: "zicola2026#" });
eq("5) الكلمة القديمة المسربة ما بتشتغلش", r5.status, 401);

/* 6 — الدخول برقم البيئة → 200 */
var r6 = await login({ email: "01000000000", password: "New-Secret-9" }, { ADMIN_PHONE: "01000000000" });
eq("6) رقم من البيئة → 200", r6.status, 200);

/* 7 — تدوير فوري: ADMIN_PASSWORD جديد بيتقبل ويحدّث التجزئة */
var r7 = await login({ email: "zicola.admin@example.com", password: "Rotated-Pass-7" }, { ADMIN_PASSWORD: "Rotated-Pass-7" });
eq("7) تدوير بالبيئة → 200", r7.status, 200);
var rows7 = await db.$queryRawUnsafe("SELECT password FROM Admin LIMIT 1");
var squash7 = (v) => String(v || "").replace(/\s+/g, "").toLowerCase();
var ok7 = await import("bcryptjs").then(b => b.default.compareSync(squash7("Rotated-Pass-7"), String(rows7[0].password)));
eq("7) التجزئة اتحدثت للكلمة الجديدة", ok7, true);

console.log("\n=== النتيجة:", pass, "ناجح /", fail, "فاشل ===");
process.exit(fail > 0 ? 1 : 0);
