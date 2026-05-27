import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "She Glows Different — your soft-luxury glow-up era" },
      { name: "description", content: "An AI-powered glow-up app for Gen Z girls. Rituals, journaling, mood check-ins, and your future self." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && user) navigate({ to: "/home" });
  }, [user, loading, navigate]);

  return (
    <div className="relative min-h-screen bg-aurora overflow-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0">
        <div className="animate-orb absolute -top-20 -left-10 w-[420px] h-[420px] rounded-full opacity-50"
             style={{ background: "radial-gradient(circle, var(--blush), transparent 70%)" }} />
        <div className="animate-orb absolute top-1/3 -right-20 w-[420px] h-[420px] rounded-full opacity-40"
             style={{ background: "radial-gradient(circle, var(--lavender), transparent 70%)", animationDelay: "-7s" }} />
      </div>

      <main className="relative z-10 mx-auto max-w-md px-6 pt-24 pb-12 flex flex-col min-h-screen">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="flex-1 flex flex-col justify-center"
        >
          <p className="text-xs uppercase tracking-[0.3em] text-mauve/60 mb-4">she glows different</p>
          <h1 className="text-5xl font-display font-semibold leading-[1.05] text-mauve">
            your <em className="text-blush">soft-luxury</em> glow-up era.
          </h1>
          <p className="mt-5 text-mauve/70 text-base leading-relaxed">
            an AI bestie for your confidence, healing & daily rituals — built for the girls who deserve more.
          </p>

          <div className="mt-10 space-y-3">
            <Link to="/auth" search={{ mode: "signup" } as any}>
              <motion.button
                whileTap={{ scale: 0.97 }}
                className="w-full rounded-full bg-mauve text-cream px-6 py-4 font-medium shadow-lg shadow-mauve/20"
              >
                begin my glow-up ✨
              </motion.button>
            </Link>
            <Link to="/auth">
              <button className="w-full rounded-full glass px-6 py-4 font-medium text-mauve">
                i already glow
              </button>
            </Link>
          </div>
        </motion.div>

        <p className="text-center text-xs text-mauve/50 mt-12">
          made with 💗 for girls in their healing era
        </p>
      </main>
    </div>
  );
}
