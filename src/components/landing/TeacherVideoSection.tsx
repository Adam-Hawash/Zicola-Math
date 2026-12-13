"use client";
import { useEffect, useState } from "react";
import { GraduationCap } from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { useT } from "@/lib/i18n";
import { introVideoKind } from "@/lib/intro-video";
import { ConfigVideoPlayer } from "@/components/landing/ConfigVideoPlayer";
export function TeacherVideoSection() {
  const T = useT();
  const siteConfig = useAppStore((s) => s.siteConfig);
  const [url, setUrl] = useState("");
  useEffect(() => {
    setUrl(String(siteConfig?.teacher_video_url || "").trim());
  }, [siteConfig]);
  const kind = introVideoKind(url);
  if (kind === "none") return null;
  return <section id="teacher-video" className="relative py-10 sm:py-14 bg-[#0F0D0A] border-t border-white/5">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#C49A38]/15 px-4 py-1.5 text-sm font-medium text-[#E5BE5A] border border-[#C49A38]/20">
            <GraduationCap className="h-4 w-4" />
            {T("\u0641\u064A\u062F\u064A\u0648 \u0639\u0646 \u0627\u0644\u0645\u0633\u062A\u0631", "About the Teacher")}
          </span>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white">
            {T("\u062A\u0639\u0631\u0651\u0641 \u0639\u0644\u0649 \u0645\u0633\u062A\u0631 \u0623\u062D\u0645\u062F \u0634\u0639\u0628\u0627\u0646", "Get to know Mr. Ahmed Shaban")}
          </h2>
        </div>

        <div className="relative rounded-2xl overflow-hidden border-2 border-[#C49A38]/30 shadow-2xl bg-black">
          <div className="aspect-video">
            <ConfigVideoPlayer url={url} title={T("\u0641\u064A\u062F\u064A\u0648 \u0639\u0646 \u0627\u0644\u0645\u0633\u062A\u0631", "About the Teacher")} />
          </div>
        </div>
      </div>
    </section>;
}
export default TeacherVideoSection;
