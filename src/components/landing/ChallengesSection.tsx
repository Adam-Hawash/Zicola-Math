"use client";
import { useEffect, useState, useCallback } from "react";
import { Trophy, Send, Loader2, MessageSquareText, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n";
import { takeLanding } from "@/lib/landing-prefetch";
import { toast } from "sonner";
function youTubeId(u) {
  const m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? m[1] : null;
}
function fmtTime(iso) {
  try {
    return new Date(iso).toLocaleString("ar-EG", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}
export function ChallengesSection() {
  const T = useT();
  const [challenge, setChallenge] = useState(null);
  const [solutions, setSolutions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const load = useCallback(async () => {
    try {
      var preChallenge = takeLanding("/api/challenges/active");
      var d = preChallenge ? await preChallenge : null;
      if (!d) {
        d = await (await fetch("/api/challenges/active", { cache: "no-store" })).json();
      }
      setChallenge(d.challenge || null);
      setSolutions(d.solutions || []);
    } catch {
      try {
        const d2 = await (await fetch("/api/challenges/active", { cache: "no-store" })).json();
        setChallenge(d2.challenge || null);
        setSolutions(d2.solutions || []);
      } catch {
      }
    } finally {
      setLoaded(true);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  async function submit() {
    if (!challenge) return;
    if (!name.trim() || name.trim().length < 2) {
      toast.error(T("\u0627\u0643\u062A\u0628 \u0627\u0633\u0645\u0643 \u0627\u0644\u0623\u0648\u0644", "Write your name first"));
      return;
    }
    if (!content.trim()) {
      toast.error(T("\u0627\u0643\u062A\u0628 \u062D\u0644\u0643 \u0627\u0644\u0623\u0648\u0644", "Write your solution first"));
      return;
    }
    setSending(true);
    try {
      const r = await fetch(`/api/challenges/${challenge.id}/solutions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentName: name.trim(), phone: phone.trim(), content: content.trim() })
      });
      const d = await r.json();
      if (!r.ok) {
        toast.error(d.error || T("\u062D\u0635\u0644\u062A \u0645\u0634\u0643\u0644\u0629 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A", "Something went wrong \u2014 try again"));
        return;
      }
      toast.success(d.message || T("\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u062D\u0644\u0643 \u2705", "Your solution was submitted \u2705"));
      setContent("");
      await load();
    } catch {
      toast.error(T("\u062D\u0635\u0644\u062A \u0645\u0634\u0643\u0644\u0629 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A", "Connection problem \u2014 try again"));
    } finally {
      setSending(false);
    }
  }
  if (!loaded) return null;
  if (!challenge) return null;
  const yt = youTubeId(challenge.videoUrl || "");
  return <section id="challenges" className="relative py-10 sm:py-14 bg-[#14110D] border-t border-white/5">
      {
    /* توهج ذهبي خفيف */
  }
      <div aria-hidden className="pointer-events-none absolute top-0 right-1/4 h-64 w-64 rounded-full bg-[#C49A38]/10 blur-3xl" />
      <div className="relative mx-auto max-w-4xl px-4 sm:px-6">
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#C49A38]/15 px-4 py-1.5 text-sm font-medium text-[#E5BE5A] border border-[#C49A38]/20">
            <Trophy className="h-4 w-4" />
            {T("\u062A\u062D\u062F\u064A\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u0631", "Teacher Challenges")}
          </span>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white">{challenge.title}</h2>
          {challenge.description ? <p className="mt-3 text-white/70 leading-relaxed whitespace-pre-wrap">{challenge.description}</p> : null}
        </div>

        {
    /* فيديو التحدي */
  }
        <div className="rounded-2xl overflow-hidden border-2 border-[#C49A38]/30 shadow-2xl bg-black mb-8">
          <div className="aspect-video">
            {yt ? <iframe
    src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`}
    title={challenge.title}
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
    allowFullScreen
    loading="lazy"
    className="w-full h-full"
  /> : <video src={challenge.videoUrl} controls preload="metadata" playsInline className="w-full h-full" />}
          </div>
        </div>

        {
    /* فورم الحل */
  }
        <div className="rounded-2xl border border-[#C49A38]/25 bg-white/[0.03] p-4 sm:p-6 mb-8">
          <h3 className="flex items-center gap-2 text-lg font-bold text-[#E5BE5A] mb-4">
            <MessageSquareText className="h-5 w-5" />
            {T("\u0627\u0643\u062A\u0628 \u062D\u0644\u0643 \u0647\u0646\u0627", "Write your solution here")}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
    value={name}
    onChange={(e) => setName(e.target.value)}
    placeholder={T("\u0627\u0633\u0645\u0643", "Your name")}
    className="min-h-[44px] bg-black/30 border-white/15 text-white placeholder:text-white/40"
  />
            <Input
    value={phone}
    onChange={(e) => setPhone(e.target.value)}
    placeholder={T("\u0631\u0642\u0645 \u0627\u0644\u062A\u0644\u064A\u0641\u0648\u0646 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", "Phone (optional)")}
    className="min-h-[44px] bg-black/30 border-white/15 text-white placeholder:text-white/40"
    dir="ltr"
  />
          </div>
          <Textarea
    value={content}
    onChange={(e) => setContent(e.target.value)}
    placeholder={T("\u0627\u0643\u062A\u0628 \u062E\u0637\u0648\u0627\u062A \u062D\u0644\u0643 \u0628\u0627\u0644\u062A\u0641\u0635\u064A\u0644...", "Write your solution steps...")}
    rows={4}
    className="mt-3 bg-black/30 border-white/15 text-white placeholder:text-white/40"
  />
          <Button
    onClick={submit}
    disabled={sending}
    className="mt-3 min-h-[44px] bg-primary text-primary-foreground hover:bg-primary/90 font-bold"
  >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {T("\u0627\u0628\u0639\u062A \u062D\u0644\u064A", "Submit solution")}
          </Button>
        </div>

        {
    /* حلول الطلاب — بترتيب ما كتبوها */
  }
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold text-white mb-4">
            <Trophy className="h-5 w-5 text-[#E5BE5A]" />
            {T("\u0627\u0644\u062D\u0644\u0648\u0644 \u0628\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0648\u0635\u0648\u0644", "Solutions in submission order")}
            <span className="text-sm font-medium text-white/50">({solutions.length})</span>
          </h3>
          {solutions.length === 0 ? <p className="text-white/50 text-sm">{T("\u0644\u0633\u0647 \u0645\u0641\u064A\u0634 \u062D\u0644\u0648\u0644 \u2014 \u0643\u0646 \u0623\u0648\u0644 \u0648\u0627\u062D\u062F \u064A\u062D\u0644!", "No solutions yet \u2014 be the first!")}</p> : <ol className="space-y-3">
              {solutions.map((s, i) => <li key={s.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center justify-center min-w-[28px] h-[28px] px-1.5 rounded-full bg-[#C49A38]/20 text-[#E5BE5A] text-sm font-black">
                      <Hash className="h-3 w-3" />
                      {i + 1}
                    </span>
                    <span className="font-bold text-white">{s.studentName}</span>
                    <span className="text-xs text-white/40 mr-auto">{fmtTime(s.createdAt)}</span>
                  </div>
                  <p className="text-white/80 text-sm leading-relaxed whitespace-pre-wrap">{s.content}</p>
                </li>)}
            </ol>}
        </div>
      </div>
    </section>;
}
export default ChallengesSection;
