'use client'

import { useMemo, useState } from 'react'
import { dailyPuzzles, scoreLine, todayIST, type Puzzle } from '@/lib/daily-games'
import { Btn } from './ui'

/**
 * A short set of English puzzles that changes every day — the same for every student in a class,
 * like a daily newspaper puzzle. Built from the date, so nothing is stored on the server and
 * there is no cost. The streak is kept on the student's own device only.
 */

const STREAK_KEY = 'mis-daily-streak'
type Streak = { lastDay: string; days: number; bestScore?: number }

function readStreak(): Streak {
  try { return JSON.parse(localStorage.getItem(STREAK_KEY) || '') as Streak } catch { return { lastDay: '', days: 0 } }
}
function saveStreak(correct: number): Streak {
  const today = todayIST()
  const prev = readStreak()
  if (prev.lastDay === today) return prev
  const yesterday = new Date(Date.now() + 5.5 * 3600_000 - 86400_000).toISOString().slice(0, 10)
  const next: Streak = { lastDay: today, days: prev.lastDay === yesterday ? (prev.days || 0) + 1 : 1, bestScore: Math.max(prev.bestScore ?? 0, correct) }
  try { localStorage.setItem(STREAK_KEY, JSON.stringify(next)) } catch { /* private mode: streak just won't persist */ }
  return next
}
export function streakDays() { try { return readStreak().days } catch { return 0 } }
export function playedToday() { try { return readStreak().lastDay === todayIST() } catch { return false } }

const card = 'rounded-3xl border border-line bg-white p-4 shadow-[0_2px_0_#eef1f6]'

export default function DailyGames({ className, onExit }: { className: string; onExit: () => void }) {
  const puzzles = useMemo(() => dailyPuzzles(className), [className])
  const [i, setI] = useState(0)
  const [answer, setAnswer] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [checked, setChecked] = useState<null | boolean>(null)
  const [correct, setCorrect] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [done, setDone] = useState(false)
  const [streak, setStreak] = useState<Streak | null>(null)

  const p: Puzzle = puzzles[i]
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim()

  const given = () => p.kind === 'order' ? picked.join(' ') : answer
  const check = () => {
    const ok = norm(given()) === norm(p.answer)
    setChecked(ok)
    if (ok) setCorrect(c => c + 1)
  }
  const next = () => {
    if (i + 1 >= puzzles.length) { setStreak(saveStreak(correct)); setDone(true); return }
    setI(i + 1); setAnswer(''); setPicked([]); setChecked(null); setShowHint(false)
  }

  if (done) {
    const line = scoreLine(correct, puzzles.length)
    return (
      <div className="space-y-4">
        <div className={`${card} space-y-3 text-center`}>
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Today&rsquo;s puzzles</p>
          <p className="text-5xl font-black text-navy">{correct}<span className="text-2xl text-muted">/{puzzles.length}</span></p>
          <p className="text-sm font-semibold text-muted">{line}</p>
          {streak && streak.days > 1 && <p className="rounded-2xl bg-brand/5 p-3 text-sm font-bold text-brand">🔥 {streak.days} days in a row!</p>}
          <p className="text-xs text-muted">New puzzles tomorrow morning.</p>
        </div>
        <Btn onClick={onExit} className="w-full">Back to Home</Btn>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={onExit} aria-label="Back" className="text-sm font-bold text-muted">← Back</button>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Puzzle {i + 1} of {puzzles.length}</p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-bg"><div className="h-full rounded-full bg-gradient-to-r from-brand to-cyan transition-all" style={{ width: `${((i) / puzzles.length) * 100}%` }} /></div>

      <div className={`${card} space-y-3`}>
        <p className="text-lg font-extrabold text-navy">{p.prompt}</p>

        {p.kind === 'scramble' && <>
          <div className="flex flex-wrap justify-center gap-2">{p.letters.map((l, n) => <span key={n} className="grid size-11 place-items-center rounded-xl bg-bg text-xl font-black uppercase text-navy">{l}</span>)}</div>
          <input className="min-h-12 w-full rounded-2xl border-2 border-line px-4 text-center text-lg font-bold uppercase tracking-widest outline-none focus:border-brand" placeholder="Type the word" value={answer} maxLength={20} onChange={e => setAnswer(e.target.value)} disabled={checked !== null} />
        </>}

        {(p.kind === 'odd' || p.kind === 'blank') && <div className="grid gap-2">
          {p.options.map(o => <button key={o} disabled={checked !== null} onClick={() => setAnswer(o)}
            className={`min-h-12 rounded-2xl border-2 px-4 text-left font-bold transition ${answer === o ? 'border-brand bg-brand/5 text-navy' : 'border-line bg-white text-navy'} ${checked !== null && o === p.answer ? 'border-ok bg-ok/10' : ''}`}>{o}</button>)}
        </div>}

        {p.kind === 'order' && <>
          <div className="min-h-14 rounded-2xl bg-bg p-2 text-center">
            {picked.length === 0 ? <span className="text-sm text-muted">Tap the words in order</span>
              : <div className="flex flex-wrap justify-center gap-1">{picked.map((w, n) => <button key={n} disabled={checked !== null} onClick={() => setPicked(picked.filter((_, j) => j !== n))} className="rounded-xl bg-brand px-2 py-1 text-sm font-bold text-white">{w}</button>)}</div>}
          </div>
          <div className="flex flex-wrap justify-center gap-2">{p.words.map((w, n) => <button key={n} disabled={checked !== null || picked.includes(w) && picked.filter(x => x === w).length >= p.words.filter(x => x === w).length}
            onClick={() => setPicked([...picked, w])} className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-bold text-navy disabled:opacity-30">{w}</button>)}</div>
        </>}

        {showHint && checked === null && <p className="rounded-2xl bg-bg p-3 text-sm text-muted">💡 {p.hint}</p>}
        {checked === true && <p className="rounded-2xl bg-ok/10 p-3 text-sm font-bold text-ok">✓ Correct!</p>}
        {checked === false && <p className="rounded-2xl bg-err/10 p-3 text-sm font-bold text-err">The answer is “{p.answer}”. {p.hint}</p>}
      </div>

      {checked === null
        ? <div className="grid grid-cols-2 gap-2">
            <Btn v="g" onClick={() => setShowHint(true)} disabled={showHint}>Hint</Btn>
            <Btn onClick={check} disabled={!given().trim()}>Check</Btn>
          </div>
        : <Btn onClick={next} className="w-full">{i + 1 >= puzzles.length ? 'See my score →' : 'Next puzzle →'}</Btn>}
    </div>
  )
}
