// @ts-nocheck
import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-session";
import bcrypt from "bcryptjs";
function looksHashed(s) {
  return /^\$2[aby]\$/.test(String(s || "")) || /^\$argon2/.test(String(s || ""));
}
function squash(v) {
  return String(v || "").replace(/\s+/g, "").toLowerCase();
}
/* (وN16) مفيش أي بيانات أدمن في الكود — الحساب بيتعمل من البيئة بس عند أول دخول */
var DEFAULT_NAME = "Zicola In Math";
function envAdminEmail() {
  return String(process.env.ADMIN_EMAIL || "").trim();
}
function envAdminPassword() {
  return String(process.env.ADMIN_PASSWORD || "");
}
export async function GET() {
  try {
    var adminGet = await verifyAdminRequest();
    if (!adminGet) {
      return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u2014 \u0633\u062C\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0623\u062F\u0645\u0646 \u062A\u0627\u0646\u064A" }, { status: 401 });
    }
    var admin = await db.admin.findFirst();
    if (!admin) {
      /* (وN16) أول تشغيل: من البيئة بس — من غير ADMIN_EMAIL/ADMIN_PASSWORD مفيش حساب */
      var eEmail = envAdminEmail();
      var ePassword = envAdminPassword();
      if (!eEmail || ePassword.length < 4) {
        return NextResponse.json(
          { error: "إعداد الأدمن ناقص — ضيف ADMIN_EMAIL و ADMIN_PASSWORD في متغيرات البيئة للمنصة ثم انشر من جديد" },
          { status: 503 }
        );
      }
      admin = await db.admin.create({
        data: { email: eEmail, password: bcrypt.hashSync(squash(ePassword), 10), name: DEFAULT_NAME }
      });
    }
    var safe = { id: admin.id, email: admin.email, name: admin.name, createdAt: admin.createdAt, updatedAt: admin.updatedAt };
    return NextResponse.json({ admin: safe });
  } catch (error) {
    console.error("Admin settings fetch error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
export async function PUT(request) {
  try {
    var adminPut = await verifyAdminRequest();
    if (!adminPut) {
      return NextResponse.json({ error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u2014 \u0633\u062C\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0623\u062F\u0645\u0646 \u062A\u0627\u0646\u064A" }, { status: 401 });
    }
    var body = await request.json();
    var oldPassword = body.oldPassword;
    var newEmail = body.newEmail;
    var newPassword = body.newPassword;
    if (!oldPassword || !oldPassword.trim()) {
      return NextResponse.json({ error: "\u064A\u062C\u0628 \u0625\u062F\u062E\u0627\u0644 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629" }, { status: 400 });
    }
    var admin = await db.admin.findFirst();
    if (!admin) {
      return NextResponse.json({ error: "\u0627\u0644\u062D\u0633\u0627\u0628 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" }, { status: 404 });
    }
    var storedPw = String(admin.password || "");
    var oldOk = false;
    try {
      if (looksHashed(storedPw)) oldOk = bcrypt.compareSync(squash(oldPassword), storedPw);
    } catch (eB) {
      oldOk = false;
    }
    if (!oldOk && !looksHashed(storedPw)) oldOk = squash(oldPassword) === squash(storedPw);
    if (!oldOk) {
      return NextResponse.json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u063A\u0644\u0637" }, { status: 401 });
    }
    var updateData = {};
    var changesMade = false;
    if (newEmail && newEmail.trim() && newEmail.trim() !== admin.email) {
      updateData.email = newEmail.trim();
      changesMade = true;
    }
    if (newPassword !== void 0 && newPassword !== null && String(newPassword).trim() !== "") {
      var trimmedPass = String(newPassword).trim();
      if (trimmedPass.length < 6) {
        return NextResponse.json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0644\u0627\u0632\u0645 6 \u062D\u0631\u0648\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }, { status: 400 });
      }
      updateData.password = bcrypt.hashSync(squash(trimmedPass), 10);
      changesMade = true;
    }
    if (!changesMade) {
      return NextResponse.json({ error: "\u0645\u0641\u064A\u0634 \u062D\u0627\u062C\u0629 \u062A\u062A\u063A\u064A\u0631" }, { status: 400 });
    }
    updateData.updatedAt = /* @__PURE__ */ new Date();
    var updated = await safeWrite(function() {
      return db.admin.update({
        where: { id: admin.id },
        data: updateData
      });
    });
    var safe = { id: updated.id, email: updated.email, name: updated.name, createdAt: updated.createdAt, updatedAt: updated.updatedAt };
    return NextResponse.json({ message: "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0628\u0646\u062C\u0627\u062D", admin: safe });
  } catch (error) {
    console.error("Admin settings update error:", error);
    return NextResponse.json({ error: "Server error", detail: error.message }, { status: 500 });
  }
}
