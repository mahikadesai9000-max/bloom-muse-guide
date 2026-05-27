import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { callGlowAI, type Profile } from "@/lib/glow";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

export const Route = createFileRoute("/future-self")({
  component: FutureSelf,
  head: () => ({ meta: [{ title: "future self — she glows different" }] }),
});

type Letter = { id: string; content: string; created_at: string };

function FutureSelf() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [letter, setLetter] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [letters, setLetters] = useState<Letter[]>([]);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      setProfile(p as Profile);
      const { data } = await supabase.from("chat_messages")
        .select("id,content,created_at").eq("user_id", user.id).eq("chat_type", "future_self").eq("role", "assistant")
        .order("created_at", { ascending: false }).limit(10);
      setLetters((data || []) as Letter[]);
    })();
  }, [user]);

  async function generate(question?: string) {
    if (!profile || !user) return;
    setBusy(true); setLetter("");
    try {
      const text = await callGlowAI({
        mode: "future_self",
        name: profile.name,
        goals: profile.goals,
        messages: [{ role: "user", content: question || "write me a letter from 5 years in the future." }],
      });
      setLetter(text);
      const { data } = await supabase.from("chat_messages").insert({
        user_id: user.id, role: "assistant", content: text, chat_type: "future_self",
      }).select().single();
      if (data) setLetters([data as Letter, ...letters]);
    } catch (e: any) {
      toast.error(e.message || "she's quiet right now");
    } finally { setBusy(false); }
  }

  return (
    <AppShell>
      <Toaster />
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-mauve/50">five years from now</p>
        <h1 className="text-3xl font-display text-mauve mt-1">future self 💌</h1>
        <p className="text-sm text-mauve/60 mt-1">a letter from the her you're becoming.</p>
      </header>

      <button onClick={() => generate()} disabled={busy}
        className="mt-5 w-full rounded-full bg-mauve text-cream py-3.5 font-medium disabled:opacity-50">
        {busy ? "she's writing... 🕊️" : letter ? "ask her again ✨" : "summon her letter ✨"}
      </button>

      {letter && (
        <motion.article
          initial={{ opacity: 0, y: 30, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: -0.5 }}
          className="mt-5 rounded-3xl p-7 shadow-xl"
          style={{
            background: "linear-gradient(180deg, #fdf6e8, #f7eddc)",
            color: "var(--mauve)",
            fontFamily: "var(--font-display)",
          }}
        >
          <p className="text-xs uppercase tracking-[0.3em] opacity-60">a letter to {profile?.name}</p>
          <p className="mt-4 whitespace-pre-wrap leading-relaxed text-[17px]">{letter}</p>
        </motion.article>
      )}

      {letters.length > 0 && (
        <>
          <h2 className="mt-8 text-xs uppercase tracking-[0.25em] text-mauve/50">saved letters</h2>
          <div className="mt-3 space-y-3">
            {letters.map((l) => (
              <div key={l.id} className="glass rounded-3xl p-5">
                <p className="text-xs text-mauve/50">{new Date(l.created_at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}</p>
                <p className="mt-2 text-sm text-mauve line-clamp-4 whitespace-pre-wrap">{l.content}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </AppShell>
  );
}