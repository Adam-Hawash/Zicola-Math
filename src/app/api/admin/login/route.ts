// @ts-nocheck
import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { makeLibsqlClient, ensureSchema } from "@/lib/ensure-schema";
import { ADMIN_COOKIE, createAdminToken, getSessionSecret } from "@/lib/admin-session";
import { checkLock, recordLoginFail, recordLoginSuccess, lockMessage } from "@/lib/login-lockout";
import bcrypt from "bcryptjs";
function looksHashed(s) {
  return /^\$2[aby]\$/.test(String(s || "")) || /^\$argon2/.test(String(s || ""));
}
export var maxDuration = 10;
/* (وN16) بيانات الأدمن من البيئة بس بالحرف بطلب المستر:
   مفيش أي كلمة سر أو base64 في الكود العام — كل الأسرار في متغيرات البيئة.
   - ADMIN_EMAIL + ADMIN_PASSWORD: لإنشاء الحساب أول مرة ولتدوير كلمة السر فورًا
   - ADMIN_PHONE: معرّف دخول إضافي للبوابة وخانة الدخول
   - حساب موجود في القاعدة؟ بيدخل بكلمة سره المتشفرة bcrypt زي ما هو
   - الأسماء القديمة (الهويات) بتفضل مقبولة كأسماء دخول بس — الكلمة هي اللي بتحدد
     ومقارنتها دايمًا bcrypt ضد الحساب المحفوظ */
