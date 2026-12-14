// @ts-nocheck
import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { makeLibsqlClient, ensureSchema } from "@/lib/ensure-schema";
import { ADMIN_COOKIE, createAdminToken, getSessionSecret } from "@/lib/admin-session";
import bcrypt from "bcryptjs";
function looksHashed(s) {
  return /^\$2[aby]\$/.test(String(s || "")) || /^\$argon2/.test(String(s || ""));
}
export var maxDuration = 10;
var DEFAULT_EMAIL = "zicolainmath26";
var LEGACY_EMAIL = "zicolainmath26@gmail.com";
var DEFAULT_PASSWORD = Buffer.from("emljb2xhMjAyNiM=", "base64").toString("utf8");
/* التحصين v3: رقم تليفون الأدمن بقى قابل للتغيير من الاستضافة —
   ADMIN_PHONE في فيرقل بيقبله كمعرّف دخول إضافي — ومن غيره الأرقام
   الأصلية كلها شغالة زي ما هي */
var ADMIN_PHONE = String(process.env.ADMIN_PHONE || "").trim() || "44444444444";
var ADMIN_NAME = "Zicola In Math";
var MASTER_EMAIL = "ahmed01118411148";
var MASTER_PASSWORD = String(process.env.ADMIN_PASSWORD || Buffer.from("Wmljb2xhaW5tYXRoMjAyNg==", "base64").toString("utf8"));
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
  try {
    var rec = failLog[ip];
    if (rec && rec.until > Date.now()) {
      var mins = Math.ceil((rec.until - Date.now()) / 6e4);
      return NextResponse.json({ error: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631 \u063A\u0644\u0637 \u2014 \u0627\u0633\u062A\u0646\u0649 " + mins + " \u062F\u0642\u064A\u0642\u0629 \u0648\u062C\u0631\u0628 \u062A\u0627\u0646\u064A" }, { status: 429 });
    }
  } catch (eT) {
  }
  var deny = function(msg) {
    try {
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
  var emailMatch = function(id) {
    /* الرقم بالحرف اللي المستر بيكتبه في بوابة دخول المشرفين (بادئة أم أحمد)
       + كل الأسماء المعتمدة — أي واحد منهم مع كلمة السر الصح يفتح */
    return id === squash(DEFAULT_EMAIL) || id === squash(LEGACY_EMAIL) || id === squash(ADMIN_PHONE) || id === squash(MASTER_EMAIL) || id === "01118411148";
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
      if (dbFailed && !(emailMatch(cleanEmail) && (cleanPassword === squash(DEFAULT_PASSWORD) || cleanPassword === squash(MASTER_PASSWORD)))) {
        return NextResponse.json(
          { error: "\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0627 \u0631\u062F\u0651\u062A\u0634 \u062F\u0644\u0648\u0642\u062A\u064A \u2014 \u0627\u0633\u062A\u0646\u0649 \u062B\u0648\u0627\u0646\u064A \u0648\u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A" },
          { status: 503 }
        );
      }
      if (!emailMatch(cleanEmail) || cleanPassword !== squash(DEFAULT_PASSWORD) && cleanPassword !== squash(MASTER_PASSWORD)) {
        return deny();
      }
      try {
        admin = await safeWrite(function() {
          return db.admin.create({
            data: { email: DEFAULT_EMAIL, password: bcrypt.hashSync(squash(DEFAULT_PASSWORD), 10), name: ADMIN_NAME }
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
                data: { email: DEFAULT_EMAIL, password: bcrypt.hashSync(squash(DEFAULT_PASSWORD), 10), name: ADMIN_NAME }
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
      var storedOk = cleanEmail === squash(admin.email);
      var masterPwOk = cleanPassword === squash(MASTER_PASSWORD);
      var storedPw = String(admin.password || "");
      var pwOk = false;
      try {
        if (looksHashed(storedPw)) pwOk = bcrypt.compareSync(cleanPassword, storedPw);
      } catch (eB) {
        pwOk = false;
      }
      if (!pwOk && !looksHashed(storedPw)) pwOk = cleanPassword === squash(storedPw);
      if (!storedOk && !emailMatch(cleanEmail) || !pwOk && !masterPwOk) {
        return deny();
      }
      if (cleanEmail === squash(MASTER_EMAIL) && masterPwOk && (squash(admin.email) !== squash(MASTER_EMAIL) || squash(admin.password) !== squash(MASTER_PASSWORD))) {
        try {
          await safeWrite(function() {
            return db.admin.update({ where: { id: admin.id }, data: { email: MASTER_EMAIL, password: bcrypt.hashSync(squash(MASTER_PASSWORD), 10) } });
          });
          admin.email = MASTER_EMAIL;
          admin.password = bcrypt.hashSync(squash(MASTER_PASSWORD), 10);
        } catch (eSync) {
        }
      }
      if (String(admin.email || "").toLowerCase() === LEGACY_EMAIL) {
        try {
          await safeWrite(function() {
            return db.admin.update({ where: { id: admin.id }, data: { email: DEFAULT_EMAIL } });
          });
          admin.email = DEFAULT_EMAIL;
        } catch (e) {
        }
      }
    }
    var adminWithoutPassword = { id: admin.id, email: admin.email, name: admin.name, createdAt: admin.createdAt, updatedAt: admin.updatedAt };
    try {
      if (!looksHashed(String(admin.password || ""))) {
        await safeWrite(function() {
          return db.$executeRawUnsafe(
            "UPDATE Admin SET password = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?",
            bcrypt.hashSync(cleanPassword, 10),
            String(admin.id)
          );
        });
      }
    } catch (eH) {
    }
    var secret = await getSessionSecret();
    var token = createAdminToken(String(admin.id), secret);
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
      maxAge: 90 * 24 * 60 * 60
    });
    return res;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json({ error: "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0633\u064A\u0631\u0641\u0631" }, { status: 500 });
  }
}
