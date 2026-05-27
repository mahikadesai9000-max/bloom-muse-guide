import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { callGlowAI, type Profile } from "@/lib/glow";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

export const Route = createFileRoute("/coach")({
  component: Coach,
  head: () => ({ meta: [{ title: "AI coach — she glows different" }] }),
});

const QUICK = [
  "I need a confidence boost",
  "Help with my morning routine",
  "I'm going through a breakup",
  "I have social anxiety",
];

type Msg = { role: "user" | "assistant"; content: string };

function Coach() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      setProfile(p as Profile);
      const { data } = await supabase.from("chat_messages")
        .select("role,content").eq("user_id", user.id).eq("chat_type", "coach")
        .order("created_at", { ascending: true }).limit(50);
      setMessages((data || []) as Msg[]);
    })();
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  async function send(text: string) {
    if (!text.trim() || !user || !profile || thinking) return;
    const userMsg: Msg = { role: "user", content: text };
    const next = [...messages, userMsg];
    setMessages(next); setInput(""); setThinking(true);
    await supabase.from("chat_messages").insert({
      user_id: user.id, role: "user", content: text, chat_type: "coach",
    });
    try {
      const reply = await callGlowAI({
        mode: "coach", name: profile.name, goals: profile.goals,
        messages: next.slice(-12),
      });
      setMessages([...next, { role: "assistant", content: reply }]);
      await supabase.from("chat_messages").insert({
        user_id: user.id, role: "assistant", content: reply, chat_type: "coach",
      });
    } catch (e: any) {
      toast.error(e.message || "coach got shy 🙈");
    } finally {
      setThinking(false);
    }
  }

  return (
    <AppShell>
      <Toaster />
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-mauve/50">your bestie</p>
        <h1 className="text-3xl font-display text-mauve mt-1">confidence coach 💗</h1>
      </header>

      <div ref={scrollRef} className="mt-5 space-y-3 max-h-[60vh] overflow-y-auto pr-1">
        {messages.length === 0 && !thinking && (
          <div className="glass rounded-3xl p-5 text-mauve/80 text-sm">
            hi bestie 🌸 i'm here for whatever you're moving through. tap a prompt or just type.
          </div>
        )}
        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === "user"
                  ? "ml-auto bg-mauve text-cream rounded-br-md"
                  : "mr-auto glass text-mauve rounded-bl-md"
              }`}
            >{m.content}</motion.div>
          ))}
          {thinking && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="mr-auto glass rounded-3xl px-4 py-3 flex gap-1 rounded-bl-md">
              {[0,1,2].map((i) => (
                <motion.span key={i}
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                  className="w-1.5 h-1.5 rounded-full bg-mauve/50" />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 mt-4">
          {QUICK.map((q) => (
            <motion.button key={q} whileTap={{ scale: 0.96 }} onClick={() => send(q)}
              className="text-xs rounded-full bg-white/60 border border-mauve/10 px-3 py-2 text-mauve">
              {q}
            </motion.button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="mt-4 flex gap-2 sticky bottom-24"
      >
        <input
          value={input} onChange={(e) => setInput(e.target.value)}
          placeholder="tell me what's on your heart..."
          className="flex-1 rounded-full glass px-5 py-3 outline-none text-mauve placeholder:text-mauve/40"
        />
        <motion.button whileTap={{ scale: 0.9 }} type="submit"
          className="size-12 rounded-full bg-mauve text-cream flex items-center justify-center">
          <Send className="size-4" />
        </motion.button>
      </form>
    </AppShell>
  );
}