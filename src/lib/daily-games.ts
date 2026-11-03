/**
 * Daily English practice puzzles — a small set that changes every day, the same for everyone,
 * the way a daily newspaper puzzle works. Built entirely from a date seed, so there is nothing
 * to store, nothing to schedule and no cost: the same class on the same day always gets the
 * same puzzles, and tomorrow they are different.
 */

export type Puzzle =
  | { kind: 'scramble'; prompt: string; letters: string[]; answer: string; hint: string }
  | { kind: 'odd'; prompt: string; options: string[]; answer: string; hint: string }
  | { kind: 'blank'; prompt: string; options: string[]; answer: string; hint: string }
  | { kind: 'order'; prompt: string; words: string[]; answer: string; hint: string }

/* ----------------------------- seeded randomness ----------------------------- */
// Same seed in, same puzzles out. Seed = the day in India + the class.
function seeded(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000 }
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length]
const shuffle = <T,>(r: () => number, a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

/** Today's date in India, as YYYY-MM-DD — the puzzle changes at midnight IST. */
export const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10)

/* --------------------------------- content ---------------------------------- */
type Level = 'junior' | 'middle' | 'senior'
export function levelOf(className: string): Level {
  const n = Number(className.replace(/\D/g, ''))
  if (!n) return 'junior'            // Nursery, LKG, UKG
  return n <= 3 ? 'junior' : n <= 7 ? 'middle' : 'senior'
}

const WORDS: Record<Level, { word: string; hint: string }[]> = {
  junior: [
    { word: 'school', hint: 'You come here to learn' }, { word: 'water', hint: 'You drink it' },
    { word: 'mango', hint: 'A sweet yellow fruit' }, { word: 'teacher', hint: 'Teaches your class' },
    { word: 'friend', hint: 'You play with them' }, { word: 'garden', hint: 'Flowers grow here' },
    { word: 'morning', hint: 'Comes before afternoon' }, { word: 'bicycle', hint: 'It has two wheels' },
    { word: 'pencil', hint: 'You write with it' }, { word: 'mother', hint: 'She cares for you at home' },
  ],
  middle: [
    { word: 'library', hint: 'A quiet room full of books' }, { word: 'festival', hint: 'Diwali and Holi are these' },
    { word: 'journey', hint: 'Travelling from one place to another' }, { word: 'courage', hint: 'Bravery in difficulty' },
    { word: 'harvest', hint: 'Farmers do this to crops' }, { word: 'monsoon', hint: 'The rainy season' },
    { word: 'village', hint: 'Smaller than a town' }, { word: 'respect', hint: 'What we show our elders' },
    { word: 'practice', hint: 'Doing something again to improve' }, { word: 'kitchen', hint: 'Food is cooked here' },
  ],
  senior: [
    { word: 'ambition', hint: 'A strong wish to achieve something' }, { word: 'knowledge', hint: 'What education gives you' },
    { word: 'environment', hint: 'Nature around us' }, { word: 'confidence', hint: 'Belief in your own ability' },
    { word: 'responsible', hint: 'Someone who can be trusted with duties' }, { word: 'opportunity', hint: 'A good chance' },
    { word: 'discipline', hint: 'Following rules and routine' }, { word: 'community', hint: 'People living together in one area' },
    { word: 'achievement', hint: 'Something you succeed in doing' }, { word: 'tradition', hint: 'A custom passed down generations' },
  ],
}

const ODD: Record<Level, { options: string[]; answer: string; hint: string }[]> = {
  junior: [
    { options: ['apple', 'mango', 'banana', 'chair'], answer: 'chair', hint: 'Three are fruits' },
    { options: ['cow', 'dog', 'rose', 'cat'], answer: 'rose', hint: 'Three are animals' },
    { options: ['red', 'blue', 'green', 'run'], answer: 'run', hint: 'Three are colours' },
    { options: ['pen', 'book', 'bag', 'milk'], answer: 'milk', hint: 'Three are school things' },
    { options: ['father', 'sister', 'teacher', 'mother'], answer: 'teacher', hint: 'Three are family' },
  ],
  middle: [
    { options: ['happy', 'joyful', 'cheerful', 'angry'], answer: 'angry', hint: 'Three mean the same feeling' },
    { options: ['walked', 'played', 'running', 'studied'], answer: 'running', hint: 'Three are past tense' },
    { options: ['Hindi', 'English', 'Science', 'Maithili'], answer: 'Science', hint: 'Three are languages' },
    { options: ['river', 'lake', 'ocean', 'mountain'], answer: 'mountain', hint: 'Three hold water' },
    { options: ['quickly', 'slowly', 'beautiful', 'loudly'], answer: 'beautiful', hint: 'Three describe how' },
  ],
  senior: [
    { options: ['honest', 'truthful', 'sincere', 'cunning'], answer: 'cunning', hint: 'Three are positive qualities' },
    { options: ['however', 'therefore', 'beautiful', 'moreover'], answer: 'beautiful', hint: 'Three join ideas' },
    { options: ['was written', 'is built', 'were sold', 'he writes'], answer: 'he writes', hint: 'Three are passive voice' },
    { options: ['scarcity', 'shortage', 'abundance', 'deficiency'], answer: 'abundance', hint: 'Three mean "not enough"' },
    { options: ['poverty', 'pollution', 'prosperity', 'unemployment'], answer: 'prosperity', hint: 'Three are problems' },
  ],
}

