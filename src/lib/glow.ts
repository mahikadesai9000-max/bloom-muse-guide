import { supabase } from "@/integrations/supabase/client";

export const FOCUS_OPTIONS = [
  "confidence", "healing", "focus", "routines",
  "social anxiety", "glow-up", "career", "relationships",
];

export const AVATAR_EMOJIS = ["🌸", "✨", "🦋", "🌷", "💫", "🕊️", "🍑", "🌙", "💗", "🫧", "🍓", "🌻"];

export const MOODS = [
  { key: "radiant", emoji: "🌟", label: "radiant", score: 5 },
  { key: "good",    emoji: "🌷", label: "good",    score: 4 },
  { key: "okay",    emoji: "🫧", label: "okay",    score: 3 },
  { key: "tender",  emoji: "🥺", label: "tender",  score: 2 },
  { key: "heavy",   emoji: "🌧️", label: "heavy",   score: 1 },
] as const;

export const DEFAULT_RITUALS = [
  { name: "water",   emoji: "💧", label: "hydrate" },
  { name: "stretch", emoji: "🧘🏽‍♀️", label: "stretch" },
  { name: "phone-free morning", emoji: "📵", label: "phone-free morning" },
  { name: "gratitude", emoji: "📓", label: "gratitude" },
  { name: "walk",    emoji: "🚶🏽‍♀️", label: "walk" },
  { name: "skincare", emoji: "✨", label: "skincare" },
];

export function greetingFor(name?: string | null) {
  const h = new Date().getHours();
  const part = h < 12 ? "good morning" : h < 17 ? "good afternoon" : "good evening";
  const who = name ? `, ${name.toLowerCase()}` : ", bestie";
  const emoji = h < 12 ? "🌸" : h < 17 ? "☁️" : "🌙";
  return `${part}${who} ${emoji}`;
}

export function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

export async function callGlowAI(payload: Record<string, unknown>): Promise<string> {
  const { data, error } = await supabase.functions.invoke("glow-ai", { body: payload });
  if (error) throw error;
  if ((data as any)?.error) throw new Error((data as any).error);
  return (data as { content: string }).content;
}

export type Profile = {
  id: string;
  name: string | null;
  avatar_emoji: string | null;
  goals: string[] | null;
  reset_time: string | null;
  subscription_tier: string | null;
  onboarded: boolean | null;
};

export async function calcStreak(userId: string): Promise<number> {
  const { data } = await supabase
    .from("ritual_completions")
    .select("completed_on")
    .eq("user_id", userId)
    .order("completed_on", { ascending: false })
    .limit(60);
  if (!data || data.length === 0) return 0;
  const days = Array.from(new Set(data.map((r) => r.completed_on)));
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < days.length; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    if (days.includes(iso)) streak++;
    else if (i === 0) {
      // allow skipping today if not yet done — check yesterday
      const y = new Date(today); y.setDate(today.getDate() - 1);
      if (days.includes(y.toISOString().slice(0, 10))) { streak++; continue; }
      else break;
    } else break;
  }
  return streak;
}