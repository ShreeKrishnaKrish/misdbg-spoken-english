'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Dictation button for text fields, using the browser's own speech recognition.
 * No key, no cost, nothing sent to us — the browser does the recognition.
 * Chrome and Edge support it (Android included); Safari and Firefox do not, so the button
 * simply does not render there and teachers type as before.
 */

type SpeechResultList = { length: number;[i: number]: { 0: { transcript: string }; isFinal: boolean } }
type SpeechRecognitionLike = {
  lang: string; continuous: boolean; interimResults: boolean
  start(): void; stop(): void; abort(): void
  onresult: ((e: { resultIndex: number; results: SpeechResultList }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type Ctor = new () => SpeechRecognitionLike
const getCtor = (): Ctor | undefined =>
  typeof window === 'undefined' ? undefined
    : (window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: Ctor }).webkitSpeechRecognition

/** Sentence case, and a full stop if the speaker didn't dictate punctuation. */
function tidy(text: string) {
  const t = text.trim().replace(/\s+/g, ' ')
  if (!t) return ''
  const cased = t.charAt(0).toUpperCase() + t.slice(1)
  return /[.?!]$/.test(cased) ? cased : `${cased}.`
}

export function MicButton({ onText, label = 'Dictate this sentence', lang = 'en-IN' }: { onText: (text: string) => void; lang?: string; label?: string }) {
  const [supported, setSupported] = useState(false)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    setSupported(Boolean(getCtor()))
    return () => { try { ref.current?.abort() } catch { /* already stopped */ } }
  }, [])

  const toggle = () => {
    if (listening) { ref.current?.stop(); return }
    const Ctor = getCtor()
    if (!Ctor) return
    setError('')
    const r = new Ctor()
    r.lang = lang
    r.continuous = false
    r.interimResults = false
    r.onresult = e => {
      let said = ''
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) said += e.results[i][0].transcript
      const text = tidy(said)
      if (text) onText(text)
    }
    r.onerror = e => {
      setError(e.error === 'not-allowed' ? 'Microphone blocked. Allow it in the browser address bar.'
        : e.error === 'no-speech' ? 'Nothing heard. Tap and speak again.'
        : e.error === 'network' ? 'Speech service unreachable. Check the internet.'
        : 'Could not hear that. Please try again.')
      setListening(false)
    }
    r.onend = () => setListening(false)
    ref.current = r
    try { r.start(); setListening(true) } catch { setError('Could not start the microphone.') }
  }

  if (!supported) return null
  return (
    <span className="relative inline-flex">
      <button
        type="button" onClick={toggle} aria-label={label} title={label}
        aria-pressed={listening}
        className={`grid size-11 shrink-0 place-items-center rounded-2xl border transition ${listening ? 'animate-pulse border-err bg-err text-white' : 'border-line bg-white text-brand hover:bg-bg'}`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="size-5">
          <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </button>
      {(listening || error) && (
        <span role="status" className={`absolute left-1/2 top-full z-10 mt-1 w-48 -translate-x-1/2 rounded-xl px-2 py-1 text-center text-[0.7rem] font-semibold shadow-lg ${error ? 'bg-err text-white' : 'bg-navy text-white'}`}>
          {error || 'Listening… speak now'}
        </span>
      )}
    </span>
  )
}