const BLANK: Record<Level, { prompt: string; options: string[]; answer: string; hint: string }[]> = {
  junior: [
    { prompt: 'She ___ to school every day.', options: ['go', 'goes', 'going'], answer: 'goes', hint: 'She / he / it takes -s' },
    { prompt: 'I ___ a glass of milk now.', options: ['drinks', 'drinking', 'am drinking'], answer: 'am drinking', hint: 'Happening right now' },
    { prompt: 'There ___ two birds on the tree.', options: ['is', 'are', 'am'], answer: 'are', hint: 'More than one' },
    { prompt: 'This is ___ book.', options: ['my', 'me', 'I'], answer: 'my', hint: 'Belongs to me' },
  ],
  middle: [
    { prompt: 'He ___ his homework before dinner yesterday.', options: ['finish', 'finished', 'finishes'], answer: 'finished', hint: 'It happened yesterday' },
    { prompt: 'We have ___ in Darbhanga since 2019.', options: ['live', 'lived', 'living'], answer: 'lived', hint: 'Use with "have"' },
    { prompt: 'She is taller ___ her brother.', options: ['then', 'than', 'that'], answer: 'than', hint: 'Used for comparing' },
    { prompt: 'If it rains, we ___ stay at home.', options: ['will', 'would', 'were'], answer: 'will', hint: 'A real future possibility' },
  ],
  senior: [
    { prompt: 'The letter ___ by the principal yesterday.', options: ['signed', 'was signed', 'has signed'], answer: 'was signed', hint: 'Passive voice, past' },
    { prompt: 'If I ___ harder, I would have topped the class.', options: ['studied', 'had studied', 'study'], answer: 'had studied', hint: 'Regret about the past' },
    { prompt: 'He said that he ___ coming the next day.', options: ['is', 'was', 'will be'], answer: 'was', hint: 'Reported speech shifts back' },
    { prompt: 'Neither the teacher nor the students ___ present.', options: ['was', 'were', 'is'], answer: 'were', hint: 'Agrees with the nearer subject' },
  ],
}

const ORDER: Record<Level, string[]> = {
  junior: ['I like my new school.', 'The sun is very bright.', 'We play in the garden.', 'My mother cooks good food.', 'Birds sing in the morning.'],
  middle: ['Our teacher explained the lesson clearly.', 'We should always respect our elders.', 'The farmers are waiting for rain.', 'Reading books improves our vocabulary.', 'She practises English every single day.'],
  senior: ['Education is the most powerful weapon for change.', 'We must protect our environment for future generations.', 'Confidence grows through consistent and honest practice.', 'Hard work always defeats raw talent eventually.'],
}

/* -------------------------------- builder ---------------------------------- */

/** The puzzles for one class on one day. */
export function dailyPuzzles(className: string, day = todayIST()): Puzzle[] {
  const level = levelOf(className)
  const r = seeded(`${day}|${level}`)
  const out: Puzzle[] = []

  const w = pick(r, WORDS[level])
  out.push({ kind: 'scramble', prompt: 'Unscramble the word', letters: shuffle(r, w.word.split('')), answer: w.word, hint: w.hint })

  const o = pick(r, ODD[level])
  out.push({ kind: 'odd', prompt: 'Which one does not belong?', options: shuffle(r, o.options), answer: o.answer, hint: o.hint })

  const b = pick(r, BLANK[level])
  out.push({ kind: 'blank', prompt: b.prompt, options: shuffle(r, b.options), answer: b.answer, hint: b.hint })

  const sentence = pick(r, ORDER[level])
  out.push({ kind: 'order', prompt: 'Put the words in the right order', words: shuffle(r, sentence.replace(/[.]$/, '').split(' ')), answer: sentence, hint: 'Start with the person or thing doing the action' })

  const w2 = pick(seeded(`${day}|${level}|2`), WORDS[level].filter(x => x.word !== w.word))
  out.push({ kind: 'scramble', prompt: 'One more word', letters: shuffle(seeded(`${day}|${level}|s2`), w2.word.split('')), answer: w2.word, hint: w2.hint })

  return out
}

/** Light-hearted line shown with the score, so a low score never feels like a failure. */
export function scoreLine(correct: number, total: number) {
  const pct = correct / total
  if (pct === 1) return 'Perfect! Every single one correct.'
  if (pct >= 0.6) return 'Well done! Come back tomorrow for new puzzles.'
  if (pct >= 0.3) return 'Good try. Tomorrow brings a fresh set.'
  return 'Never mind — every attempt makes your English stronger.'
}
