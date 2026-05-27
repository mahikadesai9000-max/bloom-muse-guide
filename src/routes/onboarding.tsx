import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { FOCUS_OPTIONS, AVATAR_EMOJIS, callGlowAI } from "@/lib/glow";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

export const Route = createFileRoute("/onboarding")({
  component: Onboarding,
  head: () => ({ meta: [{ title: "welcome — she glows different" }] }),
});

function Onboarding() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [goals, setGoals] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🌸");
  const [resetTime, setResetTime] = useState("morning");
  const [busy, setBusy] = useState(false);
  const [welcome, setWelcome] = useState("");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user && !name) {
      supabase.from("profiles").select("name").eq("id", user.id).maybeSingle()
        .then(({ data }) => { if (data?.name) setName(data.name); });
    }
  }, [user, name]);

  function toggleGoal(g: string) {
    setGoals((cur) => cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g]);
  }

  async function finish() {
    if (!user) return;
    setBusy(true);
    try {
      await supabase.from("profiles").upsert({
        id: user.id, name, avatar_emoji: avatar, goals, reset_time: resetTime, onboarded: true,
      });
      const msg = await callGlowAI({ mode: "affirmation", name, goals, mood: "excited" });
      setWelcome(msg);
      setStep(3);
    } catch (e: any) {
      toast.error(e.message || "couldn't save, try again");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-aurora flex flex-col items-center justify-center p-6">
      <Toaster />
      <div className="relative z-10 w-full max-w-md">
        <div className="flex gap-1.5 mb-8 justify-center">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`h-1 rounded-full transition-all ${i <= step ? "w-10 bg-mauve" : "w-5 bg-mauve/20"}`} />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="0" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="glass rounded-3xl p-7">
              <h2 className="text-2xl font-display text-mauve">what are you working on, bestie?</h2>
              <p className="text-sm text-mauve/60 mt-1">pick all that feel true rn 💗</p>
              <div className="flex flex-wrap gap-2 mt-6">
                {FOCUS_OPTIONS.map((g) => (
                  <motion.button
                    key={g} whileTap={{ scale: 0.95 }} onClick={() => toggleGoal(g)}
                    className={`rounded-full px-4 py-2 text-sm transition ${
                      goals.includes(g) ? "bg-mauve text-cream" : "bg-white/60 text-mauve border border-mauve/10"
                    }`}
                  >{g}</motion.button>
                ))}
              </div>
              <button onClick={() => setStep(1)} disabled={goals.length === 0}
                className="mt-8 w-full rounded-full bg-mauve text-cream py-3.5 font-medium disabled:opacity-40">
                continue
              </button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="glass rounded-3xl p-7">
              <h2 className="text-2xl font-display text-mauve">what should we call you?</h2>
              <p className="text-sm text-mauve/60 mt-1">and pick your vibe ✨</p>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="your name"
                className="mt-5 w-full rounded-2xl bg-white/70 border border-mauve/10 px-4 py-3 outline-none focus:ring-2 focus:ring-blush" />
              <div className="grid grid-cols-6 gap-2 mt-5">
                {AVATAR_EMOJIS.map((e) => (
                  <motion.button key={e} whileTap={{ scale: 0.85 }} onClick={() => setAvatar(e)}
                    className={`text-2xl aspect-square rounded-2xl transition ${avatar === e ? "bg-blush/40 ring-2 ring-mauve" : "bg-white/50"}`}>{e}</motion.button>
                ))}
              </div>
              <div className="flex gap-3 mt-7">
                <button onClick={() => setStep(0)} className="flex-1 rounded-full bg-white/60 py-3 font-medium text-mauve">back</button>
                <button onClick={() => setStep(2)} disabled={!name.trim()} className="flex-1 rounded-full bg-mauve text-cream py-3 font-medium disabled:opacity-40">continue</button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="glass rounded-3xl p-7">
              <h2 className="text-2xl font-display text-mauve">when's your daily reset?</h2>
              <p className="text-sm text-mauve/60 mt-1">we'll meet you there 🕊️</p>
              <div className="space-y-2 mt-6">
                {[
                  { v: "morning", l: "morning ☀️", d: "start the day soft" },
                  { v: "afternoon", l: "afternoon ☁️", d: "midday check-in" },
                  { v: "evening", l: "evening 🌙", d: "wind down & reflect" },
                ].map((o) => (
                  <button key={o.v} onClick={() => setResetTime(o.v)}
                    className={`w-full text-left rounded-2xl p-4 transition ${
                      resetTime === o.v ? "bg-mauve text-cream" : "bg-white/60 text-mauve"
                    }`}>
                    <div className="font-medium">{o.l}</div>
                    <div className="text-xs opacity-70">{o.d}</div>
                  </button>
                ))}
              </div>
              <div className="flex gap-3 mt-7">
                <button onClick={() => setStep(1)} className="flex-1 rounded-full bg-white/60 py-3 font-medium text-mauve">back</button>
                <button onClick={finish} disabled={busy} className="flex-1 rounded-full bg-mauve text-cream py-3 font-medium disabled:opacity-40">
                  {busy ? "✨..." : "let's glow"}
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass rounded-3xl p-8 text-center">
              <div className="text-5xl">{avatar}</div>
              <h2 className="mt-4 text-2xl font-display text-mauve">welcome, {name.toLowerCase()}</h2>
              <p className="mt-4 text-mauve/80 italic font-display text-lg leading-snug">"{welcome}"</p>
              <button onClick={() => navigate({ to: "/home" })}
                className="mt-8 w-full rounded-full bg-mauve text-cream py-3.5 font-medium">enter my home 🌸</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}