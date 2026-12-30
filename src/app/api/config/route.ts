// @ts-nocheck
import { NextResponse } from "next/server";
import { db, safeWrite } from "@/lib/db";
import { verifyAdminRequest } from "@/lib/admin-session";
import { rateLimitRequest, clientIp } from "@/lib/rate-limit";
import { getSiteConfigRaw, invalidateSiteConfigCache } from "@/lib/site-config";
var DEFAULTS = {
  // === Navbar ===
  /* (و72) الهوية الجديدة للنافبار: Zicola In Math — في الاتجاهين */
  navbar_brand: "Zicola In Math",
  navbar_subtitle: "\u0645\u0633\u062A\u0631 \u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646",
  /* (و71) النسخ الإنجليزية لكل نصوص الأدمن — الطالب لما يحول الإنجليزي
     يشوفها، والمستر يعدلها من لوحة التحكم (كل خانة عربي تحتها خانة إنجليزي) */
  navbar_brand_en: "Zicola In Math",
  /* (و73) التهجئة الرسمية: Mister كاملة (Mr) مش الاختصار الغلط — وShaban من غير c (و72) */
  navbar_subtitle_en: "Mr. Ahmed Shaban",
  // === Hero Section ===
  hero_badge: "\u0645\u0646\u0635\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u0645\u062A\u0643\u0627\u0645\u0644\u0629 | Comprehensive Learning Platform",
  hero_badge_en: "Comprehensive Learning Platform",
  /* (و73) هوية الهيرو الجديدة زي الصورة المرجعية: سطر أبيض ضخم «مستر الماث»
     وسطر أزرق سماوي «م/أحمد شعبان» — بتفضل قابلة للتغيير من لوحة الأدمن */
  hero_title_line1: "\u0645\u0633\u062A\u0631 \u0627\u0644\u0645\u0627\u062B",
  hero_title_line1_en: "Mr. Math",
  hero_title_line2: "\u0645/\u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646",
  /* (و72) التهجئة الرسمية: Shaban (من غير c) — (و73) الاسم لوحده من غير by */
  hero_title_line2_en: "Mr. Ahmed Shaban",
  /* (و70) صورة الهيرو = مستر طالع من السحابة — الصورة الرسمية **الكاملة** (و71)
     من غير أي قص: المستر طالع من سحابة وإسمه تحتها (zicola-full) */
  instructor_photo: "/images/the-scholar-full.png",
  /* (و70) صورة النافيبار = صورة المستر الرسمية (كحلي) — منفصلة عن الهيرو */
  navbar_photo: "/images/the-scholar-nav.png",
  /* (و70) فيفيكون المنصة = صورة المستر الرسمية */
  favicon_url: "/images/the-scholar-favicon.png",
  /* (و70) الفيديو التعريفي في أعلى الصفحة الرئيسية (لينك يوتيوب أو ملف مرفوع)
     — فاضي = القسم مش بيظهر خالص */
  intro_video_url: "",
  /* (Z-4) الفيديو التعريفي عن المستر — بيظهر تحت فيديو «إزاي تستخدم المنصة»
     وقبل قسم المعرض — نفس المنطق بالظبط، فاضي = القسم مخفي */
  teacher_video_url: "",
  /* (و73-B2) نص زرار CTA الأزرق في الهيرو — قابل للتغيير من لوحة الأدمن
     (عربي + إنجليزي زي باقي نصوص الهيرو) */
  hero_cta_text: "\u0627\u0639\u0645\u0644 \u062D\u0633\u0627\u0628\u0643",
  hero_cta_text_en: "Create Account",
  hero_subtitle: "\u064A\u0628\u0642\u0649 \u0645\u0639\u0627\u064A\u0627 \u0627\u0644\u0645\u0627\u062B \u0645\u0634 \u062D\u0641\u0638 \u0642\u0648\u0627\u0646\u064A\u0646 \u0648\u062E\u0637\u0648\u0627\u062A \u0628\u0633 \u2014 \u0647\u064A\u062A\u0639\u0644\u0645 \u0625\u0632\u0627\u064A \u064A\u0641\u0643\u0631 \u0648\u064A\u0631\u062A\u0628 \u0648\u064A\u062D\u0644 \u0628\u062B\u0642\u0629. \u0647\u0646\u062B\u0628\u062A \u0644\u0647 \u0625\u0646 \u0627\u0644\u0645\u0627\u062B \u0644\u063A\u0629 \u0645\u0646\u0637\u0642\u064A\u0629 \u0633\u0647\u0644\u0629 \u0648\u0645\u0645\u062A\u0639\u0629\u060C \u0648\u0647\u064A\u0628\u0642\u0649 \u062F\u0627\u064A\u0645\u064B\u0627 \u0645\u0633\u062A\u0639\u062F \u0644\u0623\u064A \u0627\u0645\u062A\u062D\u0627\u0646.",
  hero_subtitle_en: "We make math simple and fun! Algebra, Geometry, Formulas, Cheat Sheets \u2014 weekly homework, regular exams, and continuous tracking of your academic progress.",
  hero_stat1_value: "8+",
  hero_stat1_label: "\u0635\u0641\u0648\u0641 \u062F\u0631\u0627\u0633\u064A\u0629",
  hero_stat1_label_en: "Grade Levels",
  hero_stat2_value: "100+",
  hero_stat2_label: "\u062F\u0631\u0648\u0633 \u0641\u064A\u062F\u064A\u0648",
  hero_stat2_label_en: "Video Lessons",
  hero_stat3_value: "24/7",
  hero_stat3_label: "\u0645\u062A\u0627\u0628\u0639\u0629",
  hero_stat3_label_en: "Progress Tracking",
  hero_developer_url: "https://prime-developer-portfolio-11.vercel.app",
  hero_developer_label: "Hero Developer",
  /* (10-b) توقيع المطور الرسمي بالظبط «Developed by Adam Hawash» — Adam من غير h
     بطلب صاحب المنصة (الترميم القديمة و78 كانت بترجّعه Adham — اتعكس تحت) */
  footer_made_by_label: "Developed by Adam Hawash",
  prime_developer_url: "https://prime-developer-portfolio-11.vercel.app",
  // === Schedule Page ===
  schedule_title: "\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0633\u0646\u062A\u0631",
  schedule_title_en: "Center Schedule",
  schedule_subtitle: "\u062C\u062F\u0648\u0644 \u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u062D\u0635\u0635 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A\u0629 \u0644\u0643\u0644 \u0627\u0644\u0635\u0641\u0648\u0641 \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629 \u2014 \u0627\u062E\u062A\u0631 \u0627\u0644\u064A\u0648\u0645 \u0627\u0644\u0645\u0646\u0627\u0633\u0628 \u0644\u0643 \u0648\u062A\u0627\u0628\u0639 \u0645\u0648\u0639\u062F \u062D\u0635\u062A\u0643",
  schedule_subtitle_en: "Weekly class schedule for all grades \u2014 pick the day that suits you and catch your class on time",
  schedule_badge: "\u062C\u062F\u0648\u0644 \u0627\u0644\u062D\u0635\u0635 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A",
  schedule_badge_en: "Weekly Class Schedule",
  schedule_footer_note: "\u062C\u0645\u064A\u0639 \u0627\u0644\u0645\u0648\u0627\u0639\u064A\u062F \u0628\u062A\u0648\u0642\u064A\u062A \u0627\u0644\u0642\u0627\u0647\u0631\u0629. \u0644\u0648 \u0639\u0646\u062F\u0643 \u0623\u064A \u0627\u0633\u062A\u0641\u0633\u0627\u0631 \u0639\u0646 \u0645\u0648\u0639\u062F \u062D\u0635\u062A\u0643 \u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627 \u0639\u0628\u0631 \u0648\u0627\u062A\u0633\u0627\u0628.",
  schedule_brand: "Zicola In Math",
  schedule_data: "",
  /* (ص7) حصص البرايفت — نفس شكل schedule_data بيبقى في قسم منفصل في آخر
     صفحة مواعيد السنتر، بيتضاف من لوحة الأدمن (GradesSchedulePanel) */
  private_schedule_data: "",
  // === Instructor ===
  instructor_name: "\u0645\u0633\u062A\u0631 \u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646",
  instructor_name_en: "Mr. Ahmed Shaban",
  instructor_title: "Mathematics Specialist | \u0645\u0639\u0644\u0645 \u0627\u0644\u0631\u064A\u0627\u0636\u064A\u0627\u062A \u0627\u0644\u0645\u062A\u062E\u0635\u0635",
  instructor_title_en: "Mathematics Specialist",
  /* (و70) instructor_photo و navbar_photo و favicon_url متعارفين فوق في
     قسم Hero — ممنوع تكرارهم هنا عشان ما يفضيوش القيم */
  // === Features Section ===
  features_title: "\u0644\u0645\u0627\u0630\u0627 \u062A\u062E\u062A\u0627\u0631\u0646\u0627\u061F",
  features_title_en: "Why Choose Us?",
  features_subtitle: "\u0646\u0642\u062F\u0651\u0645 \u0644\u0643 \u062A\u062C\u0631\u0628\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u0641\u0631\u064A\u062F\u0629 \u062A\u062C\u0645\u0639 \u0628\u064A\u0646 \u0627\u0644\u0634\u0631\u062D \u0627\u0644\u0645\u0628\u0633\u0637 \u0648\u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u0639\u0645\u0644\u064A \u0641\u064A Algebra, Geometry, and More",
  features_subtitle_en: "A unique learning experience combining simple explanations and hands-on practice across Algebra, Geometry, and More",
  feature1_title: "\u0634\u0631\u062D \u0645\u0628\u0633\u0637",
  feature1_title_en: "Simplified Explanations",
  feature1_desc: "\u0634\u0631\u062D \u0648\u0627\u0636\u062D \u0648\u0645\u0628\u0633\u0637 \u0644\u0643\u0644 \u062F\u0631\u0633 \u0631\u064A\u0627\u0636\u064A\u0627\u062A \u0628\u0637\u0631\u064A\u0642\u0629 \u062A\u0633\u0627\u0639\u062F \u0627\u0644\u0637\u0627\u0644\u0628 \u0639\u0644\u0649 \u0627\u0644\u0641\u0647\u0645 \u0627\u0644\u0633\u0631\u064A\u0639 \u0648\u0627\u0644\u0627\u0633\u062A\u064A\u0639\u0627\u0628 \u0627\u0644\u0639\u0645\u064A\u0642 \u0644\u0645\u0641\u0627\u0647\u064A\u0645 Algebra \u0648 Geometry \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629.",
  feature1_desc_en: "Clear, simplified explanation for every math lesson that helps students understand quickly and master the core Algebra and Geometry concepts.",
  feature2_title: "\u0641\u0647\u0645 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
  feature2_title_en: "Deep Understanding",
  feature2_desc: "\u0646\u0631\u0643\u0651\u0632 \u0639\u0644\u0649 \u0641\u0647\u0645 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0631\u064A\u0627\u0636\u064A\u0629 \u0645\u0646 \u0627\u0644\u062C\u0630\u0648\u0631 \u0648\u0644\u064A\u0633 \u0627\u0644\u062D\u0641\u0638 \u0641\u0642\u0637\u060C \u0645\u0645\u0627 \u064A\u0628\u0646\u064A \u0642\u062F\u0631\u0629 \u062D\u0642\u064A\u0642\u064A\u0629 \u0639\u0644\u0649 \u062D\u0644 \u0623\u064A \u0645\u0633\u0623\u0644\u0629 \u0641\u064A Formulas \u0648 Problem Solving.",
  feature2_desc_en: "We focus on understanding math from the roots, not memorization \u2014 building real problem-solving power for Formulas and Problem Solving.",
  feature3_title: "\u062D\u0644 \u0627\u0644\u0645\u0633\u0627\u0626\u0644",
  feature3_title_en: "Step-by-Step Solutions",
  feature3_desc: "\u062D\u0644 \u062E\u0637\u0648\u0629 \u0628\u062E\u0637\u0648\u0629 \u0644\u0644\u0645\u0633\u0627\u0626\u0644 \u0627\u0644\u0645\u0639\u0642\u062F\u0629 \u0645\u0639 Cheat Sheets \u0648\u0645\u0644\u062E\u0635\u0627\u062A \u0628\u0635\u0631\u064A\u0629 \u062A\u0633\u0647\u0651\u0644 \u0627\u0644\u0641\u0647\u0645 \u0648\u0627\u0644\u062A\u0630\u0643\u0651\u0631.",
  feature3_desc_en: "Step-by-step solutions for complex problems, with Cheat Sheets and visual summaries that make understanding and recall easier.",
  feature4_title: "\u062A\u062D\u0636\u064A\u0631 \u0648\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
  feature4_title_en: "Reviews & Exams",
  feature4_desc: "\u062A\u062D\u0636\u064A\u0631 \u0634\u0627\u0645\u0644 \u0648\u0645\u0631\u0627\u062C\u0639\u0627\u062A \u062F\u0648\u0631\u064A\u0629 \u0648\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A \u0623\u0633\u0628\u0648\u0639\u064A\u0629 \u0644\u0636\u0645\u0627\u0646 \u0627\u0644\u062A\u0641\u0648\u0651\u0642 \u0648\u0627\u0644\u0627\u0633\u062A\u0639\u062F\u0627\u062F \u0627\u0644\u0643\u0627\u0645\u0644 \u0644\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u0629.",
  feature4_desc_en: "Comprehensive preparation, regular reviews, and weekly exams to guarantee excellence and full readiness for final exams.",
  // === Grades Section ===
  grades_title: "\u0627\u0644\u0633\u0646\u0648\u0627\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629",
  grades_title_en: "Academic Years",
  grades_subtitle: "\u0627\u062E\u062A\u0631 \u0635\u0641\u0643 \u0627\u0644\u062F\u0631\u0627\u0633\u064A \u0644\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A \u0627\u0644\u0645\u062E\u0635\u0635 \u0644\u0643",
  grades_subtitle_en: "Choose your grade to reach the learning content made for you",
  // === Tips Section ===
  tips_badge: "\u0646\u0635\u0627\u0626\u062D \u0644\u0644\u062A\u0641\u0648\u0651\u0642",
  tips_badge_en: "Tips for Excellence",
  tips_title: "\u0646\u0635\u0627\u0626\u062D \u0627\u0644\u0645\u0633\u062A\u0631",
  tips_title_en: "Teacher's Tips",
  tips_subtitle: "\u0646\u0635\u0627\u0626\u062D \u0630\u0647\u0628\u064A\u0629 \u0645\u0646 \u0645\u0633\u062A\u0631 \u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646 \u0644\u0644\u062A\u0641\u0648\u0651\u0642 \u0641\u064A \u0627\u0644\u0631\u064A\u0627\u0636\u064A\u0627\u062A",
  tips_subtitle_en: "Golden advice from Mr. Ahmed Shaban to excel in mathematics",
  tips_card1_title: "\u062D\u062F\u062F \u0648\u0642\u062A \u064A\u0648\u0645\u064A \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629",
  tips_card1_title_en: "Set Daily Review Time",
  tips_card1_desc: "\u062E\u0635\u0635 20-30 \u062F\u0642\u064A\u0642\u0629 \u0643\u0644 \u064A\u0648\u0645 \u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0645\u0627 \u062A\u0639\u0644\u0645\u062A\u0647. \u0627\u0644\u0627\u0633\u062A\u0645\u0631\u0627\u0631\u064A\u0629 \u0647\u064A \u0645\u0641\u062A\u0627\u062D \u0627\u0644\u062A\u0641\u0648\u0651\u0642 \u0641\u064A \u0627\u0644\u0631\u064A\u0627\u0636\u064A\u0627\u062A.",
  tips_card1_desc_en: "Dedicate 20-30 minutes every day to review what you learned. Consistency is the key to excellence in mathematics.",
  tips_card2_title: "\u0631\u0643\u0632 \u0639\u0644\u0649 \u0627\u0644\u0641\u0647\u0645 \u0648\u0644\u064A\u0633 \u0627\u0644\u062D\u0641\u0638",
  tips_card2_title_en: "Focus on Understanding, Not Memorization",
  tips_card2_desc: "\u062D\u0627\u0648\u0644 \u0641\u0647\u0645 \u0644\u0645\u0627\u0630\u0627 \u0648\u0644\u064A\u0633 \u0643\u064A\u0641 \u0641\u0642\u0637. \u0627\u0644\u0641\u0647\u0645 \u0627\u0644\u0639\u0645\u064A\u0642 \u064A\u0628\u0642\u064A \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0629 \u0644\u0641\u062A\u0631\u0629 \u0623\u0637\u0648\u0644 \u0648\u064A\u0633\u0627\u0639\u062F\u0643 \u0641\u064A \u062D\u0644 \u0645\u0633\u0627\u0626\u0644 \u062C\u062F\u064A\u062F\u0629.",
  tips_card2_desc_en: "Try to understand why, not just how. Deep understanding keeps knowledge longer and helps you solve new problems.",
  tips_card3_title: "\u062D\u0644 \u0645\u0633\u0627\u0626\u0644 \u0625\u0636\u0627\u0641\u064A\u0629 \u0643\u0644 \u064A\u0648\u0645",
  tips_card3_title_en: "Solve Extra Problems Daily",
  tips_card3_desc: "\u0644\u0627 \u062A\u0643\u062A\u0641\u064A \u0628\u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A \u0641\u0642\u0637. \u062D\u0644 \u0645\u0633\u0627\u0626\u0644 \u0625\u0636\u0627\u0641\u064A\u0629 \u0645\u0646 \u0627\u0644\u0643\u062A\u0627\u0628 \u0627\u0644\u0645\u062F\u0631\u0633\u064A \u0644\u062A\u0639\u0632\u064A\u0632 \u0645\u0647\u0627\u0631\u0627\u062A\u0643.",
  tips_card3_desc_en: "Do not stop at homework. Solve extra problems from the textbook to strengthen your skills.",
  tips_card4_title: "\u0644\u0627 \u062A\u062A\u0631\u062F\u062F \u0641\u064A \u0627\u0644\u0633\u0624\u0627\u0644",
  tips_card4_title_en: "Never Hesitate to Ask",
  tips_card4_desc: "\u0625\u0630\u0627 \u0644\u0645 \u062A\u0641\u0647\u0645 \u0634\u064A\u0626\u0627\u064B \u0627\u0633\u0623\u0644 \u0641\u0648\u0631\u0627\u064B. \u0627\u0644\u0633\u0624\u0627\u0644 \u0627\u0644\u062C\u064A\u062F \u0647\u0648 \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0641\u0647\u0645 \u0627\u0644\u0639\u0645\u064A\u0642.",
  tips_card4_desc_en: "If you do not understand something, ask immediately. A good question is the start of deep understanding.",
  // === Guide Section ===
  guide_badge: "\u062F\u0644\u064A\u0644\u0643 \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A",
  guide_badge_en: "Learning Guide",
  guide_title: "\u0643\u064A\u0641 \u062A\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0645\u0646\u0635\u0629\u061F",
  guide_title_en: "How to Use the Platform",
  guide_subtitle: "\u0633\u062A \u062E\u0637\u0648\u0627\u062A \u0628\u0633\u064A\u0637\u0629 \u0644\u062A\u0628\u062F\u0623 \u0631\u062D\u0644\u062A\u0643 \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u0641\u064A Zicola In Math",
  guide_subtitle_en: "Six simple steps to begin your learning journey with Zicola In Math",
  guide_card1_title: "\u062A\u0633\u062C\u064A\u0644 \u062D\u0633\u0627\u0628\u0643",
  guide_card1_title_en: "Register",
  guide_card1_desc: "\u0623\u0646\u0634\u0626 \u062D\u0633\u0627\u0628\u0643 \u0641\u064A \u0627\u0644\u0645\u0646\u0635\u0629 \u0628\u0633\u0631\u0639\u0629 \u0648\u0633\u0647\u0648\u0644\u0629. \u0627\u062E\u062A\u0631 \u0635\u0641\u0651\u0643 \u0627\u0644\u062F\u0631\u0627\u0633\u064A \u0648\u0627\u0628\u062F\u0623 \u0631\u062D\u0644\u062A\u0643 \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u0641\u0648\u0631\u0627\u064B.",
  guide_card1_desc_en: "Create your account quickly and easily. Pick your grade and start your learning journey right away.",
  guide_card2_title: "\u0645\u0634\u0627\u0647\u062F\u0629 \u0627\u0644\u062F\u0631\u0648\u0633",
  guide_card2_title_en: "Watch Lessons",
  guide_card2_desc: "\u062A\u0627\u0628\u0639 \u0634\u0631\u0648\u062D\u0627\u062A \u0645\u0628\u0633\u0651\u0637\u0629 \u0648\u0645\u062A\u0633\u0644\u0633\u0644\u0629 \u0644\u0643\u0644 \u062F\u0631\u0633 \u0631\u064A\u0627\u0636\u064A\u0627\u062A \u0628\u0623\u0633\u0644\u0648\u0628 \u062A\u0641\u0627\u0639\u0644\u064A \u064A\u062C\u0639\u0644 \u0627\u0644\u0641\u0647\u0645 \u0623\u0633\u0647\u0644.",
  guide_card2_desc_en: "Follow simplified, sequential video explanations for every lesson in an interactive style that makes understanding easier.",
  guide_card3_title: "\u062D\u0644 \u0627\u0644\u0648\u0627\u062C\u0628\u0627\u062A",
  guide_card3_title_en: "Homework",
  guide_card3_desc: "\u0623\u0643\u0645\u0644 \u0648\u0627\u062C\u0628\u0627\u062A\u0643 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064A\u0629 \u0648\u062D\u0644\u0651 \u0627\u0644\u062A\u0645\u0627\u0631\u064A\u0646 \u0644\u062A\u062B\u0628\u064A\u062A \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0648\u0627\u062E\u062A\u0628\u0627\u0631 \u0641\u0647\u0645\u0643.",
  guide_card3_desc_en: "Complete your weekly homework and exercises to lock in knowledge and test your understanding.",
  guide_card4_title: "\u0623\u062F\u0627\u0621 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A",
  guide_card4_title_en: "Take Exams",
  guide_card4_desc: "\u0634\u0627\u0631\u0643 \u0641\u064A \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u0648\u0631\u064A\u0629 \u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0645\u0633\u062A\u0648\u0627\u064A\u0643 \u0648\u0627\u0644\u0627\u0633\u062A\u0639\u062F\u0627\u062F \u0644\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u0629.",
  guide_card4_desc_en: "Take the periodic exams to track your level and prepare for the final exams.",
  guide_card5_title: "\u0628\u0637\u0627\u0642\u0627\u062A \u062A\u0639\u0644\u064A\u0645\u064A\u0629",
  guide_card5_title_en: "Flashcards",
  guide_card5_desc: "\u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0648\u0627\u0644\u0642\u0648\u0627\u0646\u064A\u0646 \u0627\u0644\u0631\u064A\u0627\u0636\u064A\u0629 \u0628\u0634\u0643\u0644 \u0633\u0631\u064A\u0639.",
  guide_card5_desc_en: "Use flashcards to review math terms and formulas quickly.",
  guide_card6_title: "\u062A\u062D\u062F\u064A\u0627\u062A \u0648\u0645\u0633\u0627\u0628\u0642\u0627\u062A",
  guide_card6_title_en: "Challenges",
  guide_card6_desc: "\u062A\u0646\u0627\u0641\u0633 \u0645\u0639 \u0632\u0645\u0644\u0627\u0626\u0643 \u0641\u064A \u062A\u062D\u062F\u064A\u0627\u062A \u0631\u064A\u0627\u0636\u064A\u0629 \u0645\u0645\u062A\u0639\u0629 \u0648\u0627\u0631\u0628\u062D \u0645\u0631\u0627\u0643\u0632 \u0645\u062A\u0642\u062F\u0645\u0629.",
  guide_card6_desc_en: "Compete with your classmates in fun math challenges and climb the leaderboard.",
  // === Gallery ===
  gallery_title: "\u0635\u0648\u0631 \u0637\u0644\u0627\u0628\u064A \u0627\u0644\u0623\u0639\u0632\u0627\u0621",
  gallery_title_en: "My Beloved Students",
  gallery_subtitle: "\u0644\u062D\u0638\u0627\u062A \u0645\u0645\u064A\u0632\u0629 \u0645\u0646 \u0631\u062D\u0644\u062A\u0646\u0627 \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A\u0629",
  gallery_subtitle_en: "Special moments from our educational journey",
  // === Social Links ===
  social_facebook: "",
  social_whatsapp_channel: "",
  social_instagram: "",
  social_youtube: "",
  // === WhatsApp Button ===
  whatsapp_number: "201000000000",
  // === Footer ===
  footer_brand: "Zicola In Math",
  footer_brand_en: "Zicola In Math",
  footer_copyright: "\u062C\u0645\u064A\u0639 \u0627\u0644\u062D\u0642\u0648\u0642 \u0645\u062D\u0641\u0648\u0638\u0629 \u0644\u0640 \u0623\u062F\u0647\u0645 \u062D\u0648\u0627\u0634",
  footer_copyright_en: "All rights reserved to Adam Hawash",
  // === Favicon ===
  favicon_url: "",
  // === Tips Section Background ===
  tips_bg_image: "",
  // === Tips Section Center Image ===
  tips_section_image: "",
  // === API Keys ===
  resend_api_key: "",
  // === Payment Numbers (shown to students) ===
  payment_vodafone_cash: "",
  payment_instapay: "",
  payment_fawry: "",
  // === (Z-30) القبول التلقائي للطلاب الجدد — طلب المستر: مفعّل افتراضيًا في كل المنصات ===
  // '1' = الطالب الجديد بيتقبل تلقائيًا ويدخل المنصة فورًا بعد التسجيل
  // '0' = الوضع القديم: الطالب بيتسجل pending وبيستنى موافقة الأدمن
  student_auto_approve: "1"
};
var SECRET_KEY_PATTERN_CFG = /apikey|secret|token|password|webhook|private|bearer|credential|vapidprivate/i;
export async function GET(request) {
  try {
    var configs = await getSiteConfigRaw();
    var map = Object.assign({}, DEFAULTS, configs);
    /* التحصين v2: مفاتيح الأسرار (سر جلسة الأدمن، مفاتيح API...) عمرها ما تخرج
       في response عام — كان ممكن يفتح باب تزوير جلسة الأدمن */
    for (var sk in map) {
      if (SECRET_KEY_PATTERN_CFG.test(String(sk || ""))) map[sk] = "";
    }
    var res = NextResponse.json(map);
    var isFresh = false;
    try {
      isFresh = new URL(request.url).searchParams.has("fresh");
    } catch (eU) {
    }
    res.headers.set("Cache-Control", isFresh ? "private, no-store" : "public, s-maxage=60, stale-while-revalidate=300");
    return res;
  } catch (error) {
    console.error("Config fetch error:", error);
    var errRes = NextResponse.json(Object.assign({}, DEFAULTS));
    errRes.headers.set("Cache-Control", "private, no-store");
    return errRes;
  }
}
export async function PUT(request) {
  try {
    /* التحصين v2: تعديل إعدادات المنصة للأدمن بس + 10 طلبات كتابة/دقيقة */
    var cfgAdmin = await verifyAdminRequest();
    if (!cfgAdmin) {
      return NextResponse.json({ error: "غير مصرح — تسجيل دخول الأدمن مطلوب" }, { status: 401 });
    }
    var cfgBlocked = rateLimitRequest(request, {
      key: "config-put:ip:" + clientIp(request),
      limit: 10,
      message: "طلبات كتابة كتيرة أوي — استنى دقيقة"
    });
    if (cfgBlocked) return cfgBlocked;
    var body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
    }
    var keys = Object.keys(body);
    /* (و158) إصلاح «خطأ في الحفظ: 400 طلب كبير أوي» بطلب المستر: لوحة
       الإعدادات بتضغط حفظ فبتنبعت بيها كل مفاتيح الكونفج المقروءة —
       ومع كثرة المفاتيح المحفوظة في القاعدة العدد بيعدي 80 فالطلب بيرفض
       غلط. السقف بقى 300 مفتاح — لسه محدود ضد أي تلاعب وبياخد كل مفاتيح
       المنصة الفعلية */
    if (keys.length > 300) {
      return NextResponse.json({ error: "طلب كبير أوي" }, { status: 400 });
    }
    for (var ki = 0; ki < keys.length; ki++) {
      if (String(keys[ki]).length > 120) {
        return NextResponse.json({ error: "مفتاح غير صالح" }, { status: 400 });
      }
      if (String(body[keys[ki]]).length > 400000) {
        return NextResponse.json({ error: "قيمة كبيرة أوي" }, { status: 400 });
      }
    }
    var BATCH = 8;
    for (var start = 0; start < keys.length; start += BATCH) {
      var batch = keys.slice(start, start + BATCH);
      await Promise.all(batch.map(function(key) {
        var value = body[key];
        if (key === "error" || key === "defaults" || key === "grades_data" || key === "schedule_data" || key === "favicon_reset_v1") return Promise.resolve();
        return safeWrite(/* @__PURE__ */ (function(k, v) {
          return function() {
            return db.siteConfig.upsert({
              where: { key: k },
              update: { value: v, updatedAt: /* @__PURE__ */ new Date() },
              create: { key: k, value: v }
            });
          };
        })(key, value));
      }));
    }
    invalidateSiteConfigCache();
    return NextResponse.json({ message: "Config updated" });
  } catch (error) {
    console.error("Config update error:", error);
    return NextResponse.json({ error: "Failed to update config", detail: error.message, code: error.code }, { status: 500 });
  }
}
