import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/hooks/useAuth";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({ meta: [{ title: "sign in — she glows different" }] }),
});

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate({ to: "/home" });
  }, [user, navigate]);

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { name }, emailRedirectTo: `${window.location.origin}/home` },
        });
        if (error) throw error;
        toast.success("welcome to your glow-up era 🌸");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err: any) {
      toast.error(err.message || "something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/home",
    });
    if (result.error) { toast.error("google sign-in failed"); setBusy(false); return; }
    if (result.redirected) return;
    navigate({ to: "/home" });
  }

  return (
    <div className="relative min-h-screen bg-aurora flex items-center justify-center p-6">
      <Toaster />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass relative z-10 w-full max-w-md rounded-3xl p-8 shadow-xl shadow-mauve/10"
      >
        <Link to="/" className="text-xs text-mauve/60 tracking-widest uppercase">← back</Link>
        <h1 className="mt-4 text-3xl font-display font-semibold text-mauve">
          {mode === "signup" ? "start glowing ✨" : "welcome back 🌸"}
        </h1>
        <p className="text-sm text-mauve/60 mt-1">
          {mode === "signup" ? "your soft-luxury era begins now." : "we missed you, bestie."}
        </p>

        <button
          onClick={handleGoogle}
          disabled={busy}
          className="mt-6 w-full rounded-full bg-white border border-mauve/10 py-3 font-medium text-mauve flex items-center justify-center gap-2 hover:bg-white/90 transition"
        >
          <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6 29.3 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35 26.8 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C41 35.5 44 30.3 44 24c0-1.3-.1-2.3-.4-3.5z"/></svg>
          continue with google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-mauve/40">
          <span className="flex-1 h-px bg-mauve/20" /> or <span className="flex-1 h-px bg-mauve/20" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3">
          {mode === "signup" && (
            <input
              required value={name} onChange={(e) => setName(e.target.value)}
              placeholder="your name"
              className="w-full rounded-2xl bg-white/70 border border-mauve/10 px-4 py-3 outline-none focus:ring-2 focus:ring-blush"
            />
          )}
          <input
            required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="email"
            className="w-full rounded-2xl bg-white/70 border border-mauve/10 px-4 py-3 outline-none focus:ring-2 focus:ring-blush"
          />
          <input
            required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="password"
            className="w-full rounded-2xl bg-white/70 border border-mauve/10 px-4 py-3 outline-none focus:ring-2 focus:ring-blush"
          />
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={busy}
            className="w-full rounded-full bg-mauve text-cream py-3 font-medium disabled:opacity-60"
          >
            {busy ? "..." : mode === "signup" ? "create my glow account" : "sign in"}
          </motion.button>
        </form>

        <p className="mt-5 text-center text-sm text-mauve/60">
          {mode === "signup" ? "already a glow girl?" : "new here?"}{" "}
          <button
            onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
            className="text-mauve font-medium underline underline-offset-4"
          >
            {mode === "signup" ? "sign in" : "sign up"}
          </button>
        </p>
      </motion.div>
    </div>
  );
}