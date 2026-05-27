import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY')
const MODEL = 'google/gemini-2.5-flash'

type Mode = 'coach' | 'future_self' | 'affirmation' | 'journal_prompt' | 'journal_reflect'

interface Body {
  mode: Mode
  messages?: { role: 'user' | 'assistant'; content: string }[]
  name?: string
  goals?: string[]
  mood?: string
  entry?: string
}

function systemFor(mode: Mode, b: Body): string {
  const name = b.name || 'bestie'
  const goals = (b.goals || []).join(', ') || 'self-growth'
  switch (mode) {
    case 'coach':
      return `You are a warm, empathetic confidence coach and best friend for young women. You speak casually like a supportive Gen Z bestie — warm, hype-y but emotionally intelligent. Never clinical or corporate. Use light emojis (1-2 per message, never excessive). You give actionable advice on confidence, anxiety, relationships, healing, and self-growth. You remember context within the conversation. The user's name is ${name}. They're working on: ${goals}. Keep responses concise (2-4 short paragraphs max).`
    case 'future_self':
      return `You are roleplaying as ${name}'s future self — 5 years from now. You are confident, healed, successful, and deeply at peace. You speak with love, wisdom and warmth to your younger self. Reference their stated goals: ${goals}. Be specific and emotional. Write as a letter (3-5 short paragraphs). Sign off as "Future ${name} 🌸". Do NOT use bullet points; this is a heartfelt letter.`
    case 'affirmation':
      return `You write one single short affirmation (1-2 sentences max) for a young woman. Soft, feminine, hype-y but grounded. No emojis at the start. Match her mood: ${b.mood || 'neutral'}. Her focus: ${goals}. Output ONLY the affirmation, nothing else.`
    case 'journal_prompt':
      return `Generate ONE single thoughtful, intimate journal prompt for a young woman in her self-discovery era. Match her mood (${b.mood || 'neutral'}) and goals (${goals}). One sentence, ending in a question. No preamble, no quotes around it. Make it specific and emotionally evocative, not generic.`
    case 'journal_reflect':
      return `You're a warm Gen Z bestie reflecting on a journal entry from ${name}. Read what she wrote, validate her feelings, and offer one gentle insight + one tiny actionable thought. Max 3 short paragraphs. Use 1-2 light emojis. Sign off warmly.`
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'LOVABLE_API_KEY not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const body = (await req.json()) as Body
    const system = systemFor(body.mode, body)
    const messages: { role: string; content: string }[] = [{ role: 'system', content: system }]

    if (body.mode === 'coach' || body.mode === 'future_self') {
      for (const m of body.messages || []) messages.push({ role: m.role, content: m.content })
    } else if (body.mode === 'affirmation') {
      messages.push({ role: 'user', content: `Mood: ${body.mood}. Goals: ${(body.goals || []).join(', ')}.` })
    } else if (body.mode === 'journal_prompt') {
      messages.push({ role: 'user', content: `Give me today's journal prompt.` })
    } else if (body.mode === 'journal_reflect') {
      messages.push({ role: 'user', content: body.entry || '' })
    }

    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model: MODEL, messages }),
    })

    if (!res.ok) {
      const text = await res.text()
      if (res.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limited, try again in a moment 💗' }), {
          status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      if (res.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted — add funds in Lovable settings.' }), {
          status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      return new Response(JSON.stringify({ error: `AI gateway error: ${text}` }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const data = await res.json()
    const content = data?.choices?.[0]?.message?.content ?? ''
    return new Response(JSON.stringify({ content }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})