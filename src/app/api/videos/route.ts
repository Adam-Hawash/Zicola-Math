// ============================================================
// /api/videos — قوائم الفيديوهات
// ============================================================
// حماية اللينكات:
//  - الأدمن (adminId صالح) → بيشوف كل البيانات بما فيها url/filePath
//  - أي حد تاني → url و filePath بيترجعوا فاضيين + thumb عن طريق
//    بروكسي /api/video-thumb/[id] (معرف اليوتيوب مش بيظهر)
//  - الزوار غير المسجلين بيشوفوا الفيديوهات المجانية بس
// عمليات الكتابة (POST) للأدمن بس.
// ============================================================
import { NextRequest, NextResponse } from 'next/server'
import { notifyStudents } from '@/lib/notify'
import { notifyParentsOfNewContent } from '@/lib/parent-notify'
import { gradeWhere, storeGrade, displayGrade } from '@/lib/grade-names'
import { db, safeWrite } from '@/lib/db'
import { isAdmin, getStudentAnyStatus, safeThumb, getYouTubeId, mediaIdFromPath, ensureVideoTable } from '@/lib/video-guard'

export const dynamic = 'force-dynamic'

/* اللينك المباشر لملف فيديو (MP4/WebM/M3U8/…) بيتشغل في المشغل العادي
   (من غير أي يوتيوب + إعدادات جودة ظاهرة) — فبيتصنف file مش link خارجي */
