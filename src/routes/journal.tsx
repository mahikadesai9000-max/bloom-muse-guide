import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { callGlowAI, MOODS, type Profile } from "@/lib/glow";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/journal")({
  component: Journal,
  head: () => ({ meta: [{ title: "journal — she glows different" }] }),
});

type Entry = { id: string; prompt: string | null; content: string; mood: string | null; ai_reflection: string | null; created_at: string };

function Journal() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [prompt, setPrompt] = useState<string>("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState<string>("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      setProfile(p as Profile);
      const { data: e } = await supabase.from("journal_entries").select("*")
        .eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
      setEntries((e || []) as Entry[]);
    })();
  }, [user]);

  // autosave draft
  useEffect(() => {
    const id = setTimeout(() => localStorage.setItem("glow:draft", content), 600);
    return () => clearTimeout(id);
  }, [content]);
  useEffect(() => {
    const d = localStorage.getItem("glow:draft");
    if (d) setContent(d);
  }, []);

  async function fetchPrompt() {
    if (!profile) return;
    setBusy(true);
    try {
      const p = await callGlowAI({ mode: "journal_prompt", goals: profile.goals, mood: mood || "neutral" });
      setPrompt(p);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function save() {
    if (!user || !content.trim()) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.from("journal_entries").insert({
        user_id: user.id, prompt, content, mood: mood || null,
      }).select().single();
      if (error) throw error;
      setEntries([data as Entry, ...entries]);
      setContent(""); setPrompt("");
      localStorage.removeItem("glow:draft");
      toast.success("saved to your timeline 💗");
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function reflect(id: string, text: string) {
    if (!profile) return;
    try {
      const r = await callGlowAI({ mode: "journal_reflect", name: profile.name, entry: text });
      await supabase.from("journal_entries").update({ ai_reflection: r }).eq("id", id);
      setEntries((es) => es.map((e) => e.id === id ? { ...e, ai_reflection: r } : e));
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <AppShell>
      <Toaster />
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-mauve/50">today</p>
        <h1 className="text-3xl font-display text-mauve mt-1">journal 📓</h1>
      </header>

      <div className="glass rounded-3xl p-5 mt-5">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.2em] text-mauve/60">today's prompt</p>
          <button onClick={fetchPrompt} disabled={busy}
            className="text-xs rounded-full bg-mauve text-cream px-3 py-1.5 flex items-center gap-1">
            <Sparkles className="size-3" /> {prompt ? "new" : "summon"}
          </button>
        </div>
        <p className="mt-3 font-display text-lg text-mauve italic min-h-[3rem]">
          {prompt || "tap summon to get a soft prompt — or write freely below ✨"}
        </p>
      </div>

      <div className="mt-4 flex gap-1.5">
        {MOODS.map((m) => (
          <button key={m.key} onClick={() => setMood(m.key)}
            className={`flex-1 rounded-2xl py-2 text-xl transition ${
              mood === m.key ? "bg-blush/50 ring-2 ring-mauve" : "bg-white/40"
            }`}>{m.emoji}</button>
        ))}
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="let it all out, bestie..."
        rows={6}
        className="mt-3 w-full glass rounded-3xl p-4 resize-none outline-none text-mauve placeholder:text-mauve/40 font-display text-lg leading-relaxed"
      />
      <button onClick={save} disabled={busy || !content.trim()}
        className="mt-3 w-full rounded-full bg-mauve text-cream py-3 font-medium disabled:opacity-40">
        save entry 💗
      </button>

      <h2 className="mt-8 text-xs uppercase tracking-[0.25em] text-mauve/50">your timeline</h2>
      <div className="mt-3 space-y-3">
        {entries.length === 0 && <p className="text-sm text-mauve/50">your first soft entry lives here.</p>}
        {entries.map((e) => (
          <motion.article key={e.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between text-xs text-mauve/50">
              <span>{new Date(e.created_at).toLocaleDateString("en", { month: "short", day: "numeric" })}</span>
              {e.mood && <span>{MOODS.find((m) => m.key === e.mood)?.emoji}</span>}
            </div>
            {e.prompt && <p className="mt-1 text-sm italic text-mauve/70">"{e.prompt}"</p>}
            <p className="mt-2 text-mauve whitespace-pre-wrap">{e.content}</p>
            {e.ai_reflection ? (
              <div className="mt-3 rounded-2xl bg-lavender/40 p-3 text-sm text-mauve italic">
                <p className="text-[10px] uppercase tracking-widest text-mauve/60 not-italic">reflection</p>
                {e.ai_reflection}
              </div>
            ) : (
              <button onClick={() => reflect(e.id, e.content)}
                className="mt-3 text-xs rounded-full bg-white/60 px-3 py-1.5 text-mauve">
                ✨ get a reflection
              </button>
            )}
          </motion.article>
        ))}
      </div>
    </AppShell>
  );
}