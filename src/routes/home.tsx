import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, MessageCircleHeart, BookHeart, Mail, LogOut } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { greetingFor, MOODS, callGlowAI, calcStreak, todayDate, type Profile } from "@/lib/glow";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

export const Route = createFileRoute("/home")({
  component: HomePage,
  head: () => ({ meta: [{ title: "home — she glows different" }] }),
});

function HomePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mood, setMood] = useState<string | null>(null);
  const [affirmation, setAffirmation] = useState<string>("");
  const [affirmLoading, setAffirmLoading] = useState(false);
  const [streak, setStreak] = useState(0);
  const [todayDays, setTodayDays] = useState<string[]>([]);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (!p?.onboarded) { navigate({ to: "/onboarding" }); return; }
      setProfile(p as Profile);

      // today's mood
      const start = new Date(); start.setHours(0,0,0,0);
      const { data: m } = await supabase.from("mood_logs").select("mood").eq("user_id", user.id)
        .gte("created_at", start.toISOString()).order("created_at", { ascending: false }).limit(1);
      if (m && m[0]) setMood(m[0].mood);

      setStreak(await calcStreak(user.id));

      // last 7 days of any ritual completion (for dots)
      const { data: c } = await supabase.from("ritual_completions").select("completed_on")
        .eq("user_id", user.id).gte("completed_on", new Date(Date.now() - 7*86400000).toISOString().slice(0,10));
      setTodayDays(Array.from(new Set((c || []).map((r) => r.completed_on))));
    })();
  }, [user, navigate]);

  async function pickMood(m: typeof MOODS[number]) {
    if (!user) return;
    setMood(m.key);
    await supabase.from("mood_logs").insert({ user_id: user.id, mood: m.key, score: m.score });
    await loadAffirmation(m.key);
  }

  async function loadAffirmation(mk?: string) {
    if (!profile) return;
    setAffirmLoading(true);
    try {
      const a = await callGlowAI({
        mode: "affirmation",
        name: profile.name,
        goals: profile.goals,
        mood: mk || mood || "neutral",
      });
      setAffirmation(a);
    } catch (e: any) {
      toast.error(e.message || "couldn't get affirmation");
    } finally {
      setAffirmLoading(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  if (loading || !profile) return <div className="min-h-screen bg-aurora" />;

  // 7-day dots: today is last
  const dots = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return todayDays.includes(d.toISOString().slice(0,10));
  });

  return (
    <AppShell>
      <Toaster />
      <header className="flex items-start justify-between mb-2">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-mauve/50">{todayDate()}</p>
          <h1 className="text-3xl font-display text-mauve mt-1 leading-tight">
            {greetingFor(profile.name)}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-3xl">{profile.avatar_emoji}</span>
          <button onClick={signOut} className="size-9 rounded-full glass flex items-center justify-center text-mauve/60" aria-label="sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </header>

      {/* mood check */}
      <motion.section
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="glass rounded-3xl p-5 mt-5"
      >
        <p className="text-sm text-mauve/70">how are we feeling today?</p>
        <div className="flex justify-between mt-4">
          {MOODS.map((m) => (
            <motion.button key={m.key} whileTap={{ scale: 0.85 }}
              onClick={() => pickMood(m)}
              className={`flex flex-col items-center gap-1 rounded-2xl p-2 transition ${
                mood === m.key ? "bg-blush/50 scale-105" : "hover:bg-white/30"
              }`}>
              <motion.span
                animate={mood === m.key ? { scale: [1, 1.2, 1] } : {}}
                className="text-3xl"
              >{m.emoji}</motion.span>
              <span className="text-[10px] text-mauve/70">{m.label}</span>
            </motion.button>
          ))}
        </div>
      </motion.section>

      {/* affirmation */}
      <motion.section
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="relative mt-4 rounded-3xl p-6 text-cream overflow-hidden"
        style={{ background: "linear-gradient(135deg, var(--mauve), oklch(0.4 0.08 340))" }}
      >
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-gold/30 blur-2xl" />
        <p className="text-xs uppercase tracking-[0.25em] text-cream/60">today's affirmation</p>
        <p className="mt-3 text-lg font-display italic leading-snug">
          {affirmation ? `"${affirmation}"` :
           affirmLoading ? "channeling..." :
           mood ? "tap to summon ✨" : "pick a mood to unlock"}
        </p>
        {(mood && !affirmation && !affirmLoading) && (
          <button onClick={() => loadAffirmation()} className="mt-4 rounded-full bg-cream/15 px-4 py-2 text-xs">summon ✨</button>
        )}
      </motion.section>

      {/* streak */}
      <motion.section
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="glass rounded-3xl p-5 mt-4 flex items-center justify-between"
      >
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-mauve/60">your streak</p>
          <p className="text-3xl font-display text-mauve mt-1">{streak} <span className="text-base">day{streak === 1 ? "" : "s"} 🔥</span></p>
        </div>
        <div className="flex gap-1.5">
          {dots.map((on, i) => (
            <div key={i} className={`w-2.5 h-2.5 rounded-full ${on ? "bg-blush" : "bg-mauve/15"}`} />
          ))}
        </div>
      </motion.section>

      {/* quick access */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <QuickCard to="/coach" icon={MessageCircleHeart} title="AI coach" sub="vent, hype, heal" />
        <QuickCard to="/rituals" icon={Sparkles} title="rituals" sub="today's check-list" />
        <QuickCard to="/journal" icon={BookHeart} title="journal" sub="a soft prompt" />
        <QuickCard to="/future-self" icon={Mail} title="future self" sub="a letter from her" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
        className="mt-5 rounded-3xl p-5 border border-gold/40 bg-gold/10"
      >
        <p className="text-xs uppercase tracking-[0.2em] text-mauve/60">glow report</p>
        <p className="mt-1 text-mauve font-display text-lg">your week is unfolding softly ✨</p>
        <p className="text-xs text-mauve/60 mt-1">weekly summary unlocks every sunday</p>
      </motion.div>
    </AppShell>
  );
}

function QuickCard({ to, icon: Icon, title, sub }: { to: string; icon: any; title: string; sub: string }) {
  return (
    <Link to={to as any}>
      <motion.div whileTap={{ scale: 0.97 }} whileHover={{ y: -2 }}
        className="glass rounded-3xl p-4 h-full">
        <Icon className="size-5 text-mauve" />
        <p className="mt-3 font-display text-lg text-mauve leading-tight">{title}</p>
        <p className="text-xs text-mauve/60 mt-0.5">{sub}</p>
      </motion.div>
    </Link>
  );
}