// @ts-nocheck
import { createClient } from "@libsql/client";
import { primaryGradeCanonical, normalizeGrade } from "./grade-names";
export function makeLibsqlClient() {
  var dbUrl = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "";
  var authToken = process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN || "";
  if (!dbUrl) return null;
  return createClient({ url: dbUrl, authToken: authToken || void 0 });
}
export var SCHEMA_TABLES = [
  "CREATE TABLE IF NOT EXISTS StudentGroup (id TEXT PRIMARY KEY, name TEXT NOT NULL, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS VideoGroupSchedule (id TEXT PRIMARY KEY, videoId TEXT NOT NULL, groupId TEXT NOT NULL, unlockAt DATETIME, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  'CREATE TABLE IF NOT EXISTS Admin (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, name TEXT NOT NULL DEFAULT "Admin", createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  'CREATE TABLE IF NOT EXISTS Student (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, password TEXT NOT NULL DEFAULT "", grade TEXT NOT NULL, status TEXT NOT NULL DEFAULT "pending", parentName TEXT NOT NULL DEFAULT "", parentPhone TEXT NOT NULL DEFAULT "", loginCount INTEGER NOT NULL DEFAULT 0, lastLogin DATETIME, isPaidAccess INTEGER NOT NULL DEFAULT 0, deviceId TEXT NOT NULL DEFAULT "", deviceFp TEXT NOT NULL DEFAULT "", deviceTraits TEXT NOT NULL DEFAULT "", creationDeviceId TEXT NOT NULL DEFAULT "", creationDeviceFp TEXT NOT NULL DEFAULT "", deviceType TEXT NOT NULL DEFAULT "", allowAllDevices INTEGER NOT NULL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  'CREATE TABLE IF NOT EXISTS StudentActivity (id TEXT PRIMARY KEY, studentId TEXT NOT NULL, action TEXT NOT NULL, details TEXT DEFAULT "", createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (studentId) REFERENCES Student(id) ON DELETE CASCADE)',
  'CREATE TABLE IF NOT EXISTS Video (id TEXT PRIMARY KEY, title TEXT NOT NULL, url TEXT DEFAULT "", filePath TEXT DEFAULT "", fileType TEXT DEFAULT "", thumbnail TEXT DEFAULT "", grade TEXT NOT NULL, price REAL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  'CREATE TABLE IF NOT EXISTS Homework (id TEXT PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL DEFAULT "", filePath TEXT DEFAULT "", fileType TEXT DEFAULT "", thumbnail TEXT DEFAULT "", answerKeyPath TEXT DEFAULT "", answerKeyType TEXT DEFAULT "", grade TEXT NOT NULL, questions TEXT DEFAULT "", createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  'CREATE TABLE IF NOT EXISTS Exam (id TEXT PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL DEFAULT "", filePath TEXT DEFAULT "", fileType TEXT DEFAULT "", thumbnail TEXT DEFAULT "", answerKeyPath TEXT DEFAULT "", answerKeyType TEXT DEFAULT "", grade TEXT NOT NULL, questions TEXT DEFAULT "", passScore REAL DEFAULT 50, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  "CREATE TABLE IF NOT EXISTS ExamResult (id TEXT PRIMARY KEY, examId TEXT NOT NULL, studentId TEXT NOT NULL, score REAL DEFAULT 0, maxScore REAL DEFAULT 100, submittedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, answers TEXT DEFAULT '', writingGrades TEXT DEFAULT '', FOREIGN KEY (studentId) REFERENCES Student(id) ON DELETE CASCADE, FOREIGN KEY (examId) REFERENCES Exam(id) ON DELETE CASCADE)",
  'CREATE TABLE IF NOT EXISTS Announcement (id TEXT PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL DEFAULT "", grade TEXT NOT NULL, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  "CREATE TABLE IF NOT EXISTS Discussion (id TEXT PRIMARY KEY, studentId TEXT NOT NULL, studentName TEXT NOT NULL, grade TEXT NOT NULL, content TEXT NOT NULL, isAdminReply INTEGER NOT NULL DEFAULT 0, likes INTEGER NOT NULL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  'CREATE TABLE IF NOT EXISTS SiteConfig (id TEXT PRIMARY KEY, key TEXT NOT NULL UNIQUE, value TEXT DEFAULT "", updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  'CREATE TABLE IF NOT EXISTS Media (id TEXT PRIMARY KEY, filename TEXT NOT NULL, filePath TEXT NOT NULL, fileType TEXT NOT NULL, fileSize TEXT DEFAULT "", data TEXT DEFAULT "", category TEXT DEFAULT "general", createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  "CREATE TABLE IF NOT EXISTS VideoProgress (id TEXT PRIMARY KEY, studentId TEXT NOT NULL, videoId TEXT NOT NULL, watchedSeconds REAL DEFAULT 0, totalSeconds REAL DEFAULT 0, completed INTEGER NOT NULL DEFAULT 0, lastWatchedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(studentId, videoId))",
  'CREATE TABLE IF NOT EXISTS GalleryImage (id TEXT PRIMARY KEY, title TEXT DEFAULT "", filePath TEXT DEFAULT "", type TEXT DEFAULT "image", videoUrl TEXT DEFAULT "", thumbnail TEXT DEFAULT "", sortOrder INTEGER NOT NULL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  'CREATE TABLE IF NOT EXISTS Payment (id TEXT PRIMARY KEY, studentId TEXT NOT NULL, studentName TEXT DEFAULT "", studentPhone TEXT DEFAULT "", studentGrade TEXT DEFAULT "", method TEXT DEFAULT "", amount REAL DEFAULT 0, videoId TEXT DEFAULT "", videoTitle TEXT DEFAULT "", receiptPath TEXT DEFAULT "", receiptType TEXT DEFAULT "", status TEXT NOT NULL DEFAULT "pending", note TEXT DEFAULT "", reviewedAt DATETIME, reviewedBy TEXT DEFAULT "", createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (studentId) REFERENCES Student(id) ON DELETE CASCADE)',
  'CREATE TABLE IF NOT EXISTS VideoAccess (id TEXT PRIMARY KEY, videoId TEXT NOT NULL, studentId TEXT NOT NULL, grantedBy TEXT NOT NULL DEFAULT "admin", createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(videoId, studentId))',
  'CREATE TABLE IF NOT EXISTS PlayTicket (id TEXT PRIMARY KEY, videoId TEXT NOT NULL, studentId TEXT DEFAULT "", createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, expiresAt DATETIME NOT NULL, consumed INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS Complaint (id TEXT PRIMARY KEY, studentId TEXT DEFAULT "", studentName TEXT DEFAULT "", phone TEXT DEFAULT "", grade TEXT DEFAULT "", message TEXT NOT NULL, summary TEXT DEFAULT "", source TEXT NOT NULL DEFAULT "student", status TEXT NOT NULL DEFAULT "new", reply TEXT DEFAULT "", reviewedAt DATETIME, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  // (2026-و37) حساب ولي الأمر — مربوط بحساب ابنه بـ studentId (زي ما هو في Student.parentPhone)
  'CREATE TABLE IF NOT EXISTS Parent (id TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT "", phone TEXT NOT NULL UNIQUE, password TEXT NOT NULL DEFAULT "", studentId TEXT NOT NULL, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  /* (2026-و79) ولي الأمر بعدة أبناء — كل الأبناء المدموجين في حساب واحد */
  "CREATE TABLE IF NOT EXISTS ParentStudent (id TEXT PRIMARY KEY, parentId TEXT NOT NULL, studentId TEXT NOT NULL, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(parentId, studentId))",
  // (2026-و40) الكتب والملازم — مكتبة PDF للطالب (تاب أدمن + تاب طالب)
  // (و43) sourceUrl: لينك خارجي للكتب الكبيرة — من غير تخزين الملف في قاعدة البيانات
  "CREATE TABLE IF NOT EXISTS Book (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', filePath TEXT NOT NULL DEFAULT '', fileName TEXT NOT NULL DEFAULT '', sourceUrl TEXT NOT NULL DEFAULT '', fileType TEXT NOT NULL DEFAULT 'application/pdf', sizeBytes INTEGER NOT NULL DEFAULT 0, grade TEXT NOT NULL DEFAULT '', createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL)",
  // (2026-و44) الإشعارات — رد الشكوى/الكتب الجديدة/امتحانات وواجبات جديدة
  "CREATE TABLE IF NOT EXISTS Notification (id TEXT PRIMARY KEY, studentId TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'general', title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', read INTEGER NOT NULL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  // (و70) قسم التحديات — فيديو المستر + حلول الطلاب بترتيب الزمن (طلب المستر حرفيًا)
  "CREATE TABLE IF NOT EXISTS Challenge (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT DEFAULT '', videoUrl TEXT DEFAULT '', videoType TEXT DEFAULT 'youtube', active INTEGER NOT NULL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS ChallengeSolution (id TEXT PRIMARY KEY, challengeId TEXT NOT NULL, studentName TEXT NOT NULL, phone TEXT DEFAULT '', content TEXT NOT NULL, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (challengeId) REFERENCES Challenge(id) ON DELETE CASCADE)",
  /* (2026-ز13) ساحة التحدي — منقولة من Maths-Genius (ز13) — غرف الجروبات + اللاعبين + تحدي المستر + الفلاش كاردز
     (2026-و88) timed (بوقت/من غير وقت) + qSeconds (ثواني السؤال الواحد للأسئلة العامة) */
  "CREATE TABLE IF NOT EXISTS BattleRoom (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT DEFAULT '', hostPlayerId TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'lobby', questions TEXT NOT NULL DEFAULT '[]', currentIndex INTEGER NOT NULL DEFAULT 0, questionStartAt TEXT NOT NULL DEFAULT '0', startedAt TEXT DEFAULT '', mode TEXT DEFAULT 'general', difficulty TEXT DEFAULT 'mixed', cardSeconds INTEGER DEFAULT 15, timed INTEGER DEFAULT 1, qSeconds INTEGER DEFAULT 25, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS BattlePlayer (id TEXT PRIMARY KEY, roomId TEXT NOT NULL, name TEXT NOT NULL, token TEXT DEFAULT '', isHost INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, answers TEXT NOT NULL DEFAULT '{}', lastSeen TEXT NOT NULL DEFAULT '0', studentId TEXT DEFAULT '', qIndex INTEGER DEFAULT 0, qStartAt TEXT DEFAULT '', finishedAt TEXT DEFAULT '', finished INTEGER DEFAULT 0, status TEXT DEFAULT 'active', createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS TeacherChallenge (id TEXT PRIMARY KEY, title TEXT NOT NULL, question TEXT NOT NULL, options TEXT NOT NULL DEFAULT '[]', correctIndex INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 30, durationMin INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, closesAt DATETIME, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS ChallengeEntry (id TEXT PRIMARY KEY, challengeId TEXT NOT NULL, studentId TEXT DEFAULT '', name TEXT NOT NULL, isTeacher INTEGER NOT NULL DEFAULT 0, choice INTEGER NOT NULL DEFAULT -1, correct INTEGER NOT NULL DEFAULT 0, timeMs INTEGER NOT NULL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS FlashcardScore (id TEXT PRIMARY KEY, studentId TEXT DEFAULT '', name TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0, correctCount INTEGER NOT NULL DEFAULT 0, totalCards INTEGER NOT NULL DEFAULT 10, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  /* (2026-و66) الخرائط الذهنية التفاعلية */
  "CREATE TABLE IF NOT EXISTS MindMap (id TEXT PRIMARY KEY, videoId TEXT DEFAULT '', title TEXT NOT NULL, sourceType TEXT DEFAULT 'youtube', sourceUrl TEXT DEFAULT '', sourceName TEXT DEFAULT '', data TEXT NOT NULL DEFAULT '{}', createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  /* (2026-و68) بنك أسئلة التحدي — المستر يرفع ملفات → استخراج إنجليزي →
     الطالب ياخد أسئلة عشوائية من كل الملفات + محاولات محفوظة بلوحة ترتيب */
  "CREATE TABLE IF NOT EXISTS ChallengeBankQuestion (id TEXT PRIMARY KEY, fileName TEXT DEFAULT '', question TEXT NOT NULL, options TEXT NOT NULL DEFAULT '[]', correctIndex INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 10, active INTEGER NOT NULL DEFAULT 1, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS ChallengeAttempt (id TEXT PRIMARY KEY, studentId TEXT DEFAULT '', name TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0, correctCount INTEGER NOT NULL DEFAULT 0, totalQuestions INTEGER NOT NULL DEFAULT 10, timeMs INTEGER NOT NULL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  /* (و70-ج) كروت الفلاش بتاعة المستر — «تحدي على الـ flash cards والحاجات
     اللي احنا بنحطها» — الأمام سؤال والظهر إجابة (بالإنجليزي) والطالب
     بيتحدي عليها بنفس مؤقت الفلاش كاردز ولوحة الشرف */
  "CREATE TABLE IF NOT EXISTS FlashcardCard (id TEXT PRIMARY KEY, fileName TEXT DEFAULT '', front TEXT NOT NULL, back TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  /* (و140) قفل محاولات الدخول التصاعدي — في القاعدة مش الذاكرة — الأوقات بالثواني */
  "CREATE TABLE IF NOT EXISTS LoginThrottle (id TEXT PRIMARY KEY, subject TEXT NOT NULL UNIQUE, failCount INTEGER NOT NULL DEFAULT 0, lockStage INTEGER NOT NULL DEFAULT 0, lockedUntilSec INTEGER NOT NULL DEFAULT 0, totalFails INTEGER NOT NULL DEFAULT 0, lastFailAtSec INTEGER NOT NULL DEFAULT 0, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE INDEX IF NOT EXISTS idx_lt_subject ON LoginThrottle(subject)",
  /* (2026-و89) اشتراكات Web Push لولي الأمر — الإشعار الخارجي بقى إشعار براوزر حقيقي
     (مش واتساب — طلب المستر) — كل صف = جهاز مشترك لرقم ولي أمر مطبّع */
  "CREATE TABLE IF NOT EXISTS ParentPushSubscription (id TEXT PRIMARY KEY, parentId TEXT NOT NULL DEFAULT '', endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL DEFAULT '', auth TEXT NOT NULL DEFAULT '', userAgent TEXT NOT NULL DEFAULT '', createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE INDEX IF NOT EXISTS idx_pps_parent ON ParentPushSubscription(parentId)"
];
var SCHEMA_COLUMNS = [
  /* (2026-و38) ميعاد المجموعة — طلب المستر: كل مجموعة لازم ليها وقت */
  ["StudentGroup", "meetingTime", "TEXT", "DEFAULT ''"],
  ["Student", "password", "TEXT", "NOT NULL DEFAULT ''"],
  ["Student", "isPaidAccess", "INTEGER", "NOT NULL DEFAULT 0"],
  ["Student", "parentName", "TEXT", "NOT NULL DEFAULT ''"],
  ["Student", "parentPhone", "TEXT", "NOT NULL DEFAULT ''"],
  ["Student", "deviceId", "TEXT", "NOT NULL DEFAULT ''"],
  ["Student", "deviceFp", "TEXT", "NOT NULL DEFAULT ''"],
  // مكوّنات الجهاز الخام (JSON) — للمطابقة الذكية عند تعرّف نفس الجهاز
  ["Student", "deviceTraits", "TEXT", "NOT NULL DEFAULT ''"],
  // جهاز إنشاء الحساب — ثابت: بيتكتب وقت التسجيل بس والدخول بيتحقق ضده حصريًا
  ["Student", "creationDeviceId", "TEXT", "NOT NULL DEFAULT ''"],
  ["Student", "creationDeviceFp", "TEXT", "NOT NULL DEFAULT ''"],
  ["Student", "deviceType", "TEXT", "NOT NULL DEFAULT ''"],
  ["Student", "allowAllDevices", "INTEGER", "NOT NULL DEFAULT 0"],
  ["Video", "price", "REAL", "DEFAULT 0"],
  ["Video", "fileType", "TEXT", "DEFAULT ''"],
  ["Video", "thumbnail", "TEXT", "DEFAULT ''"],
  // nativeEmbed (كود HTML embed) اتلغت 2026-و4 بطلب المستر — العمود مش بيتضاف في قواعد جديدة
  ["Homework", "questions", "TEXT", "DEFAULT ''"],
  ["Homework", "answerKeyPath", "TEXT", "DEFAULT ''"],
  ["Homework", "answerKeyType", "TEXT", "DEFAULT ''"],
  ["Homework", "thumbnail", "TEXT", "DEFAULT ''"],
  ["Homework", "fileType", "TEXT", "DEFAULT ''"],
  ["Homework", "content", "TEXT", "DEFAULT ''"],
  ["Exam", "questions", "TEXT", "DEFAULT ''"],
  ["Exam", "answerKeyPath", "TEXT", "DEFAULT ''"],
  ["Exam", "answerKeyType", "TEXT", "DEFAULT ''"],
  ["Exam", "thumbnail", "TEXT", "DEFAULT ''"],
  ["Exam", "fileType", "TEXT", "DEFAULT ''"],
  ["Exam", "content", "TEXT", "DEFAULT ''"],
  // نماذج الامتحان العشوائية (JSON array) — كل طالب بيشوف نموذج واحد عشوائي
  ["Exam", "models", "TEXT", "DEFAULT ''"],
  // طريقة التوزيع (2026-و): random = عشوائي ثابت لكل طالب | fixed = نموذج واحد للكل
  ["Exam", "modelMode", "TEXT", "DEFAULT 'random'"],
  ["Exam", "fixedModel", "TEXT", "DEFAULT ''"],
  ["Exam", "passScore", "REAL", "DEFAULT 50"],
  // (2026-و115) نهاية مدة الامتحان — «مدة الامتحان خلصت» ليومين ثم اختفاء تلقائي
  ["Exam", "endsAt", "DATETIME", ""],
  ["ExamResult", "score", "REAL", "DEFAULT 0"],
  ["ExamResult", "maxScore", "REAL", "DEFAULT 100"],
  ["ExamResult", "answers", "TEXT", "DEFAULT ''"],
  ["ExamResult", "writingGrades", "TEXT", "DEFAULT ''"],
  ["Announcement", "content", "TEXT", "DEFAULT ''"],
  ["Discussion", "likes", "INTEGER", "NOT NULL DEFAULT 0"],
  ["Discussion", "isAdminReply", "INTEGER", "NOT NULL DEFAULT 0"],
  ["Media", "data", "TEXT", "DEFAULT ''"],
  ["Media", "category", "TEXT", "DEFAULT 'general'"],
  ["Media", "fileSize", "TEXT", "DEFAULT ''"],
  ["GalleryImage", "type", "TEXT", "DEFAULT 'image'"],
  ["GalleryImage", "videoUrl", "TEXT", "DEFAULT ''"],
  // (و45) صورة مصغرة لعناصر الفيديو في المعرض — أوتوماتيك من اليوتيوب + قابلة للتعديل
  ["GalleryImage", "thumbnail", "TEXT", "DEFAULT ''"],
  ["GalleryImage", "sortOrder", "INTEGER", "NOT NULL DEFAULT 0"],
  ["Payment", "studentPhone", "TEXT", "DEFAULT ''"],
  ["Payment", "studentGrade", "TEXT", "DEFAULT ''"],
  ["Payment", "method", "TEXT", "DEFAULT ''"],
  ["Payment", "receiptType", "TEXT", "DEFAULT ''"],
  ["Payment", "note", "TEXT", "DEFAULT ''"],
  ["Payment", "reviewedAt", "DATETIME", ""],
  ["Payment", "reviewedBy", "TEXT", "DEFAULT ''"],
  // (2026-و29) نظام المجموعات — عمود مجموعة الطالب + استهداف المجموعات للامتحانات والواجبات
  ["Student", "groupId", "TEXT", "DEFAULT ''"],
  /* (و140) خزنة كلمات السر — AES-256-GCM قابل للفك للأدمن فقط */
  ["Student", "passwordEnc", "TEXT", "NOT NULL DEFAULT ''"],
  ["Parent", "passwordEnc", "TEXT", "NOT NULL DEFAULT ''"],
  ["Exam", "targetGroupIds", "TEXT", "DEFAULT ''"],
  ["Homework", "targetGroupIds", "TEXT", "DEFAULT ''"],
  // (و43) الكتب بلينك خارجي — عمود sourceUrl لجدول Book (التخزين على الدرايف مش في القاعدة)
  ["Book", "sourceUrl", "TEXT", "NOT NULL DEFAULT ''"],
  // (2026-ز13) ساحة التحدي — أعمدة إضافية منقولة من Maths-Genius (ز13)
  // (2026-و68-إضافي) فيديو المستر في تحدي المستر — طلب المستر: «يصور فيديو ويعمله
  // في التحديات» — videoUrl: لينك يوتيوب خام أو مسار /api/files/<id> لملف مرفوع،
  // videoType: 'youtube' | 'file' | '' (فاضي = مفيش فيديو — الواجهة بتخفي البلوك)
  ["TeacherChallenge", "videoUrl", "TEXT", "DEFAULT ''"],
  ["TeacherChallenge", "videoType", "TEXT", "DEFAULT ''"],
  /* (و72) السباق الفردي في تحدي الجروبات — كل لاعب ليه مؤقت وسؤال مستقل:
     BattlePlayer.studentId (ربط الحساب + منع العودة بعد الخروج)
     qIndex/qStartAt (سؤالي الحالي وبدايته — تقدم لكل لاعب لوحده)
     finished/finishedAt (خلّص؟ وإمتى — لترتيب «مين خلّص الأول»)
     status (active | left — الخروج من أي مرحلة)
     BattleRoom.startedAt (بداية السباق — ساعة التوقيت) mode/difficulty/cardSeconds (خيارات الغرفة) */
  ["BattlePlayer", "studentId", "TEXT", "DEFAULT ''"],
  ["BattlePlayer", "qIndex", "INTEGER", "DEFAULT 0"],
  ["BattlePlayer", "qStartAt", "TEXT", "DEFAULT ''"],
  ["BattlePlayer", "finishedAt", "TEXT", "DEFAULT ''"],
  ["BattlePlayer", "finished", "INTEGER", "DEFAULT 0"],
  ["BattlePlayer", "status", "TEXT", "DEFAULT 'active'"],
  ["BattleRoom", "startedAt", "TEXT", "DEFAULT ''"],
  ["BattleRoom", "mode", "TEXT", "DEFAULT 'general'"],
  ["BattleRoom", "difficulty", "TEXT", "DEFAULT 'mixed'"],
  ["BattleRoom", "cardSeconds", "INTEGER", "DEFAULT 15"],
  // (2026-و88) وضع التوقيت في تحدي الجروبات — طلب المستر: في الأسئلة العامة
  // «يقدر يحدد السؤال يبقى بوقت ولا من غير وقت ويختار الوقت بتاعه قد ايه»
  ["BattleRoom", "timed", "INTEGER", "DEFAULT 1"],
  ["BattleRoom", "qSeconds", "INTEGER", "DEFAULT 25"]
];
var SCHEMA_FIXES = [
  "UPDATE Student SET password = '' WHERE password IS NULL",
  "UPDATE Student SET isPaidAccess = 0 WHERE isPaidAccess IS NULL",
  "UPDATE Student SET deviceId = '' WHERE deviceId IS NULL",
  "UPDATE Student SET deviceFp = '' WHERE deviceFp IS NULL",
  "UPDATE Student SET creationDeviceId = '' WHERE creationDeviceId IS NULL",
  "UPDATE Student SET creationDeviceFp = '' WHERE creationDeviceFp IS NULL",
  "UPDATE Student SET deviceTraits = '' WHERE deviceTraits IS NULL",
  "UPDATE Student SET deviceType = '' WHERE deviceType IS NULL",
  // ===== (و80) شيل ترحيلات القيم الإجبارية على SiteConfig (براند/أسماء/صور/فيفيكون) =====
  // كانت بتفرض نصوصًا وصورًا محددة في مفاتيح الهوية كل ما بصمة السكيما تتغير (كل نشر)
  // فبتلغي أي تعديل يعمله الأدمن من لوحة التحكم — وده سبب «التغييرات بترجع بعد
  // الـ reload». كل التصحيحات دي (Maths Genius→Zicola، أسماء المستر، صور الهيرو/النافيبار/الفيفيكون)
  // اتنفذت فعلًا على قاعدة الإنتاج من النشرات السابقة فمش محتاجين نكررها —
  // والقراءة في /api/config بقت ترجع قيم الداتابيز زي ما هي من غير أي تعديل.
  // ===== (و71) رابعة وخمسة ابتدائي — طلب المستر: «تضيف لي الصف الرابع
  // الابتدائي اسمه رابعة ابتدائي بالانجليزي Grade 4 وبعديه خمسة ابتدائي
  // Grade 5» — لو grades_data مش موجودة خالص بنكتب الافتراضي بسبعة صفوف،
  // ولو موجودة (حتى لو قديمة من غير رابعة/خامسة) الدمج بيحصل في الكود
  // gradesFromConfig — **ممنوع** نكتب فوق تخصيص الأدمن (idempotent).
  `INSERT INTO SiteConfig (id, key, value, updatedAt) SELECT 'cfg_grades_w71', 'grades_data', '[{"ar":"\u0627\u0644\u0631\u0627\u0628\u0639\u0629 \u0627\u0644\u0627\u0628\u062A\u062F\u0627\u0626\u064A","en":"Grade 4","emoji":"4\uFE0F\u20E3","short":"G4"},{"ar":"\u0627\u0644\u062E\u0627\u0645\u0633\u0629 \u0627\u0644\u0627\u0628\u062A\u062F\u0627\u0626\u064A","en":"Grade 5","emoji":"5\uFE0F\u20E3","short":"G5"},{"ar":"\u0627\u0644\u0633\u0627\u062F\u0633 \u0627\u0644\u0627\u0628\u062A\u062F\u0627\u0626\u064A","en":"Grade 6","emoji":"6\uFE0F\u20E3","short":"G6"},{"ar":"\u0623\u0648\u0644\u0649 \u0625\u0639\u062F\u0627\u062F\u064A","en":"Prep 1","emoji":"1\uFE0F\u20E3","short":"1"},{"ar":"\u062A\u0627\u0646\u064A\u0629 \u0625\u0639\u062F\u0627\u062F\u064A","en":"Prep 2","emoji":"2\uFE0F\u20E3","short":"2"},{"ar":"\u062A\u0627\u0644\u062A\u0629 \u0625\u0639\u062F\u0627\u062F\u064A","en":"Prep 3","emoji":"3\uFE0F\u20E3","short":"3"},{"ar":"\u0623\u0648\u0644\u0649 \u062B\u0627\u0646\u0648\u064A","en":"1 Bac","emoji":"\u{1F171}\uFE0F","short":"1B"}]', CURRENT_TIMESTAMP WHERE NOT EXISTS (SELECT 1 FROM SiteConfig WHERE key = 'grades_data')`,
  // الصفوف الافتراضية في الكود اتحدثت برضه — للقواعد اللي grades_data فيها
  // صفوف مخصصة من الأدمن بنحافظ عليها زي ما هي (الدمج في gradesFromConfig)
  // ===== ترحيل لمرة واحدة (idempotent) =====
  // الحسابات الموجودة اللي ملهاش ربط إنشاء: نثبّت الربط الحالي كـ"جهاز إنشاء"
  // عشان مفيش حساب يتحجب فجأة بعد الترقية. الربط ده بعدها **ثابت** — أي جهاز
  // غريب بيتمنع، والمستر يقدر يعمل "فك الربط" من لوحة التحكم لأي طالب.
  // مستثنى: القيم القديمة الفاشلة (null/undefined/dev_null/none) — الحسابات دي
  // هتتربط بأول جهاز يدخل بيه زي قبل بالظبط.
  "UPDATE Student SET creationDeviceId = deviceId, creationDeviceFp = deviceFp WHERE (creationDeviceId IS NULL OR creationDeviceId = '') AND ((deviceId IS NOT NULL AND deviceId != '' AND deviceId NOT IN ('null','undefined','dev_null','none')) OR (deviceFp IS NOT NULL AND deviceFp != '' AND deviceFp NOT IN ('null','undefined')))",
  "UPDATE Student SET allowAllDevices = 0 WHERE allowAllDevices IS NULL",
  "UPDATE Video SET price = 0 WHERE price IS NULL",
  "UPDATE Exam SET passScore = 50 WHERE passScore IS NULL",
  "UPDATE ExamResult SET score = 0 WHERE score IS NULL",
  "UPDATE ExamResult SET maxScore = 100 WHERE maxScore IS NULL",
  "UPDATE Payment SET amount = 0 WHERE amount IS NULL",
  // ===== (10-b) اسم المطوّر الصحيح «Adam Hawash» (Adam من غير h) — بطلب صاحب
  // المنصة حرفيًا. ترميم و78 القديمة كانت بترجّعه «Adham Hawash» — اتعكس هنا:
  // القيم المخزنة اللي فيها Adham بتتصحح Adam. idempotent: القيم الصح
  // مفيهاش Adham فمش هتتلمس.
  "UPDATE SiteConfig SET value = REPLACE(value, 'Adham Hawash', 'Adam Hawash') WHERE (key LIKE '%made_by%' OR key LIKE '%developer_label%') AND value LIKE '%Adham Hawash%'",
  // ===== (ز16) إزالة تكرار SiteConfig قبل إنشاء الفهرس الفريد — علة 500 في upsert على جداول قديمة
  // بنحتفظ بأحدث صف لكل مفتاح (أكبر rowid) — لو مفيش تكرار الاستعلام مش بيمسح حاجة (idempotent)
  "DELETE FROM SiteConfig WHERE rowid NOT IN (SELECT MAX(rowid) FROM SiteConfig GROUP BY key)"
];
var GRADES_KEY = "grades_data";
var SCHEDULE_KEY = "schedule_data";
var GRADE_S1_CANONICAL = "\u0623\u0648\u0644\u0649 \u062B\u0627\u0646\u0648\u064A";
var GRADE_S1_DEFAULTS = { en: "1 Bac", emoji: "\u{1F171}\uFE0F", short: "1B" };
function normalizeGradeKey(name) {
  var g = String(name || "");
  g = g.replace(/^\s*الصف\s+/u, "");
  g = g.replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627");
  g = g.replace(/\u0649/g, "\u064A");
  g = g.replace(/\u0640/g, "");
  g = g.replace(/[\u064B-\u0652]/g, "");
  g = g.replace(/\s+/g, " ").trim().toLowerCase();
  return g;
}
function isFirstSecondaryGradeName(name) {
  var g = normalizeGradeKey(name);
  if (!g) return false;
  if (g === "\u0627\u0648\u0644\u064A \u062B\u0627\u0646\u0648\u064A" || g === "\u0627\u0648\u0644 \u062B\u0627\u0646\u0648\u064A") return true;
  if (g === "\u0627\u0644\u0627\u0648\u0644 \u0627\u0644\u062B\u0627\u0646\u0648\u064A" || g === "\u0627\u0644\u062B\u0627\u0646\u0648\u064A \u0627\u0644\u0627\u0648\u0644") return true;
  if (g === "1 \u062B\u0627\u0646\u0648\u064A" || g === "\u0661 \u062B\u0627\u0646\u0648\u064A" || g === "\u062B\u0627\u0646\u0648\u064A 1") return true;
  if (g === "first secondary" || g === "first secondary grade" || g === "secondary 1") return true;
  if (g === "\u0627\u0648\u0644\u064A" || g === "\u0627\u0648\u0644") return true;
  return false;
}
function isBaccalaureateGradeName(name) {
  var raw = String(name || "");
  if (raw.indexOf("\u0628\u0643\u0627\u0644\u0648\u0631\u064A\u0627") !== -1) return true;
  var g = normalizeGradeKey(raw);
  if (g.indexOf("\u0628\u0643\u0627\u0644\u0648\u0631\u064A\u0627") !== -1) return true;
  if (/bac{1,2}(ala|alau|cala)/i.test(g)) return true;
  return false;
}
var GRADE_CONTENT_TABLES = [
  ["Video", "grade"],
  ["Homework", "grade"],
  ["Exam", "grade"],
  ["Announcement", "grade"],
  ["Discussion", "grade"],
  ["Book", "grade"],
  ["Student", "grade"],
  ["Complaint", "grade"],
  ["Payment", "studentGrade"]
];
function canonicalPrimaryGrade(name) {
  return primaryGradeCanonical(name);
}
var _gradesMigrationDone = false;
var gradeRenames = [];
function pushGradeRename(from, to) {
  var f = String(from || "").trim();
  var t = String(to || "").trim();
  if (!f || !t || f === t) return;
  for (var i = 0; i < gradeRenames.length; i++) {
    if (gradeRenames[i].from === f) {
      gradeRenames[i].to = t;
      return;
    }
  }
  gradeRenames.push({ from: f, to: t });
}
export async function migrateGradesData(client) {
  if (_gradesMigrationDone) return { changed: false };
  gradeRenames = [];
  var rows;
  try {
    rows = await client.execute({ sql: "SELECT value FROM SiteConfig WHERE key = ? LIMIT 1", args: [GRADES_KEY] });
  } catch (e) {
    return { changed: false };
  }
  if (!rows || !rows.rows || rows.rows.length === 0) {
    _gradesMigrationDone = true;
    return { changed: false };
  }
  var raw = String(rows.rows[0].value || "");
  if (!raw.trim()) {
    _gradesMigrationDone = true;
    return { changed: false };
  }
  var parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    _gradesMigrationDone = true;
    return { changed: false };
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    _gradesMigrationDone = true;
    return { changed: false };
  }
  var hasNonBacS1 = false;
  for (var pre = 0; pre < parsed.length; pre++) {
    var preAr = typeof (parsed[pre] || {}).ar === "string" ? String(parsed[pre].ar) : "";
    if (preAr && !isBaccalaureateGradeName(preAr) && isFirstSecondaryGradeName(preAr)) {
      hasNonBacS1 = true;
      break;
    }
  }
  var out = [];
  var s1Kept = false;
  var removedNames = [];
  var changed = false;
  for (var i = 0; i < parsed.length; i++) {
    var g = parsed[i] || {};
    var ar = typeof g.ar === "string" ? g.ar : "";
    if (isBaccalaureateGradeName(ar)) {
      if (!s1Kept && !hasNonBacS1) {
        s1Kept = true;
        out.push({
          ar: GRADE_S1_CANONICAL,
          en: typeof g.en === "string" && g.en.trim() && !isBaccalaureateGradeName(g.en) ? g.en : GRADE_S1_DEFAULTS.en,
          emoji: typeof g.emoji === "string" && g.emoji.trim() ? g.emoji : GRADE_S1_DEFAULTS.emoji,
          short: typeof g.short === "string" && g.short.trim() ? g.short : GRADE_S1_DEFAULTS.short
        });
        if (ar.trim() && removedNames.indexOf(ar.trim()) === -1) removedNames.push(ar.trim());
        pushGradeRename(ar, GRADE_S1_CANONICAL);
        changed = true;
      } else {
        if (ar.trim() && ar.trim() !== GRADE_S1_CANONICAL && removedNames.indexOf(ar.trim()) === -1) removedNames.push(ar.trim());
        pushGradeRename(ar, GRADE_S1_CANONICAL);
        changed = true;
      }
      continue;
    }
    if (isFirstSecondaryGradeName(ar) || isBaccalaureateGradeName(g.en) && !ar) {
      if (!s1Kept) {
        s1Kept = true;
        var item = {
          ar: GRADE_S1_CANONICAL,
          en: typeof g.en === "string" && g.en.trim() && !isBaccalaureateGradeName(g.en) ? g.en : GRADE_S1_DEFAULTS.en,
          emoji: typeof g.emoji === "string" && g.emoji.trim() ? g.emoji : GRADE_S1_DEFAULTS.emoji,
          short: typeof g.short === "string" && g.short.trim() ? g.short : GRADE_S1_DEFAULTS.short
        };
        if (ar !== GRADE_S1_CANONICAL) {
          if (ar.trim() && removedNames.indexOf(ar.trim()) === -1) removedNames.push(ar.trim());
          pushGradeRename(ar, GRADE_S1_CANONICAL);
          changed = true;
        }
        if (JSON.stringify(item) !== JSON.stringify({ ar, en: g.en, emoji: g.emoji, short: g.short })) changed = true;
        out.push(item);
      } else {
        if (ar.trim() && ar.trim() !== GRADE_S1_CANONICAL && removedNames.indexOf(ar.trim()) === -1) removedNames.push(ar.trim());
        if (ar.trim() && ar.trim() !== GRADE_S1_CANONICAL) pushGradeRename(ar, GRADE_S1_CANONICAL);
        if (ar !== GRADE_S1_CANONICAL) changed = true;
        changed = true;
      }
      continue;
    }
    out.push(g);
  }
  for (var gp = 0; gp < out.length; gp++) {
    var gg = out[gp] || {};
    var gAr = typeof gg.ar === "string" ? gg.ar : "";
    if (!gAr) continue;
    var canon = canonicalPrimaryGrade(gAr);
    if (canon && gAr !== canon.ar) {
      if (gAr.trim() && removedNames.indexOf(gAr.trim()) === -1) removedNames.push(gAr.trim());
      pushGradeRename(gAr, canon.ar);
      out[gp] = {
        ar: canon.ar,
        en: typeof gg.en === "string" && gg.en.trim() ? gg.en : canon.en,
        emoji: typeof gg.emoji === "string" && gg.emoji.trim() ? gg.emoji : canon.emoji,
        short: typeof gg.short === "string" && gg.short.trim() ? gg.short : canon.short
      };
      changed = true;
    }
  }
  var dedupSeen = {};
  var deduped = [];
  for (var dd = 0; dd < out.length; dd++) {
    var dAr = typeof (out[dd] || {}).ar === "string" ? String(out[dd].ar).trim() : "";
    if (!dAr) continue;
    var dKey = normalizeGradeKey(dAr);
    if (dedupSeen[dKey] === void 0) {
      dedupSeen[dKey] = deduped.length;
      deduped.push(out[dd]);
    } else {
      var first = deduped[dedupSeen[dKey]] || {};
      var dup = out[dd] || {};
      if (!String(first.en || "").trim() && String(dup.en || "").trim()) first.en = dup.en;
      if (!String(first.emoji || "").trim() && String(dup.emoji || "").trim()) first.emoji = dup.emoji;
      if (!String(first.short || "").trim() && String(dup.short || "").trim()) first.short = dup.short;
      changed = true;
    }
  }
  out = deduped;
  if (changed) {
    for (var rn = 0; rn < gradeRenames.length; rn++) {
      var oldName = gradeRenames[rn].from;
      var newName = gradeRenames[rn].to;
      for (var t = 0; t < GRADE_CONTENT_TABLES.length; t++) {
        try {
          await client.execute({
            sql: "UPDATE " + GRADE_CONTENT_TABLES[t][0] + " SET " + GRADE_CONTENT_TABLES[t][1] + " = ? WHERE " + GRADE_CONTENT_TABLES[t][1] + " = ?",
            args: [newName, oldName]
          });
        } catch (e) {
        }
      }
    }
    for (var t2 = 0; t2 < GRADE_CONTENT_TABLES.length; t2++) {
      var tbl = GRADE_CONTENT_TABLES[t2][0];
      var col = GRADE_CONTENT_TABLES[t2][1];
      try {
        var dist = await client.execute("SELECT DISTINCT " + col + " AS g FROM " + tbl);
        if (dist && dist.rows) {
          for (var d = 0; d < dist.rows.length; d++) {
            var val = String(dist.rows[d].g || "");
            var trimmed = val.trim();
            if (!trimmed || trimmed === GRADE_S1_CANONICAL) continue;
            var s1Family = isFirstSecondaryGradeName(trimmed) || isBaccalaureateGradeName(trimmed);
            var primaryCanon = canonicalPrimaryGrade(trimmed);
            if (s1Family || primaryCanon && primaryCanon.ar !== trimmed) {
              var target = s1Family ? GRADE_S1_CANONICAL : primaryCanon.ar;
              try {
                await client.execute({ sql: "UPDATE " + tbl + " SET " + col + " = ? WHERE " + col + " = ?", args: [target, val] });
              } catch (e2) {
              }
            }
          }
        }
      } catch (e3) {
      }
    }
    try {
      await client.execute({ sql: "UPDATE SiteConfig SET value = ?, updatedAt = CURRENT_TIMESTAMP WHERE key = ?", args: [JSON.stringify(out), GRADES_KEY] });
    } catch (e4) {
      return { changed: false };
    }
    try {
      var schRes = await client.execute({ sql: "SELECT value FROM SiteConfig WHERE key = ? LIMIT 1", args: [SCHEDULE_KEY] });
      var schRaw = schRes && schRes.rows && schRes.rows[0] ? String(schRes.rows[0].value || "") : "";
      if (schRaw.trim()) {
        var sch = JSON.parse(schRaw);
        if (Array.isArray(sch)) {
          var schChanged = false;
          for (var sd = 0; sd < sch.length; sd++) {
            var day = sch[sd] || {};
            if (!Array.isArray(day.slots)) continue;
            for (var ss = 0; ss < day.slots.length; ss++) {
              var slotGrade = String((day.slots[ss] || {}).grade || "");
              if (!slotGrade) continue;
              var slotTrim = slotGrade.trim();
              if (slotTrim !== GRADE_S1_CANONICAL && (isFirstSecondaryGradeName(slotGrade) || isBaccalaureateGradeName(slotGrade))) {
                day.slots[ss].grade = GRADE_S1_CANONICAL;
                schChanged = true;
              } else {
                var slotCanon = canonicalPrimaryGrade(slotGrade);
                if (slotCanon && slotTrim !== slotCanon.ar) {
                  day.slots[ss].grade = slotCanon.ar;
                  schChanged = true;
                }
              }
            }
          }
          if (schChanged) {
            await client.execute({ sql: "UPDATE SiteConfig SET value = ?, updatedAt = CURRENT_TIMESTAMP WHERE key = ?", args: [JSON.stringify(sch), SCHEDULE_KEY] });
          }
        }
      }
    } catch (e5) {
    }
    return { changed: true, removedNames, keptName: GRADE_S1_CANONICAL };
  }
  _gradesMigrationDone = true;
  return { changed: false };
}
var _gradeRowsMigrationDone = false;
export async function migrateGradeRows(client) {
  if (_gradeRowsMigrationDone) return { changed: false, migrated: 0, tables: 0, renamed: [] };
  var migrated = 0;
  var tablesScanned = 0;
  var renamed = [];
  for (var t = 0; t < GRADE_CONTENT_TABLES.length; t++) {
    var tbl = GRADE_CONTENT_TABLES[t][0];
    var col = GRADE_CONTENT_TABLES[t][1];
    try {
      var dist = await client.execute("SELECT DISTINCT " + col + " AS g FROM " + tbl);
      if (!dist || !dist.rows) continue;
      tablesScanned++;
      for (var d = 0; d < dist.rows.length; d++) {
        var val = String(dist.rows[d].g || "");
        if (!val.trim()) continue;
        var canonical = normalizeGrade(val);
        if (!canonical || canonical === val) continue;
        try {
          await client.execute({ sql: "UPDATE " + tbl + " SET " + col + " = ? WHERE " + col + " = ?", args: [canonical, val] });
          migrated++;
          renamed.push({ table: tbl, column: col, from: val, to: canonical });
        } catch (eUp) {
        }
      }
    } catch (eTbl) {
    }
  }
  _gradeRowsMigrationDone = true;
  return { changed: migrated > 0, migrated, tables: tablesScanned, renamed };
}
export var SCHEMA_INDEXES = [
  "CREATE INDEX IF NOT EXISTS idx_student_activity_student ON StudentActivity(studentId)",
  "CREATE INDEX IF NOT EXISTS idx_student_activity_action ON StudentActivity(studentId, action, createdAt)",
  "CREATE INDEX IF NOT EXISTS idx_exam_result_student ON ExamResult(studentId)",
  "CREATE INDEX IF NOT EXISTS idx_exam_result_exam ON ExamResult(examId)",
  "CREATE INDEX IF NOT EXISTS idx_student_status_grade ON Student(status, grade)",
  "CREATE INDEX IF NOT EXISTS idx_hw_result_student ON HomeworkResult(studentId)",
  "CREATE INDEX IF NOT EXISTS idx_video_progress_student ON VideoProgress(studentId)",
  "CREATE INDEX IF NOT EXISTS idx_student_created ON Student(createdAt)",
  "CREATE INDEX IF NOT EXISTS idx_activity_created ON StudentActivity(createdAt)",
  "CREATE INDEX IF NOT EXISTS idx_student_group ON Student(groupId)",
  "CREATE INDEX IF NOT EXISTS idx_vgs_video ON VideoGroupSchedule(videoId)",
  "CREATE INDEX IF NOT EXISTS idx_vgs_group ON VideoGroupSchedule(groupId)",
  "CREATE INDEX IF NOT EXISTS idx_parent_student ON Parent(studentId)",
  "CREATE INDEX IF NOT EXISTS idx_notification_student ON Notification(studentId, read)",
  "CREATE INDEX IF NOT EXISTS idx_notification_created ON Notification(createdAt)",
  // (ز16) فهرس فريد على مفتاح الكونفج — بدون ON CONFLICT فريد، upsert بيفشل 500 على الجداول القديمة
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_siteconfig_key_unique ON SiteConfig(key)"
];
export var CORE_TABLES = ["Admin", "Student", "StudentActivity", "Video", "Homework", "Exam", "ExamResult", "Announcement", "Discussion", "SiteConfig", "Media", "VideoProgress", "GalleryImage", "Payment", "VideoAccess", "Complaint", "Parent", "Book", "Notification", "Challenge", "ChallengeSolution", "BattleRoom", "BattlePlayer", "TeacherChallenge", "ChallengeEntry", "FlashcardScore", "MindMap", "ChallengeBankQuestion", "ChallengeAttempt", "FlashcardCard"];
var SCHEMA_HASH_KEY = "schema_heal_hash_v2_z13_arena";
var REPAIR_CURSOR_KEY = "schema_repair_cursor_v1";
var REPAIR_UNIT_BUDGET = 22;
import { createHash } from "crypto";
var _schemaVerifiedInProcess = false;
function currentSchemaHash() {
  var joined = SCHEMA_TABLES.join("||") + "##" + SCHEMA_COLUMNS.map(function(c) {
    return c.join(".");
  }).join("|") + "##" + SCHEMA_FIXES.join("##") + "##" + SCHEMA_INDEXES.join("##");
  return createHash("md5").update(joined).digest("hex").substring(0, 12);
}
async function execTolerant(client, sql, meta, results) {
  for (var attempt = 0; attempt < 2; attempt++) {
    try {
      await client.execute(sql);
      if (results) results.push(Object.assign({ ok: true }, meta));
      return;
    } catch (e) {
      var msg = String(e && e.message || "");
      if (msg.indexOf("duplicate") !== -1 || msg.indexOf("already exists") !== -1) return;
      if (attempt === 0) {
        await new Promise(function(r) {
          setTimeout(r, 250);
        });
        continue;
      }
      if (results) results.push(Object.assign({ ok: false, error: msg }, meta));
    }
  }
}
export async function ensureSchema(client, opts) {
  var force = !!(opts && opts.force);
  var results = [];
  if (!force && _schemaVerifiedInProcess) {
    return { missing: [], repaired: false, skipped: true, memo: true, results: [] };
  }
  if (!force) {
    try {
      var flagRes = await client.execute({
        sql: "SELECT value FROM SiteConfig WHERE key = ? LIMIT 1",
        args: [SCHEMA_HASH_KEY]
      });
      var stored = flagRes && flagRes.rows && flagRes.rows.length > 0 ? String(flagRes.rows[0].value || "") : "";
      if (stored && stored === currentSchemaHash()) {
        _schemaVerifiedInProcess = true;
        _gradeRowsMigrationDone = true;
        try {
          var gmFast = await migrateGradesData(client);
          if (gmFast && gmFast.changed) {
            results.push({ gradesMigration: gmFast });
            console.log("[ensure-schema] grades_data cleanup:", JSON.stringify(gmFast));
          }
        } catch (eGmFast) {
        }
        return { missing: [], repaired: false, skipped: true, results: [] };
      }
    } catch (e) {
    }
  }
  var curHash = currentSchemaHash();
  var cursorI = 0;
  try {
    var curRes = await client.execute({
      sql: "SELECT value FROM SiteConfig WHERE key = ? LIMIT 1",
      args: [REPAIR_CURSOR_KEY]
    });
    var curRaw = curRes && curRes.rows && curRes.rows.length > 0 ? String(curRes.rows[0].value || "") : "";
    if (curRaw) {
      var parsedCur = JSON.parse(curRaw);
      if (parsedCur && parsedCur.ph === curHash && typeof parsedCur.i === "number" && parsedCur.i >= 0) {
        cursorI = parsedCur.i;
      }
    }
  } catch (eCur) {
  }
  if (!cursorI) {
    try {
      var hashRes = await client.execute({
        sql: "SELECT value FROM SiteConfig WHERE key = ? LIMIT 1",
        args: [SCHEMA_HASH_KEY]
      });
      var hashStored = hashRes && hashRes.rows && hashRes.rows.length > 0 ? String(hashRes.rows[0].value || "") : "";
      if (hashStored && hashStored === curHash) {
        _schemaVerifiedInProcess = true;
        _gradeRowsMigrationDone = true;
        return { missing: [], repaired: false, skipped: true, results: [] };
      }
    } catch (eH2) {
    }
  }
  var plan = [];
  plan.push({
    cost: 2,
    run: function() {
      return migrateGradesData(client).then(function(gm) {
        if (gm && gm.changed) {
          results.push({ gradesMigration: gm });
          console.log("[ensure-schema] grades_data cleanup:", JSON.stringify(gm));
        }
      });
    }
  });
  plan.push({
    cost: 10,
    run: function() {
      return migrateGradeRows(client).then(function(gr) {
        if (gr && gr.changed) {
          results.push({ gradeRowsMigration: gr });
          console.log("[ensure-schema] grade rows migration:", JSON.stringify(gr));
        }
      });
    }
  });
  for (var ti = 0; ti < SCHEMA_TABLES.length; ti++) {
    ;
    (function(sql) {
      var name = sql.match(/CREATE TABLE IF NOT EXISTS (\w+)/)?.[1];
      plan.push({ cost: 1, run: function() {
        return execTolerant(client, sql, { table: name }, results);
      } });
    })(SCHEMA_TABLES[ti]);
  }
  for (var ci = 0; ci < SCHEMA_COLUMNS.length; ci++) {
    ;
    (function(c) {
      var sql = "ALTER TABLE " + c[0] + " ADD COLUMN " + c[1] + " " + c[2] + " " + c[3];
      plan.push({ cost: 1, run: function() {
        return execTolerant(client, sql, { table: c[0], column: c[1] }, results);
      } });
    })(SCHEMA_COLUMNS[ci]);
  }
  for (var fi = 0; fi < SCHEMA_FIXES.length; fi++) {
    ;
    (function(sql) {
      plan.push({ cost: 1, run: function() {
        return client.execute(sql).catch(function() {
        });
      } });
    })(SCHEMA_FIXES[fi]);
  }
  for (var xi = 0; xi < SCHEMA_INDEXES.length; xi++) {
    ;
    (function(sql) {
      plan.push({ cost: 1, run: function() {
        return execTolerant(client, sql, { index: sql }, results);
      } });
    })(SCHEMA_INDEXES[xi]);
  }
  if (cursorI >= plan.length) cursorI = 0;
  var budget = REPAIR_UNIT_BUDGET;
  var idx = cursorI;
  while (idx < plan.length && budget > 0) {
    var unit = plan[idx];
    try {
      await unit.run();
    } catch (eUnit) {
    }
    budget -= unit.cost || 1;
    idx++;
  }
  var completed = idx >= plan.length;
  if (completed) {
    _schemaVerifiedInProcess = true;
    _gradesMigrationDone = true;
    _gradeRowsMigrationDone = true;
    try {
      await client.execute({
        sql: "INSERT INTO SiteConfig (id, key, value, updatedAt) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = CURRENT_TIMESTAMP",
        args: ["schema_heal_hash", SCHEMA_HASH_KEY, curHash]
      });
    } catch (uErr) {
    }
    try {
      await client.execute({ sql: "DELETE FROM SiteConfig WHERE key = ?", args: [REPAIR_CURSOR_KEY] });
    } catch (dErr) {
    }
  } else {
    var curVal = JSON.stringify({ i: idx, ph: curHash });
    try {
      await client.execute({
        sql: "INSERT INTO SiteConfig (id, key, value, updatedAt) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = CURRENT_TIMESTAMP",
        args: ["schema_repair_cursor", REPAIR_CURSOR_KEY, curVal]
      });
    } catch (uErr2) {
    }
  }
  return {
    missing: [],
    repaired: true,
    partial: !completed,
    repairProgress: { done: idx, total: plan.length, completed },
    results
  };
}
