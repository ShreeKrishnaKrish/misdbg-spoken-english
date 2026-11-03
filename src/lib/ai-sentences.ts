import 'server-only'

/**
 * Generates spoken-English practice sentences with Google's Gemini models, pitched at a CBSE
 * class level. Needs GOOGLE_AI_API_KEY (get one free at aistudio.google.com/apikey).
 * Without the key the feature simply stays switched off — teachers type sentences as before.
 */
const KEY = () => process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || ''
export const aiConfigured = () => Boolean(KEY())

// Tried in order: model names change between releases, so fall back rather than fail outright.
const MODELS = (process.env.GOOGLE_AI_MODEL ? [process.env.GOOGLE_AI_MODEL] : []).concat([
  'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash',
])

/** Roughly what a CBSE class can say aloud, used to keep sentences at the right level. */
const LEVELS: Record<string, string> = {
  Nursery: 'ages 3-4, 3 to 5 words, one simple idea, only very common words (greetings, family, colours, animals)',
  LKG: 'ages 4-5, 4 to 6 words, present tense only, everyday classroom and home words',
  UKG: 'ages 5-6, 5 to 7 words, simple present tense, familiar nouns and action verbs',
  'Class 1': 'ages 6-7, 6 to 8 words, simple present tense, school and family topics',
  'Class 2': 'ages 7-8, 6 to 9 words, simple present and simple past, daily routine topics',
  'Class 3': 'ages 8-9, 8 to 11 words, present and past tense, polite requests and descriptions',
  'Class 4': 'ages 9-10, 9 to 13 words, simple connectors (and, but, because), opinions about everyday life',
  'Class 5': 'ages 10-11, 10 to 14 words, future tense, comparisons, reasons',
  'Class 6': 'ages 11-12, 12 to 16 words, present continuous and present perfect, describing experiences',
  'Class 7': 'ages 12-13, 12 to 18 words, conditionals, giving and justifying an opinion',
  'Class 8': 'ages 13-14, 14 to 20 words, passive voice, discussing community and environment topics',
  'Class 9': 'ages 14-15, 15 to 22 words, reported speech, structured arguments, formal register',
  'Class 10': 'ages 15-16, 16 to 24 words, complex sentences, debate and interview style, board-exam register',
}

export type AiResult = { ok: true; sentences: string[] } | { ok: false; error: string }

export async function generateSentencesAI(className: string, count: number, topic?: string): Promise<AiResult> {
  const key = KEY()
  if (!key) return { ok: false, error: 'AI sentence help is not switched on. Ask the school to add a GOOGLE_AI_API_KEY in the site settings.' }
  const level = LEVELS[className]
  if (!level) return { ok: false, error: 'Please choose a class first.' }
  const n = Math.min(Math.max(Math.round(count) || 5, 1), 10)

  const prompt = `You write spoken-English practice sentences for an Indian CBSE-pattern school in Bihar.

Write exactly ${n} sentences for ${className} (${level}).
${topic ? `Theme: ${topic}.` : 'Use a mix of everyday school, home and community situations.'}

Rules:
- Each sentence must be natural spoken English a student says ALOUD to practise pronunciation and fluency.
- Match the class level exactly: vocabulary, sentence length and grammar as described above.
- Use Indian school context (teacher, assembly, tiffin, cricket, festivals, market) where natural.
- Keep them positive and classroom-appropriate. No politics, religion, caste, or anything upsetting.
- No numbering, no quotation marks, no extra commentary.

Return ONLY a JSON array of ${n} strings. Example: ["First sentence.","Second sentence."]`

  let lastErr = ''
  for (const model of MODELS) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.9, maxOutputTokens: 1200, responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(30_000),
      })
      if (!res.ok) {
        const body = await res.text().catch(() => '')
        if (res.status === 404) { lastErr = `model ${model} unavailable`; continue } // try the next model name
        if (res.status === 400 && body.includes('API_KEY')) return { ok: false, error: 'The Google AI key was not accepted. Ask the school to check GOOGLE_AI_API_KEY in the site settings.' }
        if (res.status === 429) return { ok: false, error: 'Google AI is busy or the free daily limit is reached. Please try again later, or type the sentences yourself.' }
        lastErr = `HTTP ${res.status}`; continue
      }
      const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
      const text = data.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? ''
      const parsed: unknown = JSON.parse(text.replace(/^```(?:json)?|```$/g, '').trim())
      const list = (Array.isArray(parsed) ? parsed : [])
        .filter((x): x is string => typeof x === 'string')
        .map(x => x.trim().replace(/^["'\d.\s)-]+/, '').trim())
        .filter(x => x.length > 2 && x.length <= 300)
        .slice(0, n)
      if (!list.length) { lastErr = 'empty reply'; continue }
      return { ok: true, sentences: list }
    } catch (e) {
      lastErr = e instanceof Error && e.name === 'TimeoutError' ? 'timed out' : 'could not be reached'
    }
  }
  return { ok: false, error: `Could not get sentences from Google AI (${lastErr}). Please try again, or type them yourself.` }
}