function isDirectMedia(u: string): boolean {
  if (!u) return false
  const s = String(u).trim()
  if (!/^https?:\/\//i.test(s) && !s.startsWith('/')) return false
  return /\.(mp4|webm|m3u8|mov|ogg|ogv)(\?.*)?$/i.test(s)
}

function stripVideo(v: { id: string; thumbnail: string; url: string; filePath: string; [k: string]: unknown }) {
  const kind = getYouTubeId(v.url || '') ? 'youtube' : mediaIdFromPath(v.filePath || '') ? 'file' : isDirectMedia(v.url) ? 'file' : v.url ? 'link' : 'none'
  return { ...v, url: '', filePath: '', kind, thumb: safeThumb(v) }
}

export async function GET(request: NextRequest) {
  try {
    /* (و45) ترميم دفاعي لجدول Video — أي عمود ناقص في الإنتاج بيفشل القايمة كلها */
    await ensureVideoTable()
    const { searchParams } = new URL(request.url)
    const grade = searchParams.get('grade')
    const keyword = searchParams.get('keyword')
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')
    const adminId = searchParams.get('adminId')
    const studentId = searchParams.get('studentId')

    const admin = await isAdmin(adminId)
    /* (و10 — طلب المستر الحرفي: «الفديوهات كلها تتضاف لكل الطلاب — لو بسعر
       يتضاف بسعر، لو مش بسعر يتضاف زي ما هو»)
       العلة الجذرية اللي كانت بتخفي الفيديو المدفوع عن الطلاب رغم إن مسار
       الطالب سليم في الكود: getStudentAnyStatus لو فشلت بأي سبب (جلسة قديمة
       بعد ما الطالب اتسجل تاني / طالب اتمسح واتضاف من جديد / خطأ لحظي في
       القاعدة) كانت بترجع null بصمت → النداء بيتحول لوضع الزائر → فيلتر
       price=0 بيشيل كل الدروس المسعّرة من القايمة → الطالب ما يلاقيش
       الفيديو خالص والمستر يفتكر إن التسعير بيخفيه.
       الإصلاح الحاسم: أي نداء جاي بـ studentId يفضل بشخصية طالب في العرض
       مهما حصل — صفر إخفاء صامت. الفيديو المسعّر بيظهر بسعره (كارت مقفول
       + ادفع الآن)، والزائر الحقيقي (من غير studentId خالص) بيفضل شايف
       المجاني بس زي التصميم. حماية اللينكات ثابتة: stripVideo بيشيل
       url/filePath من كل ردود الطلاب، والتشغيل الفعلي محروس بـ
       computePlayback (402 «محتاج تسديد الفيديو ده الأول» قبل الدفع). */
    const studentIdSent = Boolean(String(studentId || '').trim())
    const student = admin ? null : await getStudentAnyStatus(studentId)
    if (studentIdSent && !admin && !student) {
      console.warn('[videos] studentId=' + String(studentId).slice(0, 10) + '… مش موجود في القاعدة — العرض ماشي بشخصية طالب بلا أي إخفاء (و10: كل الفيديوهات لكل الطلاب)')
    }
    const studentContext = Boolean(admin || student || studentIdSent)

    const where: Record<string, unknown> = {}
    if (grade) where.grade = gradeWhere(grade)  // «أولى ثانوي» بتجيب «أولى بكالوريا» كمان — نفس الصف
    if (keyword) {
      where.OR = [
        { title: { contains: keyword } },
      ]
    }
    // (ز18-ب) الزائر بدون حساب → المجاني بس. الطالب المسجل بيشوف كمان
    // الفيديوهات اللي ليها سعر ككروت مقفولة بالسعر (needsPay في البورتال)
    // لحد ما تسديده يتأكد — زي Maths-Genius وشريف بالظبط
    /* (و10) الفلتر ده للزائر الحقيقي فقط — أي نداء بـ studentId ما بيمرش
       منه أبدًا عشان مفيش فيديو يتخفي عن طالب بصمت تاني */
    if (!admin && !studentContext) {
      where.price = 0
      /* (2026-ص5) الحصص البرايفت مستبعدة من **الزائر الحقيقي فقط** (من غير
         studentId) — أما الطالب اللي بيبعت studentId من بوابته بيشوف
         البرايفت المجانية بتاعته في تاب «برايفت» جوه البورتال */
      if (!studentId) {
        where.AND = [
          { title: { not: { contains: 'private' } } },
          { title: { not: { contains: 'برايفت' } } },
          { title: { not: { contains: 'بريفت' } } },
        ]
      }
    }

    const [videos, total] = await Promise.all([
      db.video.findMany({
        where,
        /* (2026-ص) الترتيب اليدوي أولاً (لو المستر رتب الدروس ب▲▼)، وبعدها
           السلوك القديم زي ما هو: الأحدث أولًا. */
        orderBy: [{ sortIndex: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.video.count({ where }),
    ])

    let visibleVideos = videos as any[]
    /* (2026-و29) جدولة المجموعات — على السيرفر خالص:
       فيديو له خطط مجموعات → يشوفه بس أعضاء المجموعات دي، وكل مجموعة
       يشوفه من موعدها. قبل الميعاد الفيديو **مختفي تمامًا** عن طلاب
       المجموعة (بدون عداد — طلب المستر صريح)، وغير أعضاء المجموعات
       المستهدفة ما يشوفوه أصلًا. الفيديو من غير خطط = ظاهر للكل زي ما هو. */
    if (!admin && student) {
      try {
        var schedRows = await db.$queryRawUnsafe('SELECT videoId, groupId, unlockAt FROM VideoGroupSchedule') as any[]
        if (schedRows && schedRows.length > 0) {
          var plansByVideo: Record<string, { groupId: string; unlockAt: string | null }[]> = {}
          for (var ri = 0; ri < schedRows.length; ri++) {
            var row = schedRows[ri]
            var vid = String(row.videoId || '')
            if (!plansByVideo[vid]) plansByVideo[vid] = []
            plansByVideo[vid].push({ groupId: String(row.groupId || ''), unlockAt: row.unlockAt || null })
          }
          var myGroup = String((student as any).groupId || '')
          var nowMs = Date.now()
          visibleVideos = visibleVideos.filter(function (v: any) {
            var plans = plansByVideo[v.id]
            if (!plans || plans.length === 0) return true // من غير جدولة مجموعات = للكل
            if (!myGroup) return false // الفيديو موجه لمجموعات والطالب مش في مجموعة
            for (var pi = 0; pi < plans.length; pi++) {
              if (plans[pi].groupId !== myGroup) continue
              if (!plans[pi].unlockAt) return true // مجموعته من غير ميعاد → ظاهر فورًا
              var t = new Date(plans[pi].unlockAt as string).getTime()
              if (isNaN(t)) return true
              if (nowMs >= t) return true // جه ميعاد مجموعته → ظاهر
              return false // لسه قبل الميعاد → مخفي تمامًا (بدون عداد)
            }
            return false // مجموعته مش مستهدفة في الفيديو ده
          })
        }
      } catch (gErr) {
        console.error('Videos group-schedule filter error:', gErr)
        // فشل الجدولة ما يمنعش عرض الفيديوهات العادية
      }
    }

    /* (2026-د) ترميم مدة الفيديوهات الناقصة من سجلات المشاهدة (قيم منطقية
       10 ثواني..10 ساعات — القيم الوهمية زي 999999 مستبعدة) — الترميم مرة
       واحدة لكل فيديو وبيتخزن في durationSec عشان بادج ⏱ يظهر على الكروت.
       الطلبة بيملوا الباقي أوتوماتيك أول ما يفتحوا الفيديو (تقرير المشغل). */
    try {
      const missingDur = visibleVideos.filter(function (v: any) { return !v.durationSec }).map(function (v: any) { return v.id })
      if (missingDur.length > 0) {
        const progs = await db.videoProgress.findMany({
          where: { videoId: { in: missingDur }, totalSeconds: { gt: 9, lt: 36000 } },
          select: { videoId: true, totalSeconds: true },
        })
        const bestDur: Record<string, number> = {}
        for (const p of progs) {
          const s = Math.round(Number(p.totalSeconds) || 0)
          if (s > (bestDur[p.videoId] || 0)) bestDur[p.videoId] = s
        }
        const durIds = Object.keys(bestDur)
        if (durIds.length > 0) {
          await Promise.all(durIds.map(function (id) {
            return db.video.updateMany({ where: { id: id, durationSec: { lt: bestDur[id] } }, data: { durationSec: bestDur[id] } }).catch(function () {})
          }))
          for (const v of visibleVideos) {
            if (bestDur[v.id]) v.durationSec = bestDur[v.id]
          }
        }
      }
    } catch (durErr) {
      console.error('Videos duration backfill error:', durErr)
    }

    const safeVideos = admin ? visibleVideos : visibleVideos.map(stripVideo)

    return NextResponse.json({
      videos: safeVideos,
      total: admin ? total : visibleVideos.length,
      page,
      pageSize,
      totalPages: Math.ceil((admin ? total : visibleVideos.length) / pageSize),
      /* (و10) تشخيص صريح بشخصية العارض — عشان أي بلاغ جاي يتبص عليه فورًا:
         admin = لوحة الأدمن / student = طالب بالجلسة أو حتى بجلسة مرفوتة
         (العرض كامل بلا إخفاء) / guest = زائر حقيقي من غير studentId */
      viewerMode: admin ? 'admin' : (student || studentIdSent ? 'student' : 'guest'),
    })
  } catch (error: any) {
    console.error('Videos fetch error:', error)
    return NextResponse.json({ error: 'قائمة الفيديوهات ما قدرتش تتحمل — السبب التقني: ' + String((error && error.message) || error).slice(0, 160) }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  /* (و45) رسالة خطأ عربية وصفية — المستر لازم يعرف السبب الحقيقي،
     مفيش «في مشكلة» من غير سبب */
  const errOut = (msg: string, status = 500) => NextResponse.json({ error: msg }, { status })
  try {
    const body = await request.json()
    const { title, url, grade, filePath, fileType, thumbnail, price, adminId } = body

    // الكتابة للأدمن بس
    if (!(await isAdmin(adminId))) {
      return errOut('مسموح للأدمن بس — سجل الدخول من الأول', 401)
    }

    if (!title || !String(title).trim()) {
      return errOut('لازم تكتب عنوان الدرس الأول', 400)
    }
    if (!grade) {
      return errOut('لازم تختار الصف الدراسي الأول', 400)
    }

    // (ملغاة 2026-و4) ميزة «إضافة فيديو من كود HTML» اتلغت بطلب المستر
    // نفسه — الكود كان بيجيب واجهة يوتيوب ومفيش تحكم فعلي في الجودة.
    const finalUrl = String(url || '').trim()

    if (!finalUrl && !filePath) {
      return errOut('لازم لينك فيديو (يوتيوب أو أي موقع) أو ملف فيديو مرفوع — دوس واحدة منهم الأول', 400)
    }

    /* (و104) درس بفيديوهات متعددة:
       - isMulti = المستر معلّم إن الدرس فيه أكتر من فيديو → أول إضافة بنولّد
         groupKey جديد ونجيبه في الرد عشان باقي الإضافات تكمل على نفس الدرس
       - groupKey موجود مسبقًا = «ضيف فيديو للدرس الفلاني» → بنستخدمه زي ما هو
       - orderIndex = ترتيب الفيديو جوه الدرس (١، ٢، ٣…) */
    let finalGroupKey = String(body.groupKey || '').trim().slice(0, 80)
    let isMulti = false
    if (!finalGroupKey && body.isMulti) {
      finalGroupKey = 'les_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
      isMulti = true
    }
    /* (و106) الترقيم من السيرفر مش من العميل — القيمة اللي جاية من الفورم
       كانت length+1 ولو الفورم فاتح من جلسة قديمة أو متزامنتش مع الداتابيز
       بتدي رقم مكرر (حصل فعلًا: فيديوهين رقمهم 4 في نفس الدرس → السهم
       بيبقى بلا تأثير). max(orderIndex) + 1 مضمونة ضد التكرار دايمًا */
    let finalOrder = 0
    if (finalGroupKey) {
      const aggOrder = await db.video.aggregate({ _max: { orderIndex: true }, where: { groupKey: finalGroupKey } })
      const maxOrder = Number((aggOrder._max && (aggOrder._max as { orderIndex: number | null }).orderIndex) || 0)
      finalOrder = maxOrder + 1
    }

    /* (2026-ز19 — طلب المستر الحرفي): «اعكسها خليها بالعكس» — رجّعنا
       «اللي ينزل الجديد يبقى في الأول واللي في الآخر يكون الأقدم» زي ز11
       بالظبط. الفيديو/الدرس الجديد بياخد أصغر رقم ترتيب (minSort-1) فبيطلع
       أول القايمة حتى لو الصف مرتب يدويًا (▲▼).
       أما جزء جديد بيتركب على درس موجود (groupKey) فبياخد ترتيب درسه
       عشان الدرس مايتنقلش من مكانه والأجزاء تفضل متسلسلة جواه.
       (ز19 إصلاح جذري: الكتلة دي كانت بتتنفذ قبل تعريف finalGroupKey/isMulti
       من أيام ز11 — فكانت بترمي ReferenceError وبتتلقط في catch وnewSortIndex
       بيفضل 0 دايمًا — فالفيديو الجديد كان بيروح تحت قايمة ▲▼ اليدوية.
       نقلنا الكتلة بعد التعريفات فبقت شغالة فعلًا لأول مرة.) */
    let newSortIndex = 0
    try {
      let inherited = false
      if (finalGroupKey && !isMulti) {
        const grpPart = await db.video.findFirst({
          where: { groupKey: finalGroupKey },
          orderBy: { sortIndex: 'asc' },
          select: { sortIndex: true },
        })
        if (grpPart && Number(grpPart.sortIndex) !== 0) {
          newSortIndex = Number(grpPart.sortIndex) || 0
          inherited = true
        }
      }
      if (!inherited) {
        const agg = await db.video.aggregate({ _min: { sortIndex: true }, where: { grade: String(grade) } })
        const minSort = Number((agg._min && (agg._min as { sortIndex: number | null }).sortIndex) || 0)
        newSortIndex = minSort - 1
      }
    } catch {}

    /* (و45) الصورة المصغرة الأوتوماتيكية — لو الأدمن ماحطش صورة وفيه لينك
       يوتيوب: بنخزّن صورة الفيديو من i.ytimg.com على السيرفر كمان
       (hqdefault) عشان تظهر في كل الشاشات من غير خطوة إضافية */
    let finalThumb = String(thumbnail || '').trim()
    if (!finalThumb) {
      const ytId = getYouTubeId(finalUrl)
      if (ytId) finalThumb = 'https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg'
    }

    /* (و45) ترميم دفاعي لجدول Video قبل الكتابة — درس و43: أي عمود ناقص
       في الإنتاج بيفشل الـ INSERT بصمت، فبنضمن الجدول كامل الأول */
    await ensureVideoTable()

    let video: any = null
    try {
      video = await safeWrite(function () {
        return db.video.create({
          data: {
            title: String(title).trim(),
            url: finalUrl,
            grade: storeGrade(grade),
            filePath: filePath || '',
            fileType: fileType || '',
            thumbnail: finalThumb,
            price: Number(price) || 0,
            groupKey: finalGroupKey,
            orderIndex: finalOrder,
            sortIndex: newSortIndex,
          },
        })
      })
    } catch (createErr: any) {
      /* (و45) ترجمة أخطاء Prisma/Turso لأسباب عربية مفهومة */
      const code = String(createErr && createErr.code ? createErr.code : '')
      const raw = String((createErr && createErr.message) || createErr || '')
      console.error('Video create error:', raw)
      if (code === 'P2021') {
        return errOut('جدول الفيديوهات مش موجود في قاعدة البيانات — دوس حفظ تاني بعد ثانية (الترميم الأوتوماتيك هيشتغل)، ولو فضلت المشكلة كلمني', 500)
      }
      if (code === 'P2022' || raw.indexOf('no such column') !== -1) {
        return errOut('في عمود ناقص في جدول الفيديوهات بالقاعدة — جرب تاني بعد ثانية (الترميم الأوتوماتيك بيتكفل)، ولو فضلت المشكلة كلمني', 500)
      }
      if (raw.indexOf('database is locked') !== -1 || raw.indexOf('SQLITE_BUSY') !== -1) {
        return errOut('قاعدة البيانات كانت مشغولة لحظة الحفظ — جرب تاني كام ثانية وهتنجح', 503)
      }
      return errOut('الفيديو ما اتضافش — السبب التقني: ' + (raw.slice(0, 160) || 'غير معروف'), 500)
    }

    /* (2026-فيديو) إشعار فيديو جديد — للطلاب وأولياء الأمور في صف الفيديو.
       أي فشل صامت — الفيديو اضاف أصلًا */
    try {
      await notifyStudents({ grade: String(grade || ''), type: 'video', title: '🎬 فيديو جديد: ' + String(title).trim(), body: 'اتضاف فيديو جديد لصفك — الحق اتفرج عليه من تاب الدروس' })
      await notifyParentsOfNewContent({ grade: String(grade || ''), kind: 'video', title: String(title).trim(), body: 'نزل فيديو جديد لصف ابنك — شوفه من شاشة ولي الأمر' })
    } catch (nE) {}

    return NextResponse.json({ message: 'Video added', video }, { status: 201 })
  } catch (error: any) {
    const raw = String((error && error.message) || error || '')
    console.error('Video create error:', raw)
    if (raw.indexOf('JSON') !== -1 || raw.indexOf('json') !== -1) {
      return errOut('البيانات المتبعتة مش سليمة — جرب تحمّل الصفحة تاني وتعبّي الفورم من الأول', 400)
    }
    return errOut('الفيديو ما اتضافش — السبب التقني: ' + raw.slice(0, 160), 500)
  }
}
