import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Sparkles, MessageCircleHeart, BookHeart, Mail } from "lucide-react";
import { motion } from "framer-motion";

const NAV = [
  { to: "/home", label: "home", icon: Home },
  { to: "/rituals", label: "rituals", icon: Sparkles },
  { to: "/coach", label: "coach", icon: MessageCircleHeart },
  { to: "/journal", label: "journal", icon: BookHeart },
  { to: "/future-self", label: "future", icon: Mail },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { location } = useRouterState();
  return (
    <div className="relative min-h-screen bg-aurora overflow-x-hidden">
      {/* floating orbs */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="animate-orb absolute -top-32 -left-20 w-[420px] h-[420px] rounded-full opacity-40"
             style={{ background: "radial-gradient(circle, var(--blush), transparent 70%)" }} />
        <div className="animate-orb absolute top-1/3 -right-24 w-[380px] h-[380px] rounded-full opacity-40"
             style={{ background: "radial-gradient(circle, var(--lavender), transparent 70%)", animationDelay: "-6s" }} />
        <div className="animate-orb absolute -bottom-40 left-1/4 w-[460px] h-[460px] rounded-full opacity-30"
             style={{ background: "radial-gradient(circle, var(--gold), transparent 70%)", animationDelay: "-12s" }} />
      </div>

      <motion.main
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 mx-auto max-w-md px-5 pt-6 pb-32"
      >
        {children}
      </motion.main>

      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 glass rounded-full px-2 py-2 shadow-lg shadow-mauve/10">
        <ul className="flex items-center gap-1">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <li key={to}>
                <Link to={to} className="block">
                  <motion.div
                    whileTap={{ scale: 0.9 }}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 transition-colors ${
                      active ? "bg-primary text-primary-foreground" : "text-mauve/70 hover:text-mauve"
                    }`}
                  >
                    <Icon className="size-4" />
                    <span className="text-[10px] font-medium tracking-wide">{label}</span>
                  </motion.div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}