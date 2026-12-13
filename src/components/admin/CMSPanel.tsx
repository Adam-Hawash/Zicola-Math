"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, Upload, Loader2, Image as ImageIcon, Trash2, Link2, Layout, GraduationCap, Compass, Lightbulb, BookOpen, Globe, CalendarClock, PlusCircle } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { PlatformLoader } from "@/components/PlatformLoader";
import { chunkedUpload } from "@/lib/chunked-upload";
var TEXT_SECTIONS = [
  {
    id: "navbar",
    title: "\u0634\u0631\u064A\u0637 \u0627\u0644\u062A\u0646\u0642\u0644",
    titleEn: "Navbar",
    icon: Layout,
    fields: [
      { key: "navbar_brand", label: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0648\u0642\u0639 \u0641\u064A \u0627\u0644\u0646\u0627\u0641\u0628\u0627\u0631", type: "text" },
      { key: "navbar_subtitle", label: "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0641\u0631\u0639\u064A \u0641\u064A \u0627\u0644\u0646\u0627\u0641\u0628\u0627\u0631", type: "text" }
    ]
  },
  {
    id: "hero",
    title: "\u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u0631\u0626\u064A\u0633\u064A",
    titleEn: "Hero Section",
    icon: GraduationCap,
    fields: [
      { key: "hero_badge", label: "\u0634\u0627\u0631\u0629 \u0627\u0644\u0628\u0637\u0644 | Hero Badge", type: "text" },
      { key: "hero_title_line1", label: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0628\u0637\u0644 \u0633\u0637\u0631 1", type: "text" },
      { key: "hero_title_line2", label: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0628\u0637\u0644 \u0633\u0637\u0631 2", type: "text" },
      { key: "hero_subtitle", label: "\u0646\u0635 \u0627\u0644\u0628\u0637\u0644 | Hero Subtitle", type: "textarea" },
      { key: "hero_cta_text", label: "\u0646\u0635 \u0632\u0631\u0627\u0631 \u0627\u0644\u0628\u0637\u0644 | Hero CTA", type: "text" },
      { key: "hero_stat1_value", label: "\u0625\u062D\u0635\u0627\u0626\u064A\u0629 1 \u0627\u0644\u0642\u064A\u0645\u0629", type: "text" },
      { key: "hero_stat1_label", label: "\u0625\u062D\u0635\u0627\u0626\u064A\u0629 1 \u0627\u0644\u062A\u0633\u0645\u064A\u0629", type: "text" },
      { key: "hero_stat2_value", label: "\u0625\u062D\u0635\u0627\u0626\u064A\u0629 2 \u0627\u0644\u0642\u064A\u0645\u0629", type: "text" },
      { key: "hero_stat2_label", label: "\u0625\u062D\u0635\u0627\u0626\u064A\u0629 2 \u0627\u0644\u062A\u0633\u0645\u064A\u0629", type: "text" },
      { key: "hero_stat3_value", label: "\u0625\u062D\u0635\u0627\u0626\u064A\u0629 3 \u0627\u0644\u0642\u064A\u0645\u0629", type: "text" },
      { key: "hero_stat3_label", label: "\u0625\u062D\u0635\u0627\u0626\u064A\u0629 3 \u0627\u0644\u062A\u0633\u0645\u064A\u0629", type: "text" },
      { key: "instructor_name", label: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0639\u0644\u0645 | Instructor Name", type: "text" },
      { key: "instructor_title", label: "\u0644\u0642\u0628 \u0627\u0644\u0645\u0639\u0644\u0645 | Instructor Title", type: "text" },
      { key: "hero_developer_url", label: "\u0631\u0627\u0628\u0637 Hero Developer Portfolio", type: "text" },
      { key: "prime_developer_url", label: "\u0631\u0627\u0628\u0637 Prime Developer (Powered by)", type: "text" },
      { key: "hero_developer_label", label: "\u0643\u0644\u0645\u0629 Hero Developer (\u0627\u0644\u0646\u0635 \u0627\u0644\u0638\u0627\u0647\u0631)", type: "text" },
      { key: "footer_made_by_label", label: "\u0643\u0644\u0645\u0629 Made by ... (\u0627\u0644\u0646\u0635 \u0627\u0644\u0638\u0627\u0647\u0631 \u0641\u064A \u0627\u0644\u0641\u0648\u062A\u0631)", type: "text" }
    ]
  },
  {
    id: "features",
    title: "\u0642\u0633\u0645 \u0627\u0644\u0645\u0645\u064A\u0632\u0627\u062A",
    titleEn: "Features Section",
    icon: BookOpen,
    fields: [
      { key: "features_title", label: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0642\u0633\u0645", type: "text" },
      { key: "features_subtitle", label: "\u0648\u0635\u0641 \u0627\u0644\u0642\u0633\u0645", type: "textarea" },
      { key: "feature1_title", label: "\u0645\u064A\u0632\u0629 1 \u0627\u0644\u0639\u0646\u0648\u0627\u0646", type: "text" },
      { key: "feature1_desc", label: "\u0645\u064A\u0632\u0629 1 \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "feature2_title", label: "\u0645\u064A\u0632\u0629 2 \u0627\u0644\u0639\u0646\u0648\u0627\u0646", type: "text" },
      { key: "feature2_desc", label: "\u0645\u064A\u0632\u0629 2 \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "feature3_title", label: "\u0645\u064A\u0632\u0629 3 \u0627\u0644\u0639\u0646\u0648\u0627\u0646", type: "text" },
      { key: "feature3_desc", label: "\u0645\u064A\u0632\u0629 3 \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "feature4_title", label: "\u0645\u064A\u0632\u0629 4 \u0627\u0644\u0639\u0646\u0648\u0627\u0646", type: "text" },
      { key: "feature4_desc", label: "\u0645\u064A\u0632\u0629 4 \u0627\u0644\u0648\u0635\u0641", type: "textarea" }
    ]
  },
  {
    id: "grades",
    title: "\u0627\u0644\u0633\u0646\u0648\u0627\u062A \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629",
    titleEn: "Grades Section",
    icon: BookOpen,
    fields: [
      { key: "grades_title", label: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0642\u0633\u0645", type: "text" },
      { key: "grades_subtitle", label: "\u0648\u0635\u0641 \u0627\u0644\u0642\u0633\u0645", type: "textarea" }
    ]
  },
  {
    id: "schedule",
    title: "\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0633\u0646\u062A\u0631",
    titleEn: "Schedule Page",
    icon: CalendarClock,
    fields: [
      { key: "schedule_title", label: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0635\u0641\u062D\u0629", type: "text" },
      { key: "schedule_badge", label: "\u0634\u0627\u0631\u0629 \u0627\u0644\u0635\u0641\u062D\u0629", type: "text" },
      { key: "schedule_subtitle", label: "\u0648\u0635\u0641 \u0627\u0644\u0635\u0641\u062D\u0629", type: "textarea" },
      { key: "schedule_brand", label: "\u0627\u0633\u0645 \u0627\u0644\u0628\u0631\u0627\u0646\u062F \u062A\u062D\u062A \u0627\u0644\u0639\u0646\u0648\u0627\u0646", type: "text" },
      { key: "schedule_footer_note", label: "\u0645\u0644\u0627\u062D\u0638\u0629 \u0627\u0644\u0641\u0648\u062A\u0631", type: "textarea" },
      { key: "schedule_data", label: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0648\u0627\u0639\u064A\u062F (JSON) - \u0627\u062A\u0631\u0643\u0647 \u0641\u0627\u0631\u063A \u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0629", type: "textarea" }
    ]
  },
  {
    id: "tips",
    title: "\u0646\u0635\u0627\u0626\u062D \u0627\u0644\u0623\u0633\u062A\u0627\u0630",
    titleEn: "Tips Section",
    icon: Lightbulb,
    fields: [
      { key: "tips_badge", label: "\u0634\u0627\u0631\u0629 \u0627\u0644\u0642\u0633\u0645", type: "text" },
      { key: "tips_title", label: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0642\u0633\u0645", type: "text" },
      { key: "tips_subtitle", label: "\u0648\u0635\u0641 \u0627\u0644\u0642\u0633\u0645", type: "textarea" },
      { key: "tips_card1_title", label: "\u0646\u0635\u064A\u062D\u0629 1 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "tips_card1_title_en", label: "\u0646\u0635\u064A\u062D\u0629 1 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "tips_card1_desc", label: "\u0646\u0635\u064A\u062D\u0629 1 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "tips_card2_title", label: "\u0646\u0635\u064A\u062D\u0629 2 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "tips_card2_title_en", label: "\u0646\u0635\u064A\u062D\u0629 2 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "tips_card2_desc", label: "\u0646\u0635\u064A\u062D\u0629 2 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "tips_card3_title", label: "\u0646\u0635\u064A\u062D\u0629 3 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "tips_card3_title_en", label: "\u0646\u0635\u064A\u062D\u0629 3 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "tips_card3_desc", label: "\u0646\u0635\u064A\u062D\u0629 3 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "tips_card4_title", label: "\u0646\u0635\u064A\u062D\u0629 4 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "tips_card4_title_en", label: "\u0646\u0635\u064A\u062D\u0629 4 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "tips_card4_desc", label: "\u0646\u0635\u064A\u062D\u0629 4 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" }
    ]
  },
  {
    id: "guide",
    title: "\u062F\u0644\u064A\u0644 \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645",
    titleEn: "Guide Section",
    icon: Compass,
    fields: [
      { key: "guide_badge", label: "\u0634\u0627\u0631\u0629 \u0627\u0644\u0642\u0633\u0645", type: "text" },
      { key: "guide_title", label: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0642\u0633\u0645", type: "text" },
      { key: "guide_subtitle", label: "\u0648\u0635\u0641 \u0627\u0644\u0642\u0633\u0645", type: "textarea" },
      { key: "guide_card1_title", label: "\u062E\u0637\u0648\u0629 1 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "guide_card1_title_en", label: "\u062E\u0637\u0648\u0629 1 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "guide_card1_desc", label: "\u062E\u0637\u0648\u0629 1 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "guide_card2_title", label: "\u062E\u0637\u0648\u0629 2 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "guide_card2_title_en", label: "\u062E\u0637\u0648\u0629 2 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "guide_card2_desc", label: "\u062E\u0637\u0648\u0629 2 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "guide_card3_title", label: "\u062E\u0637\u0648\u0629 3 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "guide_card3_title_en", label: "\u062E\u0637\u0648\u0629 3 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "guide_card3_desc", label: "\u062E\u0637\u0648\u0629 3 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "guide_card4_title", label: "\u062E\u0637\u0648\u0629 4 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "guide_card4_title_en", label: "\u062E\u0637\u0648\u0629 4 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "guide_card4_desc", label: "\u062E\u0637\u0648\u0629 4 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "guide_card5_title", label: "\u062E\u0637\u0648\u0629 5 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "guide_card5_title_en", label: "\u062E\u0637\u0648\u0629 5 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "guide_card5_desc", label: "\u062E\u0637\u0648\u0629 5 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" },
      { key: "guide_card6_title", label: "\u062E\u0637\u0648\u0629 6 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0639\u0631\u0628\u064A", type: "text" },
      { key: "guide_card6_title_en", label: "\u062E\u0637\u0648\u0629 6 - \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0625\u0646\u062C\u0644\u064A\u0632\u064A", type: "text" },
      { key: "guide_card6_desc", label: "\u062E\u0637\u0648\u0629 6 - \u0627\u0644\u0648\u0635\u0641", type: "textarea" }
    ]
  },
  {
    id: "gallery",
    title: "\u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631",
    titleEn: "Gallery Section",
    icon: ImageIcon,
    fields: [
      { key: "gallery_title", label: "\u0639\u0646\u0648\u0627\u0646 \u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631", type: "text" },
      { key: "gallery_subtitle", label: "\u0648\u0635\u0641 \u0645\u0639\u0631\u0636 \u0627\u0644\u0635\u0648\u0631", type: "textarea" }
    ]
  },
  {
    id: "contact",
    title: "\u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0648\u0627\u0644\u0641\u0648\u062A\u0631",
    titleEn: "Contact & Footer",
    icon: Globe,
    fields: [
      { key: "whatsapp_number", label: "\u0631\u0642\u0645 \u0648\u0627\u062A\u0633\u0627\u0628 (\u0628\u062F\u0648\u0646 +)", type: "text" },
      { key: "social_facebook", label: "\u0631\u0627\u0628\u0637 \u0641\u064A\u0633\u0628\u0648\u0643", type: "text" },
      { key: "social_whatsapp_channel", label: "\u0631\u0627\u0628\u0637 \u0642\u0646\u0627\u0629 \u0648\u0627\u062A\u0633\u0627\u0628", type: "text" },
      { key: "social_instagram", label: "\u0631\u0627\u0628\u0637 \u0627\u0646\u0633\u062A\u062C\u0631\u0627\u0645", type: "text" },
      { key: "social_youtube", label: "\u0631\u0627\u0628\u0637 \u064A\u0648\u062A\u064A\u0648\u0628", type: "text" },
      { key: "footer_brand", label: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0648\u0642\u0639 \u0641\u064A \u0627\u0644\u0641\u0648\u062A\u0631", type: "text" },
      { key: "footer_copyright", label: "\u0646\u0635 \u062D\u0642\u0648\u0642 \u0627\u0644\u0645\u0644\u0643\u064A\u0629", type: "text" },
      { key: "hero_developer_url", label: "\u0631\u0627\u0628\u0637 Hero Developer Portfolio", type: "text" },
      { key: "prime_developer_url", label: "\u0631\u0627\u0628\u0637 Prime Developer (Powered by)", type: "text" },
      { key: "hero_developer_label", label: "\u0643\u0644\u0645\u0629 Hero Developer (\u0627\u0644\u0646\u0635 \u0627\u0644\u0638\u0627\u0647\u0631)", type: "text" },
      { key: "footer_made_by_label", label: "\u0643\u0644\u0645\u0629 Made by ... (\u0627\u0644\u0646\u0635 \u0627\u0644\u0638\u0627\u0647\u0631 \u0641\u064A \u0627\u0644\u0641\u0648\u062A\u0631)", type: "text" }
    ]
  }
];
var IMAGE_SLOTS = [
  { configKey: "hero_bg_image", label: "\u0635\u0648\u0631\u0629 \u0627\u0644\u0628\u0627\u0646\u0631 (\u0627\u0644\u062E\u0644\u0641\u064A\u0629)", labelEn: "Hero Banner Image", shape: "wide" },
  { configKey: "instructor_photo", label: "\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0639\u0644\u0645", labelEn: "Instructor Photo", shape: "circle" },
  /* (و72) صورة النافيبار — المستر يقدر يغيرها من اللوحة زي باقي الصور */
  { configKey: "navbar_photo", label: "\u0635\u0648\u0631\u0629 \u0627\u0644\u0646\u0627\u0641\u064A\u0628\u0627\u0631", labelEn: "Navbar Photo", shape: "circle" },
  { configKey: "site_logo", label: "\u0634\u0639\u0627\u0631 \u0627\u0644\u0645\u0648\u0642\u0639", labelEn: "Site Logo", shape: "wide" },
  { configKey: "tip1_image", label: "\u0635\u0648\u0631\u0629 \u0646\u0635\u064A\u062D\u0629 1", labelEn: "Tip 1 Image", shape: "square" },
  { configKey: "tip2_image", label: "\u0635\u0648\u0631\u0629 \u0646\u0635\u064A\u062D\u0629 2", labelEn: "Tip 2 Image", shape: "square" },
  { configKey: "tips_bg_image", label: "\u0635\u0648\u0631\u0629 \u062E\u0644\u0641\u064A\u0629 \u0642\u0633\u0645 \u0627\u0644\u0646\u0635\u0627\u0626\u062D", labelEn: "Tips Section Background", shape: "wide" },
  { configKey: "tips_section_image", label: "\u0635\u0648\u0631\u0629 \u0642\u0633\u0645 \u0627\u0644\u0646\u0635\u0627\u0626\u062D (\u0627\u0644\u0648\u0633\u0637)", labelEn: "Tips Section Image (Center)", shape: "wide" },
  { configKey: "tip3_image", label: "\u0635\u0648\u0631\u0629 \u0646\u0635\u064A\u062D\u0629 3", labelEn: "Tip 3", shape: "square" },
  { configKey: "favicon_url", label: "\u0623\u064A\u0642\u0648\u0646\u0629 \u0627\u0644\u062A\u0628\u0648\u064A\u0628 (Favicon)", labelEn: "Browser Tab Icon", shape: "square" }
];
export function CMSPanel() {
  var [config, setConfig] = useState({});
  var [loading, setLoading] = useState(true);
  var [saving, setSaving] = useState(false);
  var [uploading, setUploading] = useState(null);
  var fileRefs = useRef({});
  var [previews, setPreviews] = useState({});
  var [activeSection, setActiveSection] = useState("navbar");
  var loadConfig = async function() {
    setLoading(true);
    try {
      var res = await fetch("/api/config?fresh=" + Date.now());
      if (!res.ok) {
        var errText = "";
        try {
          errText = await res.text();
        } catch (x) {
        }
        toast.error("\u062E\u0637\u0623 \u0641\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A: " + res.status + " " + errText.substring(0, 100));
        setLoading(false);
        return;
      }
      var data = await res.json();
      if (data && data.error && data.defaults) {
        console.warn("CMSPanel: config API returned error shape, using defaults");
        data = data.defaults || {};
      }
      setConfig(data);
      var pvs = {};
      IMAGE_SLOTS.forEach(function(slot) {
        pvs[slot.configKey] = data[slot.configKey] || "";
      });
      setPreviews(pvs);
    } catch (e) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A");
    }
    setLoading(false);
  };
  useEffect(function() {
    loadConfig();
  }, []);
  var handleSave = async function() {
    setSaving(true);
    try {
      var cleanConfig = {};
      var keys = Object.keys(config);
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        if (key === "error" || key === "defaults" || key === "grades_data" || key === "schedule_data" || key === "favicon_reset_v1") continue;
        cleanConfig[key] = config[key];
      }
      var res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cleanConfig)
      });
      if (res.ok) {
        toast.success("\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0628\u0646\u062C\u0627\u062D | Settings saved");
        var storeState = await (await import("@/stores/app-store")).useAppStore.getState();
        storeState.setSiteConfig(cleanConfig);
      } else {
        var errText = "";
        try {
          errText = await res.text();
        } catch (x) {
        }
        toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062D\u0641\u0638: " + res.status + " " + errText.substring(0, 150));
      }
    } catch (e) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
    setSaving(false);
  };
  var compressImageFile = function(file) {
    return new Promise(function(resolve) {
      try {
        var type = String(file.type || "");
        if (type.indexOf("image/") !== 0) return resolve(file);
        if (/(png|svg|gif)/i.test(type) && file.size < 15e5) return resolve(file);
        if (file.size < 4e5) return resolve(file);
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function() {
          try {
            var MAX = 1400;
            var w = img.naturalWidth || img.width || 0;
            var h = img.naturalHeight || img.height || 0;
            if (!w || !h) {
              URL.revokeObjectURL(url);
              return resolve(file);
            }
            var scale = Math.min(1, MAX / Math.max(w, h));
            var c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(w * scale));
            c.height = Math.max(1, Math.round(h * scale));
            var cx = c.getContext("2d");
            if (!cx) {
              URL.revokeObjectURL(url);
              return resolve(file);
            }
            cx.fillStyle = "#ffffff";
            cx.fillRect(0, 0, c.width, c.height);
            cx.drawImage(img, 0, 0, c.width, c.height);
            c.toBlob(function(blob) {
              URL.revokeObjectURL(url);
              try {
                if (blob && blob.size > 0 && blob.size < file.size) {
                  var outName = String(file.name || "photo").replace(/\.[^.]+$/, "") + ".jpg";
                  resolve(new File([blob], outName, { type: "image/jpeg" }));
                } else resolve(file);
              } catch (e2) {
                resolve(file);
              }
            }, "image/jpeg", 0.85);
          } catch (e) {
            URL.revokeObjectURL(url);
            resolve(file);
          }
        };
        img.onerror = function() {
          URL.revokeObjectURL(url);
          resolve(file);
        };
        img.src = url;
      } catch (e) {
        resolve(file);
      }
    });
  };
  var handleUpload = async function(file, configKey) {
    setUploading(configKey);
    try {
      var upFile = await compressImageFile(file);
      var data = await chunkedUpload(upFile, "photos");
      var newConfig = Object.assign({}, config);
      newConfig[configKey] = data.filePath;
      setConfig(newConfig);
      setPreviews(function(prev) {
        var n = Object.assign({}, prev);
        n[configKey] = data.filePath;
        return n;
      });
      toast.success("\u062A\u0645 \u0631\u0641\u0639 \u0627\u0644\u0635\u0648\u0631\u0629 \u0628\u0646\u062C\u0627\u062D");
    } catch (err) {
      toast.error(err.message || "\u062E\u0637\u0623 \u0641\u064A \u0631\u0641\u0639 \u0627\u0644\u0635\u0648\u0631\u0629");
    }
    setUploading(null);
  };
  var handleRemove = function(configKey) {
    var newConfig = Object.assign({}, config);
    newConfig[configKey] = "";
    setConfig(newConfig);
    setPreviews(function(prev) {
      var n = Object.assign({}, prev);
      n[configKey] = "";
      return n;
    });
    toast.success("\u062A\u0645 \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0635\u0648\u0631\u0629");
  };
  var handleSetUrl = function(configKey, url) {
    var newConfig = Object.assign({}, config);
    newConfig[configKey] = url;
    setConfig(newConfig);
    setPreviews(function(prev) {
      var n = Object.assign({}, prev);
      n[configKey] = url;
      return n;
    });
  };
  var parseCustomList = function(raw) {
    try {
      var v = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!Array.isArray(v)) return [];
      return v.filter(function(x) {
        return x && typeof x === "object";
      });
    } catch (e) {
      return [];
    }
  };
  var persistNow = async function(newConfig, successMsg) {
    setSaving(true);
    try {
      var clean = {};
      var ks = Object.keys(newConfig);
      for (var i = 0; i < ks.length; i++) {
        if (ks[i] === "error" || ks[i] === "defaults") continue;
        clean[ks[i]] = newConfig[ks[i]];
      }
      var res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clean)
      });
      if (res.ok) {
        toast.success(successMsg || "\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u0628\u0646\u062C\u0627\u062D");
        var storeState = await (await import("@/stores/app-store")).useAppStore.getState();
        storeState.setSiteConfig(clean);
      } else {
        var errText = "";
        try {
          errText = await res.text();
        } catch (x) {
        }
        toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062D\u0641\u0638: " + res.status + " " + errText.substring(0, 150));
      }
    } catch (e) {
      toast.error("\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
    setSaving(false);
  };
  var updateCustomList = function(listKey, list, persist) {
    var n = Object.assign({}, config);
    n[listKey] = JSON.stringify(list);
    setConfig(n);
    if (persist) persistNow(n, "\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u2014 \u0627\u0644\u062A\u063A\u064A\u064A\u0631 \u0638\u0647\u0631 \u0641\u064A \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629 \u0641\u0648\u0631\u064B\u0627");
  };
  var renderCustomListEditor = function(listKey, titleAr, titleEn, addLabel, emptyHint) {
    var items = parseCustomList(config[listKey]);
    var updateField = function(idx, field, value) {
      var list = parseCustomList(config[listKey]).map(function(it, i) {
        if (i !== idx) return it;
        var n = Object.assign({}, it);
        n[field] = value;
        return n;
      });
      updateCustomList(listKey, list, false);
    };
    var removeItem = function(idx) {
      var list = parseCustomList(config[listKey]).filter(function(_it, i) {
        return i !== idx;
      });
      updateCustomList(listKey, list, true);
    };
    var addItem = function() {
      var list = parseCustomList(config[listKey]);
      list.push({ titleAr: "", titleEn: "", descAr: "", descEn: "" });
      updateCustomList(listKey, list, true);
    };
    return <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="font-semibold text-sm">{titleAr} | {titleEn}</h3>
            <p className="text-[11px] text-muted-foreground">{emptyHint}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={addItem} className="h-8">
              <PlusCircle className="h-3.5 w-3.5 ml-1" />
              {addLabel}
            </Button>
            <Button size="sm" onClick={function() {
      persistNow(Object.assign({}, config));
    }} disabled={saving} className="h-8">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span className="text-xs mr-1">حفظ</span>
            </Button>
          </div>
        </div>
        {items.length === 0 ? <p className="text-xs text-muted-foreground border border-dashed rounded-lg p-4 text-center">مفيش عناصر إضافية لسه — دوس «{addLabel}» عشان تضيف أول واحدة</p> : <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {items.map(function(item, idx) {
      return <div key={idx} className="border border-border/60 rounded-lg p-3 space-y-2.5 bg-muted/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">#{idx + 1}</span>
                    <Button variant="ghost" size="sm" onClick={function() {
        removeItem(idx);
      }} className="h-7 px-2">
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      <span className="text-[10px] mr-1 text-destructive">حذف</span>
                    </Button>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <Label className="text-[11px] mb-1 block">العنوان (عربي)</Label>
                      <Input value={item.titleAr || ""} onChange={function(e) {
        updateField(idx, "titleAr", e.target.value);
      }} className="h-8 text-sm" />
                    </div>
                    <div>
                      <Label className="text-[11px] mb-1 block" dir="ltr">Title (English)</Label>
                      <Input value={item.titleEn || ""} onChange={function(e) {
        updateField(idx, "titleEn", e.target.value);
      }} dir="ltr" className="h-8 text-sm" />
                    </div>
                    <div>
                      <Label className="text-[11px] mb-1 block">الوصف (عربي)</Label>
                      <Textarea value={item.descAr || ""} onChange={function(e) {
        updateField(idx, "descAr", e.target.value);
      }} rows={2} className="text-sm" />
                    </div>
                    <div>
                      <Label className="text-[11px] mb-1 block" dir="ltr">Description (English)</Label>
                      <Textarea value={item.descEn || ""} onChange={function(e) {
        updateField(idx, "descEn", e.target.value);
      }} rows={2} dir="ltr" className="text-sm" />
                    </div>
                  </div>
                </div>;
    })}
          </div>}
      </div>;
  };
  if (loading) return <PlatformLoader variant="inline" label="جاري تحميل المحتوى..." />;
  return <div className="space-y-6">
      {
    /* Image Management */
  }
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center justify-between">
            <span className="flex items-center gap-2"><ImageIcon className="h-5 w-5" />إدارة الصور | Image Management</span>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "\u062C\u0627\u0631\u064A \u0627\u0644\u062D\u0641\u0638..." : "\u062D\u0641\u0638 \u0627\u0644\u0643\u0644"}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {IMAGE_SLOTS.map(function(slot) {
    var preview = previews[slot.configKey] || "";
    var isUploading = uploading === slot.configKey;
    return <div key={slot.configKey} className="flex flex-col items-center gap-2 p-4 rounded-lg border border-dashed hover:border-primary/30 transition-colors">
                  <div className={"overflow-hidden border-2 border-primary/20 shrink-0 bg-muted " + (slot.shape === "circle" ? "w-24 h-24 rounded-full" : slot.shape === "wide" ? "w-full h-24 rounded-lg" : "w-full h-20 rounded-lg")}>
                    {preview ? <img src={preview} alt={slot.label} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        {slot.shape === "circle" ? <span className="text-2xl">👤</span> : <ImageIcon className="h-6 w-6" />}
                      </div>}
                  </div>
                  <p className="text-xs font-medium text-center">{slot.label} | {slot.labelEn}</p>
                  <div className="flex items-center gap-1.5">
                    <input
      ref={function(el) {
        fileRefs.current[slot.configKey] = el;
      }}
      type="file"
      accept="image/*"
      className="hidden"
      onChange={function(e) {
        var f = e.target.files?.[0];
        if (f) handleUpload(f, slot.configKey);
      }}
    />
                    <Button variant="outline" size="sm" onClick={function() {
      fileRefs.current[slot.configKey]?.click();
    }} disabled={isUploading} className="h-8">
                      {isUploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                      <span className="text-[10px] mr-1">رفع</span>
                    </Button>
                    {preview && <Button variant="ghost" size="sm" onClick={function() {
      handleRemove(slot.configKey);
    }} className="h-8">
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>}
                  </div>
                  <div className="flex items-center gap-1.5 w-full">
                    <Link2 className="h-3 w-3 text-muted-foreground shrink-0" />
                    <Input
      placeholder="أو أدخل رابط صورة..."
      value={config[slot.configKey] && !config[slot.configKey].startsWith("/uploads/") ? config[slot.configKey] : ""}
      onChange={function(e) {
        handleSetUrl(slot.configKey, e.target.value);
      }}
      dir="ltr"
      className="h-7 text-[10px]"
    />
                  </div>
                </div>;
  })}
          </div>
        </CardContent>
      </Card>

      {
    /* Section Tabs */
  }
      <div className="flex flex-wrap gap-2">
        {TEXT_SECTIONS.map(function(section) {
    var IconComp = section.icon;
    var isActive = activeSection === section.id;
    return <Button
      key={section.id}
      variant={isActive ? "default" : "outline"}
      size="sm"
      onClick={function() {
        setActiveSection(section.id);
      }}
      className="text-xs"
    >
              <IconComp className="h-3.5 w-3.5 mr-1.5" />
              {section.title}
            </Button>;
  })}
        {
    /* (و78) تاب إضافة النصائح والمميزات — المستر يضيف نصيحة/ميزة جديدة يتسجل فورًا */
  }
        <Button
    variant={activeSection === "custom-content" ? "default" : "outline"}
    size="sm"
    onClick={function() {
      setActiveSection("custom-content");
    }}
    className="text-xs"
  >
          <Lightbulb className="h-3.5 w-3.5 mr-1.5" />
          إضافة نصائح ومميزات
        </Button>
      </div>

      {
    /* Active Section Fields */
  }
      {TEXT_SECTIONS.map(function(section) {
    if (section.id !== activeSection) return null;
    var IconComp = section.icon;
    return <Card key={section.id}>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <IconComp className="h-5 w-5" />{section.title} | {section.titleEn}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-5 sm:grid-cols-2">
                {section.fields.map(function(field) {
      var isEnField = field.key.slice(-3) === "_en";
      var paired = section.fields.some(function(f) {
        return f.key === field.key + "_en";
      });
      var noPair = /(_url$|_number$|^schedule_data$|^payment_)/.test(field.key);
      var showEn = !isEnField && !paired && !noPair;
      var enKey = field.key + "_en";
      return <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
                      <Label className="text-xs mb-1 block">{field.label}</Label>
                      {field.type === "textarea" ? <Textarea
        value={config[field.key] || ""}
        onChange={function(e) {
          var n = Object.assign({}, config);
          n[field.key] = e.target.value;
          setConfig(n);
        }}
        rows={3}
      /> : <Input
        value={config[field.key] || ""}
        onChange={function(e) {
          var n = Object.assign({}, config);
          n[field.key] = e.target.value;
          setConfig(n);
        }}
      />}
                      {showEn && <div className="mt-1.5">
                          <Label className="text-[10px] mb-1 block text-muted-foreground" dir="ltr">English — {field.label}</Label>
                          {field.type === "textarea" ? <Textarea
        value={config[enKey] || ""}
        onChange={function(e) {
          var n = Object.assign({}, config);
          n[enKey] = e.target.value;
          setConfig(n);
        }}
        rows={3}
        dir="ltr"
        className="text-sm"
      /> : <Input
        value={config[enKey] || ""}
        onChange={function(e) {
          var n = Object.assign({}, config);
          n[enKey] = e.target.value;
          setConfig(n);
        }}
        dir="ltr"
      />}
                        </div>}
                    </div>;
    })}
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Save className="h-4 w-4 ml-1" />}
                  {saving ? "\u062C\u0627\u0631\u064A \u0627\u0644\u062D\u0641\u0638..." : "\u062D\u0641\u0638 | Save"}
                </Button>
              </div>
            </CardContent>
          </Card>;
  })}

      {
    /* (و78) محرر النصائح والمميزات الإضافية — إضافة/حذف/تعديل أي عدد */
  }
      {activeSection === "custom-content" && <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />إضافة نصائح ومميزات | Add Tips &amp; Features
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-8">
            {renderCustomListEditor(
    "custom_tips",
    "\u0646\u0635\u0627\u0626\u062D \u0625\u0636\u0627\u0641\u064A\u0629",
    "Custom Tips",
    "+ \u0625\u0636\u0627\u0641\u0629 \u0646\u0635\u064A\u062D\u0629 \u062C\u062F\u064A\u062F\u0629",
    "\u0628\u062A\u0638\u0647\u0631 \u0628\u0639\u062F \u0627\u0644\u0646\u0635\u0627\u0626\u062D \u0627\u0644\u0623\u0635\u0644\u064A\u0629 \u0641\u064A \u0642\u0633\u0645 \u0627\u0644\u0646\u0635\u0627\u0626\u062D \u0628\u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629 \u2014 \u0627\u0644\u0625\u0636\u0627\u0641\u0629 \u0648\u0627\u0644\u062D\u0630\u0641 \u0628\u064A\u062D\u0641\u0638\u0648\u0627 \u0641\u0648\u0631\u064B\u0627"
  )}
            <div className="border-t border-border/40" />
            {renderCustomListEditor(
    "custom_features",
    "\u0645\u0645\u064A\u0632\u0627\u062A \u0625\u0636\u0627\u0641\u064A\u0629",
    "Custom Features",
    "+ \u0625\u0636\u0627\u0641\u0629 \u0645\u064A\u0632\u0629 \u062C\u062F\u064A\u062F\u0629",
    "\u0628\u062A\u0638\u0647\u0631 \u0628\u0639\u062F \u0627\u0644\u0645\u0645\u064A\u0632\u0627\u062A \u0627\u0644\u0623\u0635\u0644\u064A\u0629 \u0641\u064A \u0642\u0633\u0645 \xAB\u0644\u0645\u0627\u0630\u0627 \u062A\u062E\u062A\u0627\u0631\u0646\u0627\xBB \u2014 \u0627\u0644\u0625\u0636\u0627\u0641\u0629 \u0648\u0627\u0644\u062D\u0630\u0641 \u0628\u064A\u062D\u0641\u0638\u0648\u0627 \u0641\u0648\u0631\u064B\u0627"
  )}
          </CardContent>
        </Card>}
    </div>;
}
