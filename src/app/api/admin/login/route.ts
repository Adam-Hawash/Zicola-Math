// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server'
import { db, safeWrite } from '@/lib/db'
import { makeLibsqlClient, ensureSchema } from '@/lib/ensure-schema'
import { ADMIN_COOKIE, createAdminToken, getSessionSecret } from '@/lib/admin-session'

export var maxDuration = 10

/* (و76) طلب المستر حرفيًا: معرّف الدخول للوحة المشرف هو zicolainmath26 من غير
   @gmail.com — بالظبط زي ما اتحط. الإيميل الكامل القديم بيفضل مقبول كمان
   (توافقية مع الحسابات القديمة) + رقم الهاتف — كلهم بنفس كلمة المرور */
var DEFAULT_EMAIL = 'zicolainmath26'
var LEGACY_EMAIL = 'zicolainmath26@gmail.com'
var DEFAULT_PASSWORD = '***REMOVED***'
var ADMIN_PHONE = '44444444444'
var ADMIN_NAME = 'Zicola In Math'

/* (2026-ص5) بيانات المشرف الجديدة — طلب المستر حرفيًا:
   «هسجل دخول بالرقم والباسورد اللي عملتهم لك، وبعد كده دخول المشرفين
   هيطلب مني بريد الكتروني... فهحط كلمة ahmed بالانجليزي بعد كده الرقم
   اللي قلت لك عليه والباسورد هي هي»
   المعرّف = ahmed01118411148 (المسافات بتتشال بالسقاش فـ ahmed 01118411148
   بتشتغل كمان) والباسورد ***REMOVED*** — وأول دخول بالبيانات دي
   بيترحّل صف الأدمن عليها (مصدر حقيقة واحد) — والبيانات القديمة بتفضل
   شغالة لحد المزامنة زي ما هي */
var MASTER_EMAIL = 'ahmed01118411148'
var MASTER_PASSWORD = '***REMOVED***'

/* (وN8) خنق بسيط ضد تجربة كلمات السر — 6 محاولات فاشلة في 10 دقايق
   لكل IP = قفل مؤقت. الحماية دي ضد القوة الغاشمة (السيرفرليس لكل
   نسخة لوحدها فمش قفل عالمي — بس بيرفع كلفة الهجوم جدًا) */
var failLog: Record<string, { n: number; firstAt: number; until: number }> = {}
var FAIL_WINDOW = 10 * 60 * 1000
var FAIL_MAX = 6
var LOCK_MS = 10 * 60 * 1000

function clientIp(request: NextRequest): string {
  try {
    var xf = request.headers.get('x-forwarded-for') || ''
    if (xf) return String(xf.split(',')[0] || '').trim() || 'local'
  } catch (e) {}
  return 'local'
}

/* (و76) شفاء ذاتي: لو جدول Admin مش موجود في قاعدة جديدة (زي ما حصل في
   الإنتاج وسبب «خطأ في السيرفر» عند كل محاولة دخول) — نعمل السكيما كاملة
   ونجرب تاني بدل ما نرجّع 500 */
async function findAdminSafe() {
  try {
    return await db.admin.findFirst()
  } catch (e) {
    try {
      var client = makeLibsqlClient()
      if (client) {
        await ensureSchema(client)
        try { await client.close() } catch (e2) {}
      }
    } catch (e3) {}
    return await db.admin.findFirst()
  }
}

