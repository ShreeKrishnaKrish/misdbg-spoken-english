'use client'
// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================

import { useEffect, useRef, useState } from 'react'
import {
  confirmStudent, lookupStudent, registerStudent, studentDashboard, studentLogout, studentMe,
  type AssignmentView, type SchoolInfo, type SentenceView, type StudentMatch, type StudentProfile,
} from '../actions'
import { SECTIONS, CLASSES, Badge, Btn, BELL, MIC, LOOK, Icon, LogoMark, Logo, Ring } from './ui'
import DailyGames, { playedToday } from './DailyGames'

// Spoken English student app (installable on Android). Every action is verified on the server.
// The school's name and branches come from the server (see page.tsx).

type Screen = 'splash' | 'login' | 'home' | 'practice' | 'history' | 'progress' | 'profile' | 'alerts' | 'games'

export default function StudentApp({ school }: { school: SchoolInfo | null }) {
  const branches = school?.branches ?? []
  const [screen, setScreen] = useState<Screen>('splash')
  const [me, setMe] = useState<StudentProfile | null>(null)
  const [assignments, setAssignments] = useState<AssignmentView[]>([])
  const [loadErr, setLoadErr] = useState('')
  const [form, setForm] = useState({ name: '', branch: '', cls: '', section: SECTIONS.length > 1 ? '' : (SECTIONS[0] ?? 'Main'), adm: '' })
  const [err, setErr] = useState('')
  const [checking, setChecking] = useState(false)
  const [found, setFound] = useState<StudentMatch[]>([])
  const [pick, setPick] = useState('')
  // True when this roll number is new in the class: the student types their name once.
  const [isNew, setIsNew] = useState(false)
  const [newName, setNewName] = useState('')
  // The 4-digit code a returning student must also type in.
  const [code, setCode] = useState('')
  // Set right after registering: the code to show the student once, before they reach Home.
  const [newCode, setNewCode] = useState('')
  const [cur, setCur] = useState(0)
  // Which assignment the practice screen is showing. Fixed: previously it always used the newest
  // open assignment, so "Record again" from My Videos opened the wrong sentence for older work.
  const [selId, setSelId] = useState<string>()
  const [rec, setRec] = useState<'idle' | 'live' | 'recording' | 'preview' | 'uploading' | 'done'>('idle')
  const [secs, setSecs] = useState(0)
  const [prog, setProg] = useState(0)
  const [camErr, setCamErr] = useState('')
  const [take, setTake] = useState<string>()
  const [upErr, setUpErr] = useState('')
  const [gamesDone, setGamesDone] = useState(false)
  const [watch, setWatch] = useState<SentenceView>()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recRef = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  const live = assignments
  const a = assignments.find(x => x.id === selId) ?? assignments.find(x => !x.closed) ?? assignments[0]
  const all = live.flatMap(x => x.sentences)
  const submitted = all.filter(s => s.version > 0).length
  const accepted = all.filter(s => s.status === 'Accepted').length
  const homeA = assignments.find(x => !x.closed) ?? assignments[0]
  const done = homeA ? homeA.sentences.filter(s => s.status === 'Submitted' || s.status === 'Accepted').length : 0
  const pct = homeA && homeA.sentences.length ? (done / homeA.sentences.length) * 100 : 0
  // Notifications: newly published assignments (their sentences), tracked as seen per student on this device.
  const [seen, setSeen] = useState<string[]>([])
  useEffect(() => { if (me) { try { setSeen(JSON.parse(localStorage.getItem(`mis-seen-${me.id}`) || '[]')) } catch { setSeen([]) } } }, [me])
  const alerts = [...assignments].filter(x => !x.closed).sort((p, q) => q.postedAt.localeCompare(p.postedAt))
  const unseen = alerts.filter(x => !seen.includes(x.id))
  const markSeen = () => { if (!me) return; const ids = Array.from(new Set([...seen, ...alerts.map(x => x.id)])); setSeen(ids); localStorage.setItem(`mis-seen-${me.id}`, JSON.stringify(ids)) }
  const openAlerts = () => setScreen('alerts')
  useEffect(() => { if (screen === 'alerts') { const t = setTimeout(markSeen, 1200); return () => clearTimeout(t) } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [screen, alerts.length])
  const hr = new Date().getHours()
  const greet = hr < 12 ? 'GOOD MORNING' : hr < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING'
  const initials = form.name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'S'

  const loadDash = () => studentDashboard().then(r => {
    if (r.ok) { setAssignments(r.assignments); setLoadErr(''); return }
    setLoadErr(r.error); setMe(null); setScreen('login')
  }).catch(() => setLoadErr('Could not reach the school server.'))
  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}) }, [])
  // Restore a signed-in student after refresh.
  useEffect(() => { studentMe().then(m => { if (m) { setMe(m); setForm(f => ({ ...f, name: m.name, branch: m.branch, cls: m.className })); loadDash() } }).catch(() => {}) /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [])
  const stopCam = () => { streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null }
  useEffect(() => () => stopCam(), [])
  useEffect(() => { if (screen !== 'practice') { stopCam(); setRec('idle') } }, [screen])
  useEffect(() => {
    if (rec !== 'recording') return
    const t = setInterval(() => setSecs(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [rec])
  useEffect(() => { if (rec === 'recording' && secs >= 30) recRef.current?.stop() }, [rec, secs])
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if ((rec === 'live' || rec === 'recording') && streamRef.current) { v.srcObject = streamRef.current; v.muted = true; v.play().catch(() => {}) }
    else if (rec === 'preview' && take) { v.srcObject = null; v.src = take; v.muted = false; v.play().catch(() => {}) }
  }, [rec, take])

  const speak = (t: string) => {
    if (!('speechSynthesis' in window)) return
    const u = new SpeechSynthesisUtterance(t); u.lang = 'en-IN'; u.rate = 0.85
    speechSynthesis.cancel(); speechSynthesis.speak(u)
  }
  const resetFound = () => { setFound([]); setPick(''); setErr(''); setIsNew(false); setCode('') }
  const find = () => {
    if (!form.branch || !form.cls || !/^\d{1,3}$/.test(form.adm.trim())) return setErr('Please choose your school and class, then type your roll number (numbers only, e.g. 12).')
    setChecking(true); setErr('')
    lookupStudent({ branch: form.branch, className: form.cls, admissionNumber: form.adm.trim() })
      .then(r => { if (!r.ok) return setErr(r.error); setIsNew(r.isNew); setFound(r.matches); setPick(r.matches.length === 1 ? r.matches[0].id : '') })
      .catch(() => setErr('Could not reach the school server. Please try again.'))
      .finally(() => setChecking(false))
  }
  const register = () => {
    if (newName.trim().replace(/[^A-Za-z]/g, '').length < 2) return setErr('Please type your full name in English letters, e.g. Priya Kumari.')
    setChecking(true); setErr('')
    registerStudent({ branch: form.branch, className: form.cls, admissionNumber: form.adm.trim(), name: newName })
      .then(r => {
        if (!r.ok) return setErr(r.error)
        // Don't go to Home yet — show the new access code first; "Continue" below finishes sign-in.
        setMe(r.student); setForm(f => ({ ...f, name: r.student.name, adm: '' })); setNewName(''); resetFound(); setNewCode(r.accessCode)
      })
      .catch(() => setErr('Could not reach the school server. Please try again.'))
      .finally(() => setChecking(false))
  }
  const login = () => {
    if (!pick) return setErr('Please tap your name.')
    if (code.trim().replace(/\D/g, '').length < 1) return setErr('Please enter your 4-digit access code.')
    setChecking(true); setErr('')
    confirmStudent({ branch: form.branch, className: form.cls, admissionNumber: form.adm, id: pick, accessCode: code })
      .then(r => {
        if (!r.ok) return setErr(r.error)
        setMe(r.student); setForm(f => ({ ...f, name: r.student.name, adm: '' })); resetFound(); loadDash(); setScreen('home')
      })
      .catch(() => setErr('Could not reach the school server. Please try again.'))
      .finally(() => setChecking(false))
  }
  const openCam = async () => {
    setCamErr('')
    if (!navigator.mediaDevices?.getUserMedia) return setCamErr('This browser cannot open the camera. Please use Chrome or the Spoken English app.')
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: true })
      setRec('live')
    } catch { setCamErr('Camera or microphone access was blocked. Allow access in your browser settings to record.') }
  }
  const startRec = () => {
    if (!streamRef.current) return
    chunks.current = []
    // Pick a format this phone can record (Android Chrome: WebM, iPhone Safari: MP4).
    const mimeType = typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
      ? ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4;codecs=avc1,mp4a', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t))
      : undefined
    let r: MediaRecorder
    try { r = new MediaRecorder(streamRef.current, { mimeType, videoBitsPerSecond: 900_000, audioBitsPerSecond: 64_000 }) }
    catch { try { r = new MediaRecorder(streamRef.current) } catch { setCamErr('Recording is not supported in this browser. Please update Chrome or use the Spoken English app.'); return } }
    r.ondataavailable = e => { if (e.data.size) chunks.current.push(e.data) }
    r.onstop = () => {
      const type = (r.mimeType || mimeType || 'video/webm').split(';')[0]
      setTake(old => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(new Blob(chunks.current, { type })) })
      setRec('preview')
    }
    recRef.current = r; r.start(1000); setSecs(0); setRec('recording')
  }
  const submit = async () => {
    if (!a || !take) return
    const s = a.sentences[cur]
    setRec('uploading'); setProg(0); setUpErr('')
    // Keep the error specific so a stuck upload tells the admin what to fix (storage keys, CORS,
    // internet, etc.) rather than a generic "check your internet" that could mean anything.
    const failUpload = (msg: string, status?: number) => { setUpErr(msg); setRec('preview'); if (status === 401) { setMe(null); setScreen('login') } }
    try {
      const blob = await fetch(take).then(r => r.blob())
      if (!blob.size) return failUpload('Recording is empty. Please tap Retake and record again.')
      const type = (blob.type || 'video/webm').split(';')[0]

      // Plan A — upload straight to private storage with a one-time link. Fastest, and the video
      // never passes through the school's own server.
      const uploadDirect = async () => {
        const startRes = await fetch('/student-upload/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ assignmentId: a.id, sentenceId: s.id, mimeType: type, size: blob.size }) })
        const start: { ok?: boolean; error?: string; url?: string; key?: string } = await startRes.json().catch(() => ({}))
        if (!startRes.ok || !start.ok || !start.url || !start.key) throw Object.assign(new Error(start.error || `start-${startRes.status}`), { status: startRes.status, fatal: startRes.status === 401 || startRes.status === 403 || startRes.status === 409 })
        // Send raw bytes rather than the Blob: a Blob makes the browser add its own Content-Type
        // header, which turns this into a "preflighted" request that the simple CORS presets on
        // storage dashboards reject. Raw bytes keep it a plain request that those presets allow.
        const bytes = await blob.arrayBuffer()
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest()
          xhr.open('PUT', start.url!)
          xhr.timeout = 120_000
          xhr.upload.onprogress = e => { if (e.lengthComputable) setProg(Math.min(95, Math.round((e.loaded / e.total) * 95))) }
          xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`storage-${xhr.status}`)))
          xhr.onerror = () => reject(new Error('storage-blocked'))
          xhr.ontimeout = () => reject(new Error('timeout'))
          xhr.send(bytes)
        })
        const finRes = await fetch('/student-upload/finish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ assignmentId: a.id, sentenceId: s.id, key: start.key }) })
        const fin: { ok?: boolean; error?: string } = await finRes.json().catch(() => ({}))
        if (!finRes.ok || !fin.ok) throw Object.assign(new Error(fin.error || `finish-${finRes.status}`), { status: finRes.status, fatal: true })
      }

      // Plan B — send the video to the school's own server, which saves it to storage itself.
      // Used only if Plan A is blocked (usually storage CORS rules that can't be fully set from a
      // storage dashboard). Slower and size-limited, so it is never the first choice.
      const viaServer = async () => {
        setProg(10)
        const fd = new FormData()
        fd.append('assignmentId', a.id); fd.append('sentenceId', s.id)
        fd.append('file', new File([blob], `take.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type }))
        const res = await new Promise<{ status: number; body: string }>((resolve, reject) => {
          const xhr = new XMLHttpRequest()
          xhr.open('POST', '/student-upload/via-server')
          xhr.timeout = 120_000
          xhr.upload.onprogress = e => { if (e.lengthComputable) setProg(Math.min(95, 10 + Math.round((e.loaded / e.total) * 85))) }
          xhr.onload = () => resolve({ status: xhr.status, body: xhr.responseText })
          xhr.onerror = () => reject(new Error('Could not reach the school server. Check your internet, then tap Submit again.'))
          xhr.ontimeout = () => reject(new Error('Upload timed out. Try again on a stronger internet connection, or record a shorter video.'))
          xhr.send(fd)
        })
        const out: { ok?: boolean; error?: string } = (() => { try { return JSON.parse(res.body) } catch { return {} } })()
        if (res.status === 413) throw new Error('The recording is too large to send. Please record a shorter video (about 15 seconds), then tap Submit.')
        if (!out.ok) throw Object.assign(new Error(out.error || `Upload failed (code ${res.status}). Please tap Submit again.`), { status: res.status })
      }

      try {
        await uploadDirect()
      } catch (e) {
        const err = e as Error & { status?: number; fatal?: boolean }
        // Anything the school server itself rejected (not signed in, assignment closed, already
        // accepted) is final — retrying a different way would not help.
        if (err.fatal) return failUpload(err.message.startsWith('start-') || err.message.startsWith('finish-') ? 'Could not save the recording. Please tap Submit again.' : err.message, err.status)
        await viaServer()
      }
      setProg(100); URL.revokeObjectURL(take); setTake(undefined); stopCam(); setRec('done'); loadDash()
    } catch (e) {
      failUpload(e instanceof Error && e.message ? e.message : 'Upload failed. Please tap Submit again.')
    }
  }
  // Read once on the client; localStorage is not available during server rendering.
  useEffect(() => { setGamesDone(playedToday()) }, [screen])

  const openSentence = (assignmentId: string, i: number) => { setSelId(assignmentId); setCur(Math.max(0, i)); setRec('idle'); setUpErr(''); setScreen('practice') }

  const field = 'min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-ink placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none'
  const card = 'rounded-3xl border border-line bg-white p-4 shadow-[0_4px_0_#e5eaf3,0_16px_32px_-22px_rgba(16,26,53,.4)]'
  const step = (n: number, t: string) => <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted"><span className="grid size-5 place-items-center rounded-full bg-brand text-[0.65rem] text-white">{n}</span>{t}</p>
  const chip = (on: boolean) => `min-h-12 rounded-2xl border text-sm font-bold transition active:scale-95 ${on ? 'border-brand bg-brand text-white shadow-[0_3px_0_#2a5fd0]' : 'border-line bg-white text-ink shadow-[0_3px_0_#e5eaf3] hover:border-brand/40'}`
  const footer = <p className="border-t border-line pt-4 text-center text-[0.62rem] font-bold tracking-[0.22em] text-muted">{school?.name === 'Manas International School' ? 'MANAS INTERNATIONAL SCHOOL, DARBHANGA' : (school?.name ?? '').toUpperCase()}</p>
  const navItems: [Screen, string, string][] = [['home', 'Home', 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'], ['history', 'My Videos', 'M4 6h11v12H4zM15 10l5-3v10l-5-3'], ['progress', 'Progress', 'M4 20V10M10 20V4M16 20v-7M22 20H2'], ['profile', 'Profile', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-7 8-7s8 3 8 7']]

  return (
    <main className="min-h-[100dvh] bg-bg font-sans text-ink sm:py-6">
      <div className="relative mx-auto flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-white sm:h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:border sm:border-line sm:shadow-[0_40px_80px_-30px_rgba(16,26,53,.35)]">
        <div className="relative flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-[calc(env(safe-area-inset-top)+3.25rem)] sm:pt-6">

          {screen === 'splash' && <div className="flex h-full flex-col text-center">
            <div className="flex flex-1 flex-col items-center justify-center gap-7">
              <div className="relative"><div className="absolute inset-2 rounded-full bg-brand/25 blur-2xl" /><div className="relative animate-[float_4s_ease-in-out_infinite]"><LogoMark size="size-32" /></div></div>
              <div><h1 className="text-[2.1rem] font-extrabold leading-tight tracking-tight text-navy"><span className="text-brand">Spoken</span> English</h1></div>
              <div className="grid w-full grid-cols-3 gap-2">{([['Speak', 'M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12zM8.5 12h.01M12 12h.01M15.5 12h.01'], ['Record', MIC], ['Improve', 'M3 17l6-6 4 4 8-8M15 7h6v6']] as const).map(([t, d], i) =>
                <div key={t} className="rounded-2xl border border-line bg-white px-2 py-3 shadow-[0_3px_0_#e5eaf3] animate-[pop_.5s_ease-out_both]" style={{ animationDelay: `${0.15 * i}s` }}>
                  <div className="mx-auto mb-1.5 grid size-10 place-items-center rounded-xl bg-brand/10 text-brand"><Icon d={d} /></div><p className="text-xs font-bold">{t}</p></div>)}</div>
            </div>
            <Btn onClick={() => setScreen(me ? 'home' : 'login')} className="mb-5 w-full text-base">Get Started</Btn>
            {footer}
          </div>}

          {screen === 'login' && (newCode ? <div className="space-y-5">
            <Logo school={school} />
            <div className="space-y-3 rounded-3xl border-2 border-brand bg-brand/5 p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">Your access code</p>
              <p className="text-5xl font-black tracking-[0.25em] text-navy">{newCode}</p>
              <p className="text-sm text-muted">Write this down somewhere safe, or tell your class teacher so it can be saved for you. Every time you log in, you will need your roll number <b>and</b> this code together.</p>
            </div>
            <Btn onClick={() => { setNewCode(''); loadDash(); setScreen('home') }} className="w-full">I've written it down — Continue →</Btn>
          </div> : <div className="space-y-5">
            <Logo school={school} />
            <div><h1 className="text-[1.75rem] font-extrabold text-navy">Student Login</h1><p className="text-sm text-muted">Quick steps to start practising.</p></div>
            {school?.paused && <p role="status" className="rounded-2xl border border-warn/40 bg-warn/10 p-3 text-sm font-semibold text-navy">{school.paused}</p>}
            <div>{step(1, 'My school')}<div className="grid grid-cols-2 gap-2">{branches.map(b => <button key={b} className={chip(form.branch === b)} onClick={() => { setForm({ ...form, branch: b }); resetFound() }}>{b}</button>)}</div></div>
            <div>{step(2, 'My class')}<div className="grid grid-cols-4 gap-2">{CLASSES.map(c => <button key={c} className={chip(form.cls === c)} onClick={() => { setForm({ ...form, cls: c }); resetFound() }}>{c.replace('Class ', '')}</button>)}</div></div>
            {SECTIONS.length > 1 && <div>{step(0, 'My section')}<div className="grid grid-cols-4 gap-2">{SECTIONS.map(c => <button key={c} className={chip(form.section === c)} onClick={() => setForm({ ...form, section: c })}>{c}</button>)}</div></div>}
            <div className="space-y-2">{step(3, 'My roll number')}
              <input className={field} placeholder="Roll number, e.g. 12" inputMode="numeric" pattern="[0-9]*" maxLength={3} value={form.adm} onChange={e => { setForm({ ...form, adm: e.target.value.replace(/\D/g, '').slice(0, 3) }); if (found.length || isNew) resetFound() }} onKeyDown={e => e.key === 'Enter' && find()} /></div>
            {isNew && <div className="animate-[pop_.35s_ease-out_both] space-y-2 rounded-3xl border border-brand/20 bg-brand/5 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">First time? Welcome!</p>
              <p className="text-sm text-muted">Roll number {form.adm} in {form.cls} ({form.branch}) is new. Type your full name once — you'll then be given a 4-digit access code to keep.</p>
              <input className={field} placeholder="Your full name" autoComplete="name" autoCapitalize="words" maxLength={60} value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && register()} />
              <p className="text-xs text-muted">Check your class and roll number carefully before you continue.</p>
            </div>}
            {found.length > 0 && <div className="animate-[pop_.35s_ease-out_both] space-y-3 rounded-3xl border border-brand/20 bg-brand/5 p-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brand">{found.length === 1 ? 'Is this you?' : 'Tap your name'}</p>
                <div className="space-y-2">{found.map(m => <button key={m.id} onClick={() => setPick(m.id)} className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border px-3 text-left transition ${pick === m.id ? 'border-brand bg-white shadow-[0_3px_0_#2a5fd0]' : 'border-line bg-white'}`}>
                  <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-brand to-cyan text-sm font-extrabold text-white">{m.display.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
                  <span className="flex-1 text-lg font-extrabold text-navy">{m.display}</span>
                  {pick === m.id && <span className="grid size-6 place-items-center rounded-full bg-brand text-white"><Icon d="M5 12l5 5 9-10" className="size-4" /></span>}</button>)}</div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-brand">My access code</p>
                <input className={field} placeholder="4-digit access code" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="off" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} onKeyDown={e => e.key === 'Enter' && login()} />
                <p className="text-xs text-muted">The code you were given when you first registered. Ask your class teacher if you've forgotten it.</p>
              </div>
            </div>}
            {err && <p role="alert" className="rounded-2xl border border-err/30 bg-err/10 p-3 text-sm text-err">{err}</p>}
            {found.length ? <Btn onClick={login} disabled={checking || !pick || !code.trim()} className="w-full">{checking ? 'Signing in…' : "Yes, that's me →"}</Btn>
              : isNew ? <Btn onClick={register} disabled={checking || !newName.trim()} className="w-full">{checking ? 'Saving…' : 'Start practising →'}</Btn>
              : <Btn onClick={find} disabled={checking} className="w-full">{checking ? 'Finding you…' : 'Continue →'}</Btn>}
            <p className="text-center text-xs text-muted">{found.length ? 'Someone else\u2019s name, or forgotten your code? Tell your class teacher.' : 'Use the roll number your class teacher gave you.'}</p>
            {footer}
          </div>)}

          {screen === 'home' && <div className="space-y-5">
            <div className="flex items-center justify-between"><Logo school={school} /><div className="flex items-center gap-2">
              <button onClick={openAlerts} aria-label={`Notifications${unseen.length ? `, ${unseen.length} new` : ''}`} className="relative grid size-11 place-items-center rounded-full border border-line bg-white text-navy shadow-[0_3px_0_#e5eaf3] transition active:translate-y-0.5 active:shadow-none">
                <span className={unseen.length ? 'animate-[wiggle_1s_ease-in-out_infinite]' : ''}><Icon d={BELL} /></span>
                {unseen.length > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-err px-1 text-[0.65rem] font-extrabold text-white ring-2 ring-white">{unseen.length}</span>}
              </button>
              <div className="grid size-11 place-items-center rounded-full bg-brand/10 text-sm font-extrabold text-brand">{initials}</div></div></div>
            {unseen.length > 0 && <button onClick={openAlerts} className="group relative flex w-full animate-[pop_.5s_ease-out_both] items-center gap-3 overflow-hidden rounded-3xl border border-warn/30 bg-gradient-to-r from-[#fff6e4] to-white p-3.5 text-left shadow-[0_4px_0_#f3dcae,0_16px_28px_-20px_rgba(243,174,69,.8)] transition hover:-translate-y-0.5 [perspective:600px]">
              <span className="grid size-12 shrink-0 animate-[bob_2.5s_ease-in-out_infinite] place-items-center rounded-2xl bg-gradient-to-br from-[#ffc76b] to-warn text-white shadow-[0_4px_0_#c9862a]"><Icon d={BELL} className="size-6" /></span>
              <span className="min-w-0 flex-1"><b className="block text-sm text-navy">New sentences from your teacher</b><span className="block truncate text-xs text-muted">{unseen[0].title} · {unseen.reduce((n, x) => n + x.sentences.length, 0)} sentence(s) to practise</span></span>
              <span className="text-lg font-bold text-[#a8680c] transition group-hover:translate-x-1">→</span></button>}
            <div><p className="text-[0.7rem] font-bold tracking-widest text-brand">{greet}</p><h1 className="text-[1.75rem] font-extrabold text-navy">Hello, {form.name.split(' ')[0] || 'Student'}</h1><p className="text-sm text-muted">{form.cls} · {form.branch}</p></div>

            {homeA ? <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-navy2 via-[#1f3f8f] to-brand p-5 text-white shadow-[0_6px_0_#16306f,0_24px_40px_-18px_rgba(57,120,246,.8)]">
              <div className="pointer-events-none absolute -right-8 -top-8 size-36 rounded-full bg-cyan/25 blur-2xl" />
              <span className="pointer-events-none absolute right-5 top-14 animate-[float_5s_ease-in-out_infinite] rounded-2xl rounded-br-sm bg-white/15 px-2.5 py-1 text-xs font-bold backdrop-blur">Hello!</span>
              <span className="pointer-events-none absolute right-16 top-24 animate-[float_6s_ease-in-out_1s_infinite] rounded-2xl rounded-bl-sm bg-cyan/30 px-2 py-0.5 text-[0.65rem] font-bold">Aa</span>
              <div className="relative flex items-center justify-between"><span className="rounded-full bg-white/15 px-3 py-1 text-[0.65rem] font-bold tracking-wider">{homeA.week.toUpperCase()}</span>{homeA.deadline && <span className="text-xs font-semibold text-white/80">Due {homeA.deadline}</span>}</div>
              <p className="relative mt-4 max-w-[70%] text-xl font-extrabold leading-snug">{homeA.title}</p>
              <p className="relative mt-1 text-xs text-white/70">{homeA.sentences.length} speaking sentences</p>
              <div className="relative mt-4 flex justify-between text-xs font-bold"><span>{done} of {homeA.sentences.length} submitted</span><span>{Math.round(pct)}%</span></div>
              <div className="relative mt-2 h-2 rounded-full bg-white/20"><div className="h-2 rounded-full bg-gradient-to-r from-cyan to-white transition-all duration-700" style={{ width: `${pct}%` }} /></div>
              <Btn v="w" className="relative mt-5 flex w-full items-center justify-between" onClick={() => openSentence(homeA.id, Math.max(0, homeA.sentences.findIndex(s => s.status === 'Not Started' || s.status === 'Re-record Requested')))}><span>Continue Practice</span><span>→</span></Btn>
            </div> : <p className={card}>{loadErr || 'No assignments right now. Check back soon.'}</p>}

            {/* Daily puzzles: a small, fresh set every day to keep students opening the app
                even on days with no new assignment. */}
            <button onClick={() => setScreen('games')} className="flex w-full animate-[pop_.45s_ease-out_both] items-center gap-3 rounded-3xl border border-line bg-gradient-to-br from-[#fff7e6] to-white p-3.5 text-left shadow-[0_4px_0_#f0e3c8] active:translate-y-1 active:shadow-none">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#f7b733] to-[#fc913a] text-2xl">🧩</span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-navy">Daily English puzzles</span><span className="text-xs text-muted">{gamesDone ? 'Done for today — new ones tomorrow' : '5 quick puzzles · changes every day'}</span></span>
              <span className={`rounded-xl px-3 py-1.5 text-xs font-bold ${gamesDone ? 'bg-ok/10 text-ok' : 'bg-brand text-white'}`}>{gamesDone ? 'Done' : 'Play'}</span>
            </button>

            <div className="flex items-center justify-between"><p className="font-bold text-navy">Sentence progress</p><button onClick={() => setScreen('history')} className="min-h-11 text-xs font-bold text-brand">View all</button></div>
            <div className="space-y-3 [perspective:900px]">{homeA?.sentences.map((s, i) => { const L = LOOK[s.status]; return (
              <button key={s.id} onClick={() => openSentence(homeA.id, i)} style={{ animationDelay: `${0.08 * i}s` }}
                className="group flex w-full animate-[pop_.45s_ease-out_both] items-center gap-3 rounded-3xl border border-line bg-white p-3.5 text-left shadow-[0_4px_0_#e5eaf3,0_16px_28px_-20px_rgba(16,26,53,.45)] transition duration-300 hover:[transform:rotateX(8deg)_translateY(-4px)] active:translate-y-1 active:shadow-none">
                <span className={`grid size-12 shrink-0 animate-[bob_3s_ease-in-out_infinite] place-items-center rounded-2xl bg-gradient-to-br text-white group-hover:animate-[wiggle_.5s_ease-in-out] ${L.tile}`} style={{ animationDelay: `${0.3 * i}s` }}><Icon d={L.icon} /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-ink">{s.text}</span><span className="text-xs text-muted">Sentence {i + 1} · {s.status === 'Not Started' ? 'Ready to record' : s.status}</span></span>
                <span className={`rounded-xl px-3 py-1.5 text-xs font-bold ${L.chip}`}>{L.label}</span>
              </button>) })}</div>
            <div className="flex items-center justify-between rounded-2xl bg-bg px-4 py-3 text-sm"><span className="font-semibold">Previous assignments</span><span className="text-xs font-bold text-brand">{all.filter(s => s.status === 'Accepted').length} accepted</span></div>
          </div>}

          {screen === 'practice' && a && a.sentences[cur] && (() => { const s = a.sentences[cur]; const showCam = rec === 'live' || rec === 'recording' || rec === 'preview'; return <div className="flex min-h-full flex-col gap-4">
            <div className="flex items-center justify-between"><button onClick={() => setScreen('home')} aria-label="Back" className="grid size-11 place-items-center rounded-full text-navy hover:bg-bg"><Icon d="M15 18l-6-6 6-6" /></button><span className="text-sm font-bold">{a.week}</span><span className="w-11 text-right text-xs font-semibold text-muted">{cur + 1}/{a.sentences.length}</span></div>
            <div className="flex gap-1.5">{a.sentences.map((x, i) => <span key={x.id} className={`h-1.5 flex-1 rounded-full ${i === cur ? 'bg-brand' : x.version > 0 ? 'bg-brand/40' : 'bg-line'}`} />)}</div>
            <div className={`${card} text-center`}>
              <span className="rounded-full bg-brand/10 px-3 py-1 text-[0.65rem] font-bold tracking-wider text-brand">SENTENCE {String(cur + 1).padStart(2, '0')}</span>
              <p className="mt-4 text-[1.6rem] font-extrabold leading-tight text-navy">“{s.text}”</p>
              <p className="mt-2 text-xs text-muted">Listen, then speak clearly.</p>
              <button onClick={() => speak(s.text)} className="mt-4 flex min-h-11 w-full items-center gap-3 rounded-2xl bg-bg px-3 text-left text-xs font-semibold text-muted hover:bg-brand/10">
                <span className="grid size-8 place-items-center rounded-full bg-brand text-white"><svg viewBox="0 0 24 24" className="size-4" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>
                <span className="flex h-5 flex-1 items-center gap-0.5">{[4, 7, 10, 6, 9, 5, 8, 4, 6, 9, 5, 7].map((h, i) => <span key={i} className="w-1 flex-1 rounded-full bg-brand/40" style={{ height: `${h * 2}px` }} />)}</span>Play
              </button>
            </div>
            {s.feedback && s.status === 'Re-record Requested' && <p className="rounded-2xl border border-warn/30 bg-warn/10 p-3 text-sm text-ink"><b>Teacher:</b> {s.feedback}</p>}

            {/* Big portrait "reel" frame: fills the width and uses a 9:16 shape, like the short
                videos students are used to, so recording feels familiar rather than like a form. */}
            <div className="relative mx-auto w-full max-w-[22rem]">
              <div className={`relative aspect-[9/16] max-h-[56vh] w-full overflow-hidden rounded-[1.75rem] bg-navy2 shadow-[0_10px_30px_-12px_rgba(16,26,53,.55)] ring-4 ${rec === 'recording' ? 'ring-err/70' : 'ring-brand/25'}`}>
                {showCam ? <video ref={videoRef} playsInline loop={rec === 'preview'} className={`size-full object-cover ${rec !== 'preview' ? '-scale-x-100' : ''}`} />
                  : <div className="grid size-full place-items-center p-6 text-center text-sm font-semibold text-white/70">{rec === 'uploading' ? <div className="w-full px-6"><div className="text-5xl font-extrabold text-white">{prog}%</div><div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-gradient-to-r from-cyan to-white transition-all duration-300" style={{ width: `${prog}%` }} /></div><p className="mt-3">Uploading securely…</p></div>
                    : rec === 'done' ? <div className="flex flex-col items-center gap-3 text-white"><span className="grid size-20 animate-[pop_.4s_ease-out_both] place-items-center rounded-full bg-gradient-to-br from-[#3fd19c] to-ok shadow-[0_4px_0_#178a62]"><Icon d="M5 12l5 5 9-10" className="size-10" /></span><b className="text-lg">Submitted</b></div>
                    : s.status === 'Accepted' ? <div className="flex flex-col items-center gap-3 text-white"><span className="grid size-20 place-items-center rounded-full bg-ok/20 text-ok"><Icon d="M5 12l5 5 9-10" className="size-10" /></span><b className="text-lg">Accepted by your teacher</b></div>
                    : <div className="flex flex-col items-center gap-3"><span className="grid size-16 place-items-center rounded-full bg-white/10 text-white"><Icon d="M15 10l5-3v10l-5-3M3 6h12v12H3z" className="size-8" /></span>Your camera appears here</div>}</div>}
                {/* Overlays sit on top of the video, the way a camera app shows them. */}
                {rec === 'recording' && <span className="absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-err px-3 py-1.5 text-xs font-bold text-white shadow-lg"><span className="size-2 animate-pulse rounded-full bg-white" />0:{String(secs).padStart(2, '0')}</span>}
                {rec === 'preview' && <span className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white shadow-lg">Preview</span>}
                {showCam && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" />}
                {showCam && <p className="pointer-events-none absolute inset-x-0 bottom-3 px-4 text-center text-sm font-bold leading-snug text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.6)]">“{s.text}”</p>}
              </div>
            </div>
            {camErr && <p className="rounded-2xl bg-err/10 p-3 text-sm text-err">{camErr}</p>}
            {upErr && <p role="alert" className="rounded-2xl bg-err/10 p-3 text-sm text-err">{upErr}</p>}
            {a.closed && <p className="rounded-2xl bg-bg p-3 text-center text-sm text-muted">This assignment is closed.</p>}

            <div className="mt-auto grid gap-3 text-center">
              {(rec === 'idle' || rec === 'live' || rec === 'recording') && s.status !== 'Accepted' && !a.closed && <div>
                <button onClick={rec === 'idle' ? openCam : rec === 'live' ? startRec : () => recRef.current?.stop()} aria-label={rec === 'recording' ? 'Stop recording' : 'Record'}
                  className="mx-auto grid size-20 place-items-center rounded-full bg-brand/15 ring-8 ring-brand/5 transition active:scale-90">
                  <span className={`grid size-14 place-items-center bg-gradient-to-b text-white shadow-[0_4px_0_rgba(0,0,0,.2)] ${rec === 'recording' ? 'rounded-2xl from-[#ee6b78] to-err' : 'rounded-full from-[#5a8ff9] to-brand'}`}>{rec === 'recording' ? <span className="size-5 rounded bg-white" /> : <Icon d={MIC} className="size-6" />}</span>
                </button>
                <p className="mt-2 text-sm font-bold">{rec === 'idle' ? (s.version ? 'Tap to record again' : 'Tap to open camera') : rec === 'live' ? 'Tap to record' : 'Tap to stop'}</p>
                <p className="text-[0.7rem] text-muted">Front camera · up to 30 seconds</p>
              </div>}
              {rec === 'preview' && <div className="grid grid-cols-2 gap-3"><Btn v="g" onClick={() => { if (take) URL.revokeObjectURL(take); setTake(undefined); setUpErr(''); if (streamRef.current) setRec('live'); else { setRec('idle'); openCam() } }}>Retake</Btn><Btn onClick={submit}>Submit</Btn></div>}
              {(rec === 'done' || (rec === 'idle' && s.status === 'Accepted')) && (cur < a.sentences.length - 1 ? <Btn onClick={() => { setRec('idle'); setUpErr(''); setCur(cur + 1) }}>Next sentence →</Btn> : <Btn onClick={() => setScreen('home')}>Back to Home</Btn>)}
            </div>
          </div> })()}

          {screen === 'history' && <div className="space-y-4">
            <div><h1 className="text-2xl font-extrabold text-navy">My Videos</h1><p className="text-sm text-muted">Watch your recordings and read teacher feedback.</p></div>
            {!all.some(s => s.version > 0) && <p className={`${card} text-center text-sm text-muted`}>No recordings yet. Open a sentence on Home to record your first video.</p>}
            {watch?.videoUrl && <div className={card}><video src={watch.videoUrl} controls autoPlay playsInline className="aspect-square w-full rounded-full object-cover ring-4 ring-brand/20" /><p className="mt-3 text-center text-sm font-semibold">“{watch.text}”</p></div>}
            {live.flatMap(x => x.sentences.filter(s => s.version > 0).map(s => <div key={`${x.id}:${s.id}`} className={card}>
              <div className="flex items-start gap-3">
                <button disabled={!s.videoUrl} onClick={() => setWatch(s)} className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#5a8ff9] to-brand text-white shadow-[0_3px_0_#2a5fd0] disabled:from-line disabled:to-line disabled:text-muted disabled:shadow-none" aria-label="Play my video"><svg viewBox="0 0 24 24" className="size-5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></button>
                <div className="min-w-0 flex-1"><p className="text-sm font-bold">{s.text}</p><p className="text-xs text-muted">{x.title} · v{s.version} · {s.at}</p>{!s.videoUrl && <p className="text-[0.7rem] text-muted">Video not available</p>}</div>
                <Badge s={s.status} />
              </div>
              {s.feedback && <p className={`mt-3 rounded-xl p-2.5 text-xs ${s.status === 'Accepted' ? 'bg-ok/10' : 'bg-warn/10'}`}><b>Teacher:</b> {s.feedback}</p>}
              {s.status === 'Re-record Requested' && <Btn v="g" className="mt-3 w-full" onClick={() => openSentence(x.id, x.sentences.indexOf(s))}>Record again</Btn>}
            </div>))}
          </div>}

          {screen === 'games' && me && <DailyGames className={me.className} onExit={() => { setGamesDone(playedToday()); setScreen('home') }} />}

          {screen === 'progress' && <div className="space-y-4">
            <div><p className="text-[0.7rem] font-bold tracking-widest text-brand">MY PROGRESS</p><h1 className="text-2xl font-extrabold text-navy">Keep it up, {form.name.split(' ')[0] || 'friend'}</h1></div>
            <div className={`${card} flex items-center justify-around`}><Ring pct={all.length ? (submitted / all.length) * 100 : 0} label="submitted" /><Ring pct={all.length ? (accepted / all.length) * 100 : 0} label="accepted" color="#20A878" /></div>
            <div className="grid grid-cols-3 gap-2">{([['Assigned', all.length, 'text-navy'], ['Accepted', accepted, 'text-ok'], ['To redo', all.filter(s => s.status === 'Re-record Requested').length, 'text-[#a8680c]']] as const).map(([k, v, c]) =>
              <div key={k} className={`${card} p-3 text-center`}><div className={`text-2xl font-extrabold ${c}`}>{v}</div><div className="text-[0.65rem] font-semibold text-muted">{k}</div></div>)}</div>
            <div className={card}>
              <p className="mb-3 text-sm font-bold">Assignment progress</p>
              {live.length === 0 ? <p className="py-4 text-center text-xs text-muted">No assignments yet.</p> :
              <div className="flex h-36 items-end gap-3">{[...live].reverse().slice(-6).map(x => { const n = x.sentences.length || 1; const sub = x.sentences.filter(s => s.version > 0).length; const acc = x.sentences.filter(s => s.status === 'Accepted').length; return <div key={x.id} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1">
                <div className="relative w-full flex-1"><div className="absolute bottom-0 w-full rounded-t-xl bg-brand/20 transition-all duration-700" style={{ height: `${(sub / n) * 100}%` }} /><div className="absolute bottom-0 w-full rounded-t-xl bg-gradient-to-t from-brand to-[#6f9dfa] transition-all duration-700" style={{ height: `${(acc / n) * 100}%` }} /></div>
                <span className="w-full truncate text-center text-[0.65rem] text-muted">{x.week}</span></div> })}</div>}
              <p className="mt-2 text-[0.65rem] text-muted"><span className="text-brand/40">■</span> Submitted <span className="text-brand">■</span> Accepted by teacher</p>
            </div>
            <div className={card}><p className="mb-1 text-sm font-bold">Teacher feedback</p>{all.filter(s => s.feedback).length === 0 && <p className="py-2 text-xs text-muted">No feedback yet.</p>}{all.filter(s => s.feedback).map(s => <p key={s.id} className="border-t border-line py-2 text-xs"><b>{s.text}</b><br /><span className="text-muted">{s.feedback}</span></p>)}</div>
            <p className="text-[0.7rem] text-muted">Shows practice completed, not an English fluency score.</p>
          </div>}

          {screen === 'alerts' && <div className="space-y-4">
            <div className="flex items-center justify-between"><button onClick={() => setScreen('home')} aria-label="Back" className="grid size-11 place-items-center rounded-full text-navy hover:bg-bg"><Icon d="M15 18l-6-6 6-6" /></button><span className="text-sm font-bold">Notifications</span><span className="w-11" /></div>
            <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-navy2 via-[#1f3f8f] to-brand p-5 text-white shadow-[0_6px_0_#16306f,0_24px_40px_-18px_rgba(57,120,246,.8)]">
              <div className="pointer-events-none absolute -right-6 -top-6 size-32 rounded-full bg-cyan/25 blur-2xl" />
              <div className="relative flex items-center gap-4">
                <span className="grid size-16 shrink-0 animate-[float_4s_ease-in-out_infinite] place-items-center rounded-3xl bg-gradient-to-br from-[#ffd56b] to-warn text-white shadow-[0_6px_0_#c9862a,0_14px_24px_-8px_rgba(0,0,0,.4)]"><Icon d={BELL} className="size-8" /></span>
                <div><p className="text-lg font-extrabold">{unseen.length ? `${unseen.length} new from your teacher` : "You're all caught up"}</p><p className="text-xs text-white/70">New sentences appear here as soon as they are published.</p></div>
              </div>
            </div>
            {alerts.length === 0 ? <p className={`${card} text-center text-sm text-muted`}>No sentences yet. Your teacher will add them soon.</p> :
              <div className="space-y-4 [perspective:900px]">{alerts.map((x, k) => { const isNew = unseen.some(u => u.id === x.id); return (
                <div key={x.id} style={{ animationDelay: `${0.08 * k}s` }} className={`animate-[pop_.45s_ease-out_both] rounded-3xl border bg-white p-4 shadow-[0_4px_0_#e5eaf3,0_16px_28px_-20px_rgba(16,26,53,.45)] transition duration-300 hover:[transform:rotateX(5deg)_translateY(-3px)] ${isNew ? 'border-brand/30' : 'border-line'}`}>
                  <div className="flex items-center gap-2">
                    <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-[#7aa6ff] to-brand text-white shadow-[0_3px_0_#2a5fd0]"><Icon d={MIC} className="size-4" /></span>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-navy">{x.title}</p><p className="text-[0.7rem] text-muted">{x.week}{x.posted && ` · ${x.posted}`}{x.deadline && ` · Due ${x.deadline}`}</p></div>
                    {isNew && <span className="rounded-full bg-err px-2 py-0.5 text-[0.6rem] font-extrabold tracking-wider text-white">NEW</span>}
                  </div>
                  <ol className="mt-3 space-y-2">{x.sentences.map((s, i) => <li key={s.id}>
                    <button onClick={() => openSentence(x.id, i)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl bg-bg px-3 text-left transition hover:bg-brand/10 active:scale-[.98]">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-xs font-extrabold text-brand shadow-[0_2px_0_#e5eaf3]">{i + 1}</span>
                      <span className="flex-1 text-sm font-semibold text-ink">“{s.text}”</span>
                      {s.status === 'Not Started' ? <span className="text-xs font-bold text-brand">Practise →</span> : <Badge s={s.status} />}
                    </button></li>)}</ol>
                </div>) })}</div>}
          </div>}

          {screen === 'profile' && <div className="space-y-3">
            <div className="flex flex-col items-center gap-2 py-2"><div className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-brand to-cyan text-2xl font-extrabold text-white shadow-[0_5px_0_#2a5fd0]">{initials}</div><p className="text-lg font-extrabold text-navy">{form.name}</p></div>
            {[['Roll no.', me?.admTail ?? ''], ['Branch', form.branch], ['Class', form.cls]].map(([k, v]) =>
              <div key={k} className="flex justify-between rounded-2xl bg-bg px-4 py-3 text-sm"><span className="text-muted">{k}</span><span className="font-semibold">{v}</span></div>)}
            <p className="text-xs text-muted">Only the school office can change official details. Your videos are private: only you and your school can watch them.</p>
            <a href="/privacy" className="flex min-h-12 items-center justify-between rounded-2xl bg-bg px-4 text-sm font-semibold text-navy">Privacy policy<span aria-hidden>→</span></a>
            <Btn v="d" className="w-full" onClick={() => { if (confirm('Log out?')) { studentLogout().finally(() => { setMe(null); setAssignments([]); setSelId(undefined); setForm(f => ({ ...f, name: '', branch: '', cls: '', adm: '' })); setScreen('login') }) } }}>Logout</Btn>
            {footer}
          </div>}
        </div>

        {!['splash', 'login'].includes(screen) && <nav className="grid grid-cols-4 border-t border-line bg-white px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1">
          {navItems.map(([k, l, d]) => <button key={k} onClick={() => setScreen(k)} className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[0.65rem] font-bold transition ${screen === k ? 'text-brand' : 'text-muted'}`}>
            <span className={`grid h-7 w-12 place-items-center rounded-full transition ${screen === k ? 'bg-brand/10' : ''}`}><Icon d={d} /></span>{l}</button>)}
        </nav>}
      </div>
    </main>
  )
}

