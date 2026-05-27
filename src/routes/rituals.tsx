import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Plus, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEFAULT_RITUALS, todayDate, calcStreak } from "@/lib/glow";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/rituals")({
  component: Rituals,
  head: () => ({ meta: [{ title: "rituals — she glows different" }] }),
});

function Rituals() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [completed, setCompleted] = useState<string[]>([]);
  const [customs, setCustoms] = useState<{ name: string; emoji: string; label: string }[]>([]);
  const [newName, setNewName] = useState("");
  const [streak, setStreak] = useState(0);
  const [confetti, setConfetti] = useState(false);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("ritual_completions")
        .select("ritual_name").eq("user_id", user.id).eq("completed_on", todayDate());
      setCompleted((data || []).map((r) => r.ritual_name));
      setStreak(await calcStreak(user.id));
      const saved = localStorage.getItem("glow:customs");
      if (saved) setCustoms(JSON.parse(saved));
    })();
  }, [user]);

  const all = [...DEFAULT_RITUALS, ...customs];
  const pct = all.length ? Math.round((completed.length / all.length) * 100) : 0;

  async function toggle(name: string) {
    if (!user) return;
    if (completed.includes(name)) {
      setCompleted((c) => c.filter((n) => n !== name));
      await supabase.from("ritual_completions")
        .delete().eq("user_id", user.id).eq("ritual_name", name).eq("completed_on", todayDate());
    } else {
      setCompleted((c) => [...c, name]);
      await supabase.from("ritual_completions").insert({
        user_id: user.id, ritual_name: name, completed_on: todayDate(),
      });
      const newStreak = await calcStreak(user.id);
      setStreak(newStreak);
      if (newStreak > 0 && newStreak % 7 === 0) {
        setConfetti(true);
        setTimeout(() => setConfetti(false), 2500);
      }
    }
  }

  function addCustom() {
    if (!newName.trim()) return;
    const next = [...customs, { name: newName.trim(), emoji: "🌷", label: newName.trim() }];
    setCustoms(next);
    localStorage.setItem("glow:customs", JSON.stringify(next));
    setNewName("");
  }
  function removeCustom(name: string) {
    const next = customs.filter((c) => c.name !== name);
    setCustoms(next);
    localStorage.setItem("glow:customs", JSON.stringify(next));
  }

  return (
    <AppShell>
      <Toaster />
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-mauve/50">today</p>
        <h1 className="text-3xl font-display text-mauve mt-1">daily rituals 🌷</h1>
      </header>

      <div className="glass rounded-3xl p-5 mt-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-mauve/70">today's progress</p>
          <p className="text-sm font-medium text-mauve">{completed.length}/{all.length}</p>
        </div>
        <div className="mt-3 h-2 rounded-full bg-mauve/10 overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${pct}%` }}
            className="h-full rounded-full"
            style={{ background: "linear-gradient(90deg, var(--blush), var(--gold))" }}
          />
        </div>
        <p className="mt-3 text-xs text-mauve/60">🔥 {streak}-day streak — keep glowing</p>
      </div>

      <ul className="mt-4 space-y-2">
        {all.map((r) => {
          const done = completed.includes(r.name);
          const isCustom = customs.some((c) => c.name === r.name);
          return (
            <motion.li key={r.name} whileTap={{ scale: 0.98 }}>
              <div className={`glass rounded-2xl p-3 flex items-center gap-3 transition ${done ? "opacity-70" : ""}`}>
                <button onClick={() => toggle(r.name)}
                  className={`size-10 rounded-full flex items-center justify-center transition ${
                    done ? "bg-mauve text-cream" : "bg-white/60 border border-mauve/20 text-mauve/50"
                  }`}>
                  <AnimatePresence>
                    {done && (
                      <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}>
                        <Check className="size-5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
                <span className="text-2xl">{r.emoji}</span>
                <span className={`flex-1 text-mauve ${done ? "line-through" : ""}`}>{r.label}</span>
                {isCustom && (
                  <button onClick={() => removeCustom(r.name)} className="text-mauve/40 hover:text-mauve">
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </motion.li>
          );
        })}
      </ul>

      <div className="mt-4 glass rounded-2xl p-3 flex gap-2">
        <input value={newName} onChange={(e) => setNewName(e.target.value)}
          placeholder="add your own ritual..."
          onKeyDown={(e) => e.key === "Enter" && addCustom()}
          className="flex-1 bg-transparent outline-none text-mauve placeholder:text-mauve/40" />
        <button onClick={addCustom} className="size-9 rounded-full bg-mauve text-cream flex items-center justify-center">
          <Plus className="size-4" />
        </button>
      </div>

      <AnimatePresence>
        {confetti && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none"
          >
            <div className="glass rounded-3xl px-8 py-6 text-center">
              <div className="text-5xl">✨🔥✨</div>
              <p className="mt-2 font-display text-2xl text-mauve">7-day streak!</p>
              <p className="text-sm text-mauve/60">she really glows different</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}