export async function POST(request: NextRequest) {
  var body
  try {
    body = await request.json()
  } catch (e) {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 })
  }

  var email = body.email
  var password = body.password

  if (!email || !password) {
    return NextResponse.json({ error: 'البريد وكلمة المرور مطلوبين' }, { status: 400 })
  }

  // squash = strip ALL whitespace from both sides before comparing — the DB
  // may hold values like "sherif math@2026" / "mr sherif2026#" and the admin
  // may type them without (or with different) spaces. Never fail on spaces.
  var squash = function (v: any) { return String(v || '').replace(/\s+/g, '').toLowerCase() }
  var cleanEmail = squash(email)
  var cleanPassword = squash(password)

  /* ===== (وN8) خنق القوة الغاشمة ===== */
  var ip = clientIp(request)
  try {
    var rec = failLog[ip]
    if (rec && rec.until > Date.now()) {
      var mins = Math.ceil((rec.until - Date.now()) / 60000)
      return NextResponse.json({ error: 'محاولات كتير غلط — استنى ' + mins + ' دقيقة وجرب تاني' }, { status: 429 })
    }
  } catch (eT) {}

  /* الرفض الموحد — بيسجل المحاولة الفاشلة قبل ما يرد */
  var deny = function (msg?: string) {
    try {
      var now = Date.now()
      var r = failLog[ip]
      if (!r || now - r.firstAt > FAIL_WINDOW) {
        failLog[ip] = { n: 1, firstAt: now, until: 0 }
      } else {
        r.n++
        if (r.n >= FAIL_MAX) r.until = now + LOCK_MS
      }
    } catch (eF) {}
    return NextResponse.json({ error: msg || 'البريد أو كلمة المرور غلط' }, { status: 401 })
  }

  /* (و76) المعرّفات المقبولة للدخول: zicolainmath26 (بدون gmail.com — طلب المستر)
     أو الإيميل الكامل القديم zicolainmath26@gmail.com (توافقية) أو الهاتف
     44444444444 — أو معرّف المشرف الجديد ahmed01118411148 (2026-ص5) —
     كلهم بنفس كلمة المرور المخزّنة أو الباسورد الجديد */
  var emailMatch = function (id: string): boolean {
    return id === squash(DEFAULT_EMAIL) || id === squash(LEGACY_EMAIL) || id === squash(ADMIN_PHONE) || id === squash(MASTER_EMAIL)
  }

  try {
    /* (ر14) إزالة حارس مهلة الـ 6 ثواني (Promise.race) — كان **قاتل صامت**:
       لما الريس بيكسب والرد بيرجع والاستعلام لسه شغال في السما، سياق الطلب
       بيقفل وسلسلة استعلام قاعدة البيانات بتفضل معلّقة للأبد في workerd —
       والقفل الداخلي لمحوّل Prisma بيفضل مسكوب للأبد = كل عمليات الداتابيز
       على الـ isolate بتتجمد = 500 في كل حاجة بعد دخول الأدمن بالظبط
       زي ما المستر شاف. دلوقتي الاستعلام بينتظر خلص طبيعي (مع كاش البطء
       مش محتاجينه — القفل اتشال من db.ts فالتزامن حقيقي والأدمن بيرد
       في أجزاء الثانية) وأي خطأ حقيقي من القاعدة بيتعامل تحت بأمانة */
    var dbFailed = false
    var admin = null
    try {
      admin = await findAdminSafe()
    } catch (eRace) {
      dbFailed = true
      admin = null /* القاعدة ردّت بخطأ — نكمل كأن مفيش أدمن (شفاء ذاتي تحت) */
    }

    if (!admin) {
      if (dbFailed && !(emailMatch(cleanEmail) && (cleanPassword === squash(DEFAULT_PASSWORD) || cleanPassword === squash(MASTER_PASSWORD)))) {
        /* فشل قاعدة حقيقي + بيانات مش مطابقة للافتراضي → رسالة صريحة بدل
           «البريد أو كلمة المرور غلط» المضللة (وفي نفس الوقت بيانات الأدمن
           الافتراضية بتفضل شغالة عشان الشفاء الذاتي تحت يقدر يكمل) */
        return NextResponse.json(
          { error: 'قاعدة البيانات ما ردّتش دلوقتي — استنى ثواني وحاول تاني' },
          { status: 503 }
        )
      }
      if (!emailMatch(cleanEmail) || (cleanPassword !== squash(DEFAULT_PASSWORD) && cleanPassword !== squash(MASTER_PASSWORD))) {
        return deny()
      }
      /* (ر18 — إصلاح «خطأ في السيرفر» عند البيانات الصح) لو القراءة الأولى فشلت
         لحظيًا (قطع Turso العابر) → admin=null → الكود كان يحاول يعمل أدمن جديد
         → يصطدم بقيود UNIQUE لإن الصف موجود فعلًا → 500 رغم إن البيانات صح!
         ده كان بالظبط بلاغ المستر: «بيكتب الرقم والباسورد ما بيدخلش ويجيب
         خطأ في السيرفر». دلوقتي: الإشاء الفاشل بيرجع يقرأ الصف ويكمل دخول
         عادي — والإشاء يعاد مرة أخيرة فقط لو القاعدة فاضية فعلًا */
      try {
        admin = await safeWrite(function() {
          return db.admin.create({
            data: { email: DEFAULT_EMAIL, password: DEFAULT_PASSWORD, name: ADMIN_NAME },
          })
        })
      } catch (createErr: any) {
        try {
          admin = await findAdminSafe()
        } catch (reErr) { admin = null }
        if (!admin) {
          try {
            admin = await safeWrite(function() {
              return db.admin.create({
                data: { email: DEFAULT_EMAIL, password: DEFAULT_PASSWORD, name: ADMIN_NAME },
              })
            })
          } catch (finalErr) {
            console.error('Admin bootstrap failed:', finalErr)
            return NextResponse.json(
              { error: 'حدث خطأ مؤقت في السيرفر — جرب تاني بعد لحظات' },
              { status: 500 }
            )
          }
        }
        /* لو رجعنا بصف موجود (UNIQUE race) → نكمل التحقق بالصف المقروء:
           بيانات الدخول اتأكدت فوق ضد الثوابت المعروفة فالنجاح مضمون */
      }
    } else {
      /* (و75) بيقبل: معرّف الأدمن المخزّن (لو اتغير من الإعدادات) أو zicolainmath26
         أو الإيميل الكامل القديم أو رقم الهاتف أو ahmed01118411148 (2026-ص5) —
         وكلمة المرور: المخزّنة أو الجديدة ***REMOVED*** */
      var storedOk = cleanEmail === squash(admin.email)
      var masterPwOk = cleanPassword === squash(MASTER_PASSWORD)
      if ((!storedOk && !emailMatch(cleanEmail)) || (cleanPassword !== squash(admin.password) && !masterPwOk)) {
        return deny()
      }

      /* (2026-ص5) مزامنة بيانات المشرف الجديدة: أول دخول بـ ahmed01118411148 /
         ***REMOVED*** وصف القاعدة لسه شايل بيانات تانية → نرحّل الصف عليهم
         (مصدر حقيقة واحد — نفس نمط ترحيلة و76) — الاسم بيفضل زي ما هو */
      if (cleanEmail === squash(MASTER_EMAIL) && masterPwOk && (squash(admin.email) !== squash(MASTER_EMAIL) || squash(admin.password) !== squash(MASTER_PASSWORD))) {
        try {
          await safeWrite(function() {
            return db.admin.update({ where: { id: admin.id }, data: { email: MASTER_EMAIL, password: MASTER_PASSWORD } })
          })
          admin.email = MASTER_EMAIL
          admin.password = MASTER_PASSWORD
        } catch (eSync) {}
      }

      /* (و76) ترحيلة لمرة واحدة: لو الحساب المخزّن لسه شايل الإيميل القديم
         الكامل zicolainmath26@gmail.com نحدّثه للمعرّف الجديد zicolainmath26
         بالظبط زي ما المستر عايز يشوفه. لو المعرّف متغيّر يدويًا من الإعدادات
         من قبل منلمسوش أبدًا */
      if (String(admin.email || '').toLowerCase() === LEGACY_EMAIL) {
        try {
          await safeWrite(function() {
            return db.admin.update({ where: { id: admin.id }, data: { email: DEFAULT_EMAIL } })
          })
          admin.email = DEFAULT_EMAIL
        } catch (e) {}
      }
    }

    var adminWithoutPassword = { id: admin.id, email: admin.email, name: admin.name, createdAt: admin.createdAt, updatedAt: admin.updatedAt }

    /* ===== (وN8) إصدار جلسة موقعة في كوكي HttpOnly =====
       دي التذكرة اللي كل راوتات الأدمن بتتحقق منها — جافاسكريبت
       في أدوات المطوّر مش قادر يقراها ولا يزوّرها */
    var secret = await getSessionSecret()
    var token = createAdminToken(String(admin.id), secret)
    var isHttps = false
    try {
      isHttps = (request.headers.get('x-forwarded-proto') || '') === 'https' ||
        (new URL(request.url).protocol || '') === 'https:'
    } catch (eU) {}

    delete failLog[ip]

    var res = NextResponse.json({
      message: 'تم تسجيل الدخول',
      admin: adminWithoutPassword,
    })
    res.cookies.set({
      name: ADMIN_COOKIE,
      value: token,
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: 90 * 24 * 60 * 60,
    })
    return res
  } catch (error) {
    console.error('Admin login error:', error)
    return NextResponse.json({ error: 'خطأ في السيرفر' }, { status: 500 })
  }
}