var ADMIN_NAME = "Zicola In Math";
var LEGACY_IDS = ["zicolainmath26", "zicolainmath26@gmail.com", "ahmed01118411148", "01118411148"];
function envAdminEmail() {
  return String(process.env.ADMIN_EMAIL || "").trim();
}
function envAdminPassword() {
  return String(process.env.ADMIN_PASSWORD || "");
}
function envAdminPhone() {
  return String(process.env.ADMIN_PHONE || "").trim();
}
var failLog = {};
var FAIL_WINDOW = 10 * 60 * 1e3;
var FAIL_MAX = 6;
var LOCK_MS = 10 * 60 * 1e3;
function clientIp(request) {
  try {
    var xf = request.headers.get("x-forwarded-for") || "";
    if (xf) return String(xf.split(",")[0] || "").trim() || "local";
  } catch (e) {
  }
  return "local";
}
async function findAdminSafe() {
  try {
    return await db.admin.findFirst();
  } catch (e) {
    try {
      var client = makeLibsqlClient();
      if (client) {
        await ensureSchema(client);
        try {
          await client.close();
        } catch (e2) {
        }
      }
    } catch (e3) {
    }
    return await db.admin.findFirst();
  }
}
export async function POST(request) {
  var body;
  try {
    body = await request.json();
  } catch (e) {
    return NextResponse.json({ error: "\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" }, { status: 400 });
  }
  var email = body.email;
  var password = body.password;
  if (!email || !password) {
    return NextResponse.json({ error: "\u0627\u0644\u0628\u0631\u064A\u062F \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0645\u0637\u0644\u0648\u0628\u064A\u0646" }, { status: 400 });
  }
  var squash = function(v) {
    return String(v || "").replace(/\s+/g, "").toLowerCase();
  };
  var cleanEmail = squash(email);
  var cleanPassword = squash(password);
  var ip = clientIp(request);
  /* (و140) قفل تصاعدي في قاعدة البيانات — 5 غلطات = 5 دقايق، وبعد كده
     كل غلطة بتقفل المرحلة التالية (20 د، 80 د...) — الأرقام من اللوحة */
  try {
    var lock = await checkLock(cleanEmail);
    if (lock.locked) {
      return NextResponse.json({ error: lockMessage(lock) }, { status: 429 });
    }
  } catch (eL) {
  }
  try {
    var rec = failLog[ip];
    if (rec && rec.until > Date.now()) {
      var mins = Math.ceil((rec.until - Date.now()) / 6e4);
      return NextResponse.json({ error: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631 \u063A\u0644\u0637 \u2014 \u0627\u0633\u062A\u0646\u0649 " + mins + " \u062F\u0642\u064A\u0642\u0629 \u0648\u062C\u0631\u0628 \u062A\u0627\u0646\u064A" }, { status: 429 });
    }
  } catch (eT) {
  }
  var deny = async function(msg) {
    try {
      var f140 = await recordLoginFail(cleanEmail);
      if (f140.lockedNow) {
        return NextResponse.json({ error: f140.message }, { status: 429 });
      }
      var now = Date.now();
      var r = failLog[ip];
      if (!r || now - r.firstAt > FAIL_WINDOW) {
        failLog[ip] = { n: 1, firstAt: now, until: 0 };
      } else {
        r.n++;
        if (r.n >= FAIL_MAX) r.until = now + LOCK_MS;
      }
    } catch (eF) {
    }
    return NextResponse.json({ error: msg || "\u0627\u0644\u0628\u0631\u064A\u062F \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u0644\u0637" }, { status: 401 });
  };
  var emailMatch = function(id, adminRow) {
    /* (وN16) الهويات المقبولة: إيميل الحساب المحفوظ + ADMIN_EMAIL + ADMIN_PHONE من البيئة
       + الأسماء القديمة زي ما هي — لكن الكلمة هي اللي بتحدد (bcrypt ضد الحساب المحفوظ) */
    if (!adminRow) {
      var eE = squash(envAdminEmail());
      var eP = squash(envAdminPhone());
      return !!eE && id === eE || !!eP && id === eP;
    }
    var ok = id === squash(String(adminRow.email || "")) || LEGACY_IDS.indexOf(id) !== -1;
    var envE = squash(envAdminEmail());
    var envP = squash(envAdminPhone());
    if (envE && id === envE) ok = true;
    if (envP && id === envP) ok = true;
    return ok;
  };
  try {
    var dbFailed = false;
    var admin = null;
    try {
      admin = await findAdminSafe();
    } catch (eRace) {
      dbFailed = true;
      admin = null;
    }
    if (!admin) {
      /* (وN16) أول تشغيل: الحساب بيتعمل من البيئة بس — من غير ADMIN_EMAIL/ADMIN_PASSWORD مفيش دخول (fail-closed) */
      var eEmail = envAdminEmail();
      var ePassword = envAdminPassword();
      if (!eEmail || ePassword.length < 4) {
        return NextResponse.json(
          { error: "\u0625\u0639\u062F\u0627\u062F \u0627\u0644\u0623\u062F\u0645\u0646 \u0646\u0627\u0642\u0635 \u2014 \u0636\u064A\u0641 ADMIN_EMAIL \u0648 ADMIN_PASSWORD \u0641\u064A \u0645\u062A\u063A\u064A\u0631\u0627\u062A \u0627\u0644\u0628\u064A\u0626\u0629 \u0644\u0644\u0645\u0646\u0635\u0629 \u062B\u0645 \u0627\u0646\u0634\u0631 \u0645\u0646 \u062C\u062F\u064A\u062F" },
          { status: 503 }
        );
      }
      if (dbFailed) {
        return NextResponse.json(
          { error: "\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0627 \u0631\u062F\u0651\u062A\u0634 \u062F\u0644\u0648\u0642\u062A\u064A \u2014 \u0627\u0633\u062A\u0646\u0649 \u062B\u0648\u0627\u0646\u064A \u0648\u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A" },
          { status: 503 }
        );
      }
      if (!emailMatch(cleanEmail, null) || cleanPassword !== squash(ePassword)) {
        return await deny();
      }
      try {
        admin = await safeWrite(function() {
          return db.admin.create({
            data: { email: eEmail, password: bcrypt.hashSync(squash(ePassword), 10), name: ADMIN_NAME }
          });
        });
      } catch (createErr) {
        try {
          admin = await findAdminSafe();
        } catch (reErr) {
          admin = null;
        }
        if (!admin) {
          try {
            admin = await safeWrite(function() {
              return db.admin.create({
                data: { email: eEmail, password: bcrypt.hashSync(squash(ePassword), 10), name: ADMIN_NAME }
              });
            });
          } catch (finalErr) {
            console.error("Admin bootstrap failed:", finalErr);
            return NextResponse.json(
              { error: "\u062D\u062F\u062B \u062E\u0637\u0623 \u0645\u0624\u0642\u062A \u0641\u064A \u0627\u0644\u0633\u064A\u0631\u0641\u0631 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A \u0628\u0639\u062F \u0644\u062D\u0638\u0627\u062A" },
              { status: 500 }
            );
          }
        }
      }
    } else {
      var idOk = emailMatch(cleanEmail, admin);
      var storedPw = String(admin.password || "");
      var pwOk = false;
      try {
        if (looksHashed(storedPw)) pwOk = bcrypt.compareSync(cleanPassword, storedPw);
      } catch (eB) {
        pwOk = false;
      }
      if (!pwOk && !looksHashed(storedPw)) pwOk = cleanPassword === squash(storedPw);
      /* (وN16) تدوير فوري: ADMIN_PASSWORD في البيئة بيتقبل لو الحساب لسه على كلمة قديمة —
         وبعد نجاح الدخول التجزئة بتتحدّث لbcrypt فورًا */
      var envPw = envAdminPassword();
      var envPwOk = envPw.length >= 4 && cleanPassword === squash(envPw);
      if (!idOk || (!pwOk && !envPwOk)) {
        return await deny();
      }
    }
    var adminWithoutPassword = { id: admin.id, email: admin.email, name: admin.name, createdAt: admin.createdAt, updatedAt: admin.updatedAt };
    try {
      /* (وN16) ترقية/تدوير التجزئة: أي دخول ناجح بكلمة ما زالت غير متشفرة في القاعدة
         أو تم عبر كلمة البيئة الجديدة — بيتحدّث لـ bcrypt فورًا عشان الدخول الجاي يشتغل منه */
      var storedNow = String(admin.password || "");
      if (!looksHashed(storedNow) || (!pwOk && envPwOk)) {
        await safeWrite(function() {
          return db.$executeRawUnsafe(
            "UPDATE Admin SET password = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?",
            bcrypt.hashSync(cleanPassword, 10),
            String(admin.id)
          );
        });
        admin.password = bcrypt.hashSync(cleanPassword, 10);
      }
    } catch (eH) {
    }
    try {
      recordLoginSuccess(cleanEmail);
    } catch (eLS) {
    }
    var secret = await getSessionSecret();
    var token = await createAdminToken(String(admin.id), secret);
    var isHttps = false;
    try {
      isHttps = (request.headers.get("x-forwarded-proto") || "") === "https" || (new URL(request.url).protocol || "") === "https:";
    } catch (eU) {
    }
    delete failLog[ip];
    var res = NextResponse.json({
      message: "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644",
      admin: adminWithoutPassword
    });
    res.cookies.set({
      name: ADMIN_COOKIE,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 12 * 60 * 60 /* (و140) 12 ساعة — بالوقت مش بالجهاز */
    });
    return res;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json({ error: "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0633\u064A\u0631\u0641\u0631" }, { status: 500 });
  }
}
