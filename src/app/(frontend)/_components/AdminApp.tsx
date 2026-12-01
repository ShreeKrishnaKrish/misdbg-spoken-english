'use client'
// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================

import { useEffect, useState } from 'react'
import {
  classReport, deleteAssignment, importStudents, suggestSentences, listAssignments, reviewList, reviewSubmission, saveAssignment, setAssembly, setAssignmentStatus,
  staffLogin, staffLogout, staffOverview, staffSession,
  type AdminAssignment, type StaffSessionInfo, type ImportResult, type Overview, type ReportRow, type ReviewItem,
} from '../actions'
import { CLASSES, Badge, Btn, Logo } from './ui'
import { THEMES } from '@/lib/sentence-bank'
import { MicButton } from './MicInput'

// Spoken English staff dashboard (desktop/tablet). Every action re-checks the session on the server.
// It always shows the signed-in person's own school; branches come from that school's settings.

type Tab = 'Overview' | 'Submissions' | 'Assignments' | 'Video Review' | 'Students'
const TABS: Tab[] = ['Overview', 'Submissions', 'Assignments', 'Video Review', 'Students']
const csvTemplate = (b: string[]) => `Name,Roll Number,Branch,Class\nAarav Kumar,1,${b[0] ?? 'Main'},Class 6\nPriya Singh,12,${b[1] ?? b[0] ?? 'Main'},Class 3\n`

function Dashboard({ onSchool }: { onSchool: (s: StaffSessionInfo['school'] | null) => void }) {
  const [staff, setStaff] = useState<string | null>(null)
  const [info, setInfo] = useState<StaffSessionInfo | null>(null)
  const branches = info?.school.branches ?? []
  const [checked, setChecked] = useState(false)
  const [cred, setCred] = useState({ email: '', password: '' })
  const [authErr, setAuthErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<Tab>('Overview')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [stats, setStats] = useState<Overview | null>(null)
  const [recent, setRecent] = useState<ReviewItem[]>([])
  const [items, setItems] = useState<AdminAssignment[]>([])
  const [filter, setFilter] = useState({ branch: '', cls: 'Class 1', assignmentId: '' })
  const [report, setReport] = useState<{ assignments: { id: string; title: string }[]; assignmentId?: string; rows: ReportRow[] } | null>(null)
  const [sortBy, setSortBy] = useState<'rank' | 'name'>('rank')
  const [queueFilter, setQueueFilter] = useState<'submitted' | 'all'>('submitted')
  const [queue, setQueue] = useState<ReviewItem[]>([])
  const [sel, setSel] = useState<string>()
  const [fb, setFb] = useState('')
  const [draft, setDraft] = useState({ title: '', week: '', deadline: '', branches: [] as string[], classes: [] as string[], sentences: [''] })
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiTheme, setAiTheme] = useState('')
  const [aiCount, setAiCount] = useState(5)
  const [imported, setImported] = useState<ImportResult | null>(null)

  const inp = 'min-h-11 w-full rounded-2xl border-2 border-line bg-white px-3 focus:border-brand focus:outline-none'
  const panel = 'rounded-3xl border-2 border-line bg-white p-5 shadow-[0_6px_0_rgba(16,26,53,.06),0_20px_40px_-25px_rgba(16,26,53,.35)]'
  const pill = (on: boolean) => `min-h-10 rounded-xl border px-3 text-sm font-semibold transition ${on ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-bg'}`
  const medal = (n: number) => n === 1 ? 'bg-gradient-to-b from-[#ffd56b] to-warn text-navy shadow-[0_3px_0_#c9862a]' : n === 2 ? 'bg-gradient-to-b from-[#e6ebf3] to-[#b8c2d3] text-navy shadow-[0_3px_0_#8e99ab]' : n === 3 ? 'bg-gradient-to-b from-[#f0b98a] to-[#c9844f] text-white shadow-[0_3px_0_#8f5a31]' : 'bg-bg text-muted'

  // Every staff action re-checks the session on the server; an expired one returns to sign in.
  const guard = <T,>(r: { ok: true } & T | { ok: false; error: string }): (({ ok: true } & T) | null) => {
    if (r.ok) return r
    if (r.error.includes('expired')) setStaff(null)
    setMsg({ ok: false, text: r.error })
    return null
  }
  const loadOverview = () => { staffOverview().then(r => { const g = guard(r); if (g) setStats(g.data) }); reviewList('all').then(r => { const g = guard(r); if (g) setRecent(g.items.slice(0, 6)) }) }
  const loadAssignments = () => listAssignments().then(r => { const g = guard(r); if (g) setItems(g.items) })
  const loadReport = () => { setLoading(true); classReport(filter.branch, filter.cls, filter.assignmentId || undefined).then(r => { const g = guard(r); if (g) setReport(g) }).finally(() => setLoading(false)) }
  const loadQueue = () => { setLoading(true); reviewList(queueFilter).then(r => { const g = guard(r); if (g) setQueue(g.items) }).finally(() => setLoading(false)) }

  // The school (name, branches, plan lock) always comes from the server for the signed-in person.
  const applySession = (s: StaffSessionInfo | null) => {
    setInfo(s); setStaff(s?.email ?? null); onSchool(s?.school ?? null)
    if (s) { const first = s.school.branches[0] ?? ''; setFilter(f => ({ ...f, branch: s.school.branches.includes(f.branch) ? f.branch : first })); setDraft(d => ({ ...d, branches: d.branches.length ? d.branches.filter(b => s.school.branches.includes(b)) : first ? [first] : [] })) }
  }
  useEffect(() => { staffSession().then(applySession).catch(() => {}).finally(() => setChecked(true)) }, [])
  useEffect(() => {
    if (!staff) return
    if (tab === 'Overview' || tab === 'Students') loadOverview()
    if (tab === 'Assignments') loadAssignments()
    if (tab === 'Video Review') loadQueue()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff, tab, queueFilter])
  useEffect(() => { if (staff && filter.branch && tab === 'Submissions') loadReport() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [staff, tab, filter.branch, filter.cls, filter.assignmentId])

  const signIn = async () => {
    setBusy(true); setAuthErr('')
    const r = await staffLogin(cred.email, cred.password).catch(() => ({ ok: false as const, error: 'Could not reach the server.' }))
    setBusy(false)
    if (r.ok) { setCred({ email: '', password: '' }); applySession(await staffSession().catch(() => null)) } else setAuthErr(r.error)
  }

  if (!checked) return <p className="p-16 text-center text-muted">Loading…</p>
  if (!staff) return <div className="mx-auto mt-16 max-w-sm space-y-3 rounded-3xl border border-line bg-white p-8 shadow-[0_30px_60px_-30px_rgba(16,26,53,.4)]">
    <Logo /><h1 className="pt-2 text-xl font-black">School admin sign in</h1>
    <p className="text-xs text-muted">One school admin account is shared by authorised staff.</p>
    <input className={inp} type="email" autoComplete="username" placeholder="Admin email" value={cred.email} onChange={e => setCred({ ...cred, email: e.target.value })} />
    <input className={inp} type="password" autoComplete="current-password" placeholder="Password" value={cred.password} onChange={e => setCred({ ...cred, password: e.target.value })} onKeyDown={e => e.key === 'Enter' && signIn()} />
    {authErr && <p role="alert" className="rounded-xl bg-err/10 p-3 text-sm text-err">{authErr}</p>}
    <Btn onClick={signIn} disabled={busy} className="w-full">{busy ? 'Signing in…' : 'Sign in'}</Btn></div>

  const rows = report?.rows ?? []
  const shown = sortBy === 'rank' ? rows : [...rows].sort((x, y) => x.name.localeCompare(y.name))
  const missingIds = rows.filter(r => r.missing.length && !r.assembly).map(r => r.id)
  const asm = async (ids: string[], on: boolean) => {
    if (!report?.assignmentId || !ids.length) return
    const g = guard(await setAssembly(ids, report.assignmentId, on))
    if (g) { setMsg({ ok: true, text: on ? `Added ${ids.length} student(s) to the assembly list.` : 'Removed from the assembly list.' }); loadReport() }
  }
  const current = queue.find(q => q.id === sel) ?? queue[0]
  const review = async (decision: 'accepted' | 'rerecord') => {
    if (!current) return
    const g = guard(await reviewSubmission(current.id, decision, fb))
    if (g) { setFb(''); setSel(undefined); setMsg({ ok: true, text: decision === 'accepted' ? `Accepted ${current.studentName}'s video.` : `Re-record requested from ${current.studentName}.` }); loadQueue() }
  }
  const publish = async (publishNow: boolean) => {
    const sents = draft.sentences.filter(s => s.trim())
    if (publishNow && !confirm(`Publish "${draft.title}" to ${draft.branches.join(' + ')} · ${draft.classes.join(', ') || 'no classes'} with ${sents.length} sentence(s)?`)) return
    const g = guard(await saveAssignment({ ...draft, sentences: sents, publish: publishNow }))
    if (g) { setMsg({ ok: true, text: publishNow ? `Published "${draft.title}". Students can see it now.` : `Saved "${draft.title}" as a draft.` }); setDraft({ ...draft, title: '', week: '', sentences: [''] }); loadAssignments() }
  }
  const status = async (id: string, st: 'draft' | 'published' | 'closed') => { const g = guard(await setAssignmentStatus(id, st)); if (g) loadAssignments() }
  const remove = async (a: AdminAssignment) => {
    if (!confirm(`Delete "${a.title}"? This cannot be undone.`)) return
    const g = guard(await deleteAssignment(a.id))
    if (g) { setMsg({ ok: true, text: `Deleted "${a.title}".` }); loadAssignments() }
  }
  const importCsv = async (file?: File) => {
    if (!file) return
    setImporting(true); setImported(null); setMsg(null)
    // A full school's list is sent to the server in small pieces, one request at a time, so no
    // single request runs too long. Each piece that succeeds is saved for good straight away, so
    // if something interrupts the process partway, nothing already done is lost — choosing the
    // same file again simply carries on from there (already-added students are recognised and skipped).
    const text = await file.text()
    const total: ImportResult = { created: 0, updated: 0, unchanged: 0, errors: [], codes: [] }
    let offset = 0
    try {
      for (;;) {
        const g = guard(await importStudents(text, offset))
        if (!g) return
        total.created += g.result.created; total.updated += g.result.updated; total.unchanged += g.result.unchanged
        total.errors.push(...g.result.errors); total.codes.push(...g.result.codes)
        setImported({ ...total })
        const soFar = Math.min(g.nextOffset, g.totalRows)
        setMsg({ ok: true, text: g.done ? `Import finished: ${total.created} added, ${total.updated} updated, ${total.unchanged} already up to date.` : `Importing… ${soFar} of ${g.totalRows} checked so far (${total.created} added).` })
        if (g.done) { loadOverview(); break }
        offset = g.nextOffset
      }
    } catch {
      setMsg({ ok: false, text: `Paused after a connection problem — ${total.created} added, ${total.updated} updated so far. Choose the same file again to continue from where it left off (already-added students won't be repeated).` })
      loadOverview()
    } finally { setImporting(false) }
  }
  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([csvTemplate(branches)], { type: 'text/csv' }))
    const link = document.createElement('a'); link.href = url; link.download = 'students-template.csv'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  // Suggests sentences at the right CBSE level for the classes this assignment targets.
  // Teachers always see and can edit them before anything is published.
  const askAi = async () => {
    const cls = draft.classes[0]
    if (!cls) return setMsg({ ok: false, text: 'Choose a class first — sentences are written to match that class level.' })
    setAiBusy(true); setMsg(null)
    try {
      const kept = draft.sentences.filter(x => x.trim())
      const g = guard(await suggestSentences({ className: cls, count: aiCount, theme: aiTheme, exclude: kept }))
      if (g) {
        setDraft({ ...draft, sentences: [...kept, ...g.sentences] })
        setMsg({ ok: true, text: `Added ${g.sentences.length} ${cls} sentences. Edit or delete any before publishing.` })
      }
    } catch { setMsg({ ok: false, text: 'Could not get suggestions. Please try again.' }) }
    finally { setAiBusy(false) }
  }
  const downloadCodes = (codes: ImportResult['codes']) => {
    const csv = ['Name,Roll Number,Branch,Class,Access Code', ...codes.map(c => `"${c.name.replace(/"/g, '""')}",${c.admissionNumber},${c.branch},"${c.className}",${c.accessCode}`)].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a'); link.href = url; link.download = 'student-access-codes.csv'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const toggle = (list: string[], v: string) => list.includes(v) ? list.filter(x => x !== v) : [...list, v]

  const kpi: [string, number | undefined][] = [['Active students', stats?.students], ['Published', stats?.published], ['Videos submitted', stats?.videos], ['Awaiting review', stats?.awaiting], ['Accepted', stats?.accepted], ['Re-record', stats?.rerecord]]

  return <div className="grid min-h-[calc(100vh-4.5rem)] md:grid-cols-[15rem_1fr]">
    <aside className="bg-gradient-to-b from-navy to-navy2 p-4 text-white/80"><Logo dark school={info?.school} />
      <nav className="mt-8 space-y-1">{TABS.map(t => <button key={t} onClick={() => { setTab(t); setMsg(null) }} className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-left text-sm font-semibold ${tab === t ? 'bg-brand text-white shadow-[0_4px_0_#2a5fd0]' : 'hover:bg-white/10'}`}>{t}{t === 'Video Review' && !!stats?.awaiting && <span className="rounded-full bg-cyan px-2 text-xs text-navy">{stats.awaiting}</span>}</button>)}</nav>
      <p className="mt-8 truncate px-3 text-xs text-white/50">{staff}</p>
      <button onClick={() => { staffLogout().finally(() => applySession(null)) }} className="min-h-11 px-3 text-sm text-white/60">Sign out</button></aside>
    <section className="min-w-0 space-y-6 p-6">
      <h1 className="text-2xl font-black">{tab}</h1>
      {info?.locked && <div role="status" className="rounded-2xl border-2 border-warn/50 bg-warn/10 p-4 text-sm"><p className="font-black text-navy">🔒 Read-only: Spoken English is locked for {info.school.name}</p><p className="mt-1 text-ink">{info.locked}</p><p className="mt-1 text-muted">You can still see every assignment, report and video. Publishing, reviewing and importing come back as soon as the plan includes Spoken English.</p></div>}
      {msg && <p role="status" className={`rounded-xl p-3 text-sm font-semibold ${msg.ok ? 'bg-ok/15 text-ok' : 'bg-err/10 text-err'}`}>{msg.text}</p>}

      {tab === 'Overview' && <>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">{kpi.map(([k, v]) => <div key={k} className={`${panel} transition hover:-translate-y-1`}><p className="text-xs text-muted">{k}</p><p className="text-3xl font-black">{v ?? '…'}</p></div>)}</div>
        <div className={panel}><p className="mb-3 font-bold">Latest submissions</p>
          {recent.length === 0 ? <p className="py-6 text-center text-sm text-muted">No videos submitted yet.</p> :
            <div className="divide-y divide-line">{recent.map(r => <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span><b>{r.studentName}</b> <span className="text-muted">· {r.branch} · {r.className}</span><br /><span className="text-muted">“{r.sentence}” · v{r.version} · {r.at}</span></span><Badge s={r.status} /></div>)}</div>}
          <p className="mt-3 text-xs text-muted">Submission counts show practice completed, not English proficiency.</p></div>
      </>}

      {tab === 'Submissions' && <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className={`${panel} min-w-0 overflow-x-auto p-0`}>
          <div className="space-y-3 border-b border-line p-5">
            <div className="flex flex-wrap gap-2">
              <select aria-label="Branch" className={`${inp} w-auto`} value={filter.branch} onChange={e => setFilter({ ...filter, branch: e.target.value, assignmentId: '' })}>{branches.map(b => <option key={b}>{b}</option>)}</select>
              <select aria-label="Class" className={`${inp} w-auto`} value={filter.cls} onChange={e => setFilter({ ...filter, cls: e.target.value, assignmentId: '' })}>{CLASSES.map(c => <option key={c}>{c}</option>)}</select>
              {!!report?.assignments.length && <select aria-label="Assignment" className={`${inp} w-auto`} value={report.assignmentId} onChange={e => setFilter({ ...filter, assignmentId: e.target.value })}>{report.assignments.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}</select>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">{rows.length} students · {rows.filter(r => r.n && !r.missing.length).length} submitted every sentence{!report?.assignments.length && ' · no published assignment for this class yet'}</p>
              <div className="flex flex-wrap gap-2"><Btn v="g" onClick={() => setSortBy(sortBy === 'rank' ? 'name' : 'rank')}>Sort: {sortBy === 'rank' ? 'Rank' : 'Name'}</Btn>{missingIds.length > 0 && <Btn v="g" onClick={() => asm(missingIds, true)}>Add all missing to assembly</Btn>}</div>
            </div>
          </div>
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="bg-bg text-xs uppercase text-muted"><tr><th className="p-4">Rank</th><th>Student</th><th>Videos</th><th>Score</th><th>Status</th><th>Missing sentences</th><th className="pr-4">Assembly</th></tr></thead>
            <tbody>{loading && !report ? <tr><td colSpan={7} className="p-8 text-center text-muted">Loading students…</td></tr> : shown.length === 0 ? <tr><td colSpan={7} className="p-8 text-center text-muted">No students in this class.</td></tr> : shown.map(r => <tr key={r.id} className="border-t border-line align-top">
              <td className="p-4"><span className={`grid size-9 place-items-center rounded-full text-sm font-extrabold ${medal(r.rank)}`}>{r.rank}</span></td>
              <td className="py-4"><b>{r.name}</b><div className="text-xs text-muted">Roll {r.admTail}</div></td>
              <td className="py-4"><div className="h-2 w-20 rounded bg-line"><div className="h-2 rounded bg-ok" style={{ width: `${r.n ? (r.got / r.n) * 100 : 0}%` }} /></div><span className="text-xs text-muted">{r.got}/{r.n}</span></td>
              <td className="py-4"><b>{r.score}</b><div className="text-xs text-muted">{r.acc} accepted</div></td>
              <td className="py-4">{r.n > 0 && <Badge s={r.missing.length ? 'Missing' : 'All done'} />}</td>
              <td className="max-w-56 py-4 text-xs text-muted">{r.missing.join(' · ') || '—'}</td>
              <td className="py-4 pr-4">{(r.missing.length > 0 || r.assembly) && <Btn v={r.assembly ? 'p' : 'g'} onClick={() => asm([r.id], !r.assembly)}>{r.assembly ? 'Added' : 'Add'}</Btn>}</td>
            </tr>)}</tbody>
          </table>
          <p className="p-4 text-xs text-muted">Score: 10 points for each sentence with a submitted video, plus 5 when the teacher accepts it. Equal scores share a rank.</p>
        </div>
        <div className={`${panel} space-y-3`}>
          <p className="font-bold">Assembly speaking list</p>
          <p className="text-xs text-muted">Students who did not submit will say their missing sentences aloud at the next morning assembly.</p>
          {rows.filter(r => r.assembly).length === 0 ? <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">No students added yet.</p> :
            rows.filter(r => r.assembly).map(r => <div key={r.id} className="rounded-2xl bg-bg p-3 text-sm">
              <div className="flex items-center justify-between"><b>{r.name}</b><span className="text-xs text-muted">{filter.cls}</span></div>
              {r.missing.length ? <ul className="mt-2 list-disc pl-5 text-xs">{r.missing.map(m => <li key={m}>“{m}”</li>)}</ul> : <p className="mt-1 text-xs text-ok">Has now submitted everything.</p>}</div>)}
          {rows.some(r => r.assembly) && <Btn v="g" className="w-full" onClick={() => window.print()}>Print list</Btn>}
        </div>
      </div>}

      {tab === 'Assignments' && <div className="grid gap-6 lg:grid-cols-2">
        <div className={`${panel} space-y-3`}><p className="font-bold">Create assignment</p>
          <input className={inp} placeholder="Assignment title" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-2"><input className={inp} placeholder="Week label, e.g. Week 1" value={draft.week} onChange={e => setDraft({ ...draft, week: e.target.value })} />
            <input className={inp} type="date" aria-label="Deadline" value={draft.deadline} onChange={e => setDraft({ ...draft, deadline: e.target.value })} /></div>
          <p className="text-xs font-bold uppercase text-muted">Branches</p>
          <div className="flex flex-wrap gap-2">{branches.map(b => <button key={b} className={pill(draft.branches.includes(b))} onClick={() => setDraft({ ...draft, branches: toggle(draft.branches, b) })}>{b}</button>)}</div>
          <p className="text-xs font-bold uppercase text-muted">Classes</p>
          <div className="flex flex-wrap gap-2">{CLASSES.map(c => <button key={c} className={pill(draft.classes.includes(c))} onClick={() => setDraft({ ...draft, classes: toggle(draft.classes, c) })}>{c}</button>)}
            <button className="min-h-10 px-2 text-sm font-semibold text-brand" onClick={() => setDraft({ ...draft, classes: draft.classes.length === CLASSES.length ? [] : [...CLASSES] })}>{draft.classes.length === CLASSES.length ? 'Clear' : 'All classes'}</button></div>
          <p className="text-xs font-bold uppercase text-muted">Sentences</p>
          {draft.sentences.map((s, i) => <div key={i} className="flex gap-2"><input className={inp} placeholder={`Sentence ${i + 1}`} value={s} onChange={e => setDraft({ ...draft, sentences: draft.sentences.map((x, j) => j === i ? e.target.value : x) })} />
            {/* Dictate straight into this row — useful when a teacher wants to say the sentence
                aloud the way the students should hear it. */}
            <MicButton label={`Dictate sentence ${i + 1}`} onText={t => setDraft({ ...draft, sentences: draft.sentences.map((x, j) => j === i ? (x.trim() ? `${x.trim()} ${t}` : t) : x) })} />
            <Btn v="g" disabled={draft.sentences.length === 1} onClick={() => setDraft({ ...draft, sentences: draft.sentences.filter((_, j) => j !== i) })}>✕</Btn></div>)}
          <div className="flex flex-wrap items-center gap-2">
            <Btn v="g" onClick={() => setDraft({ ...draft, sentences: [...draft.sentences, ''] })}>+ Add sentence</Btn>
            {/* Speak a new sentence and it is added to the end of the list. */}
            <MicButton label="Speak a new sentence" onText={t => setDraft({ ...draft, sentences: [...draft.sentences.filter(x => x.trim()), t] })} />
            <span className="text-xs text-muted">or tap the mic to speak</span>
          </div>
          <div className="space-y-2 rounded-2xl border border-brand/20 bg-brand/5 p-3">
            <p className="text-xs font-bold uppercase tracking-wider text-brand">Write sentences for me</p>
            <p className="text-xs text-muted">Picks sentences graded for <b>{draft.classes[0] ?? 'the chosen class'}</b> — short and simple for the small classes, longer and more complex for the senior ones. Edit or delete any before publishing.</p>
            <div className="flex flex-wrap gap-2">
              <select className={`${inp} flex-1`} aria-label="Theme" value={aiTheme} onChange={e => setAiTheme(e.target.value)}>
                <option value="">Any theme</option>
                {THEMES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <select className={inp} aria-label="How many" value={aiCount} onChange={e => setAiCount(Number(e.target.value))}>{[3, 5, 8, 10].map(n => <option key={n} value={n}>{n} sentences</option>)}</select>
              <Btn disabled={aiBusy} onClick={askAi}>{aiBusy ? 'Picking…' : '✨ Suggest'}</Btn>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2"><Btn v="g" onClick={() => publish(false)}>Save draft</Btn><Btn onClick={() => publish(true)}>Review & publish</Btn></div></div>
        <div className="space-y-2">{items.length === 0 && <p className={`${panel} text-center text-sm text-muted`}>No assignments yet. Create the first one.</p>}
          {items.map(a => <div key={a.id} className={`${panel} space-y-2`}>
            <div className="flex items-start justify-between gap-2"><div><p className="font-bold">{a.title}</p><p className="text-xs text-muted">{[a.week, a.deadline && `Due ${a.deadline}`].filter(Boolean).join(' · ')}</p></div><Badge s={a.status[0].toUpperCase() + a.status.slice(1)} /></div>
            <p className="text-xs text-muted">{a.branches.join(' + ')} · {a.classes.length === CLASSES.length ? 'All classes' : a.classes.join(', ')} · {a.sentences.length} sentence(s)</p>
            <div className="flex flex-wrap gap-2">{a.status !== 'published' && <Btn v="g" onClick={() => confirm(`Publish "${a.title}" to ${a.branches.join(' + ')}?`) && status(a.id, 'published')}>Publish</Btn>}{a.status === 'published' && <Btn v="g" onClick={() => confirm(`Close "${a.title}"? Students will no longer be able to submit.`) && status(a.id, 'closed')}>Close</Btn>}<Btn v="g" onClick={() => remove(a)}>Delete</Btn></div>
          </div>)}</div>
      </div>}

      {tab === 'Students' && <div className="grid gap-6 lg:grid-cols-2">
        <div className={`${panel} space-y-3`}>
          <p className="font-bold">Students</p>
          <p className="text-sm text-muted">Each student needs their roll number <b>and</b> a 4-digit access code to log in — a roll number alone is not enough, so a classmate can't open someone else's account. Students who register themselves (first login: school, class, roll number, name) are given a code on screen automatically. Fix a wrong name, roll number or code in <b>/admin → Students</b>.</p>
          <p className="pt-2 font-bold">Optional: add a whole class from Excel / CSV</p>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>Keep four columns: <b>Name</b>, <b>Roll Number</b>, <b>Branch</b> ({branches.join(' or ') || 'your branch'}) and <b>Class</b> (Nursery, LKG, UKG, Class 1 … Class 10, or just 1–10).</li>
            <li>Save it as <b>CSV</b> and choose the file below. Every student added this way gets their own access code too — shown below the import result, with a button to download and print them.</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            <label className={`inline-flex min-h-12 cursor-pointer items-center rounded-2xl bg-gradient-to-b from-[#5a8ff9] to-brand px-5 font-bold text-white shadow-[0_4px_0_#2a5fd0] ${importing ? 'pointer-events-none opacity-40' : ''}`}>
              {importing ? 'Importing… please wait' : 'Choose CSV file'}
              <input type="file" accept=".csv,text/csv" className="sr-only" disabled={importing} onChange={e => { importCsv(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            <Btn v="g" onClick={downloadTemplate}>Download template</Btn>
          </div>
          <p className="text-xs text-muted">To switch off a student who left, add an <b>Active</b> column with “No”, or untick Active in /admin → Students.</p>
        </div>
        <div className={`${panel} space-y-2 text-sm`}>
          <p className="font-bold">Last import</p>
          {!imported ? <p className="text-muted">No import yet in this session. Active students right now: <b>{stats?.students ?? '…'}</b></p> : <>
            <div className="grid grid-cols-3 gap-2 text-center">{([['Added', imported.created, 'text-ok'], ['Updated', imported.updated, 'text-brand'], ['Unchanged', imported.unchanged, 'text-muted']] as const).map(([k, v, c]) => <div key={k} className="rounded-2xl bg-bg p-3"><div className={`text-2xl font-black ${c}`}>{v}</div><div className="text-xs text-muted">{k}</div></div>)}</div>
            {imported.errors.length > 0 && <div className="rounded-2xl bg-err/10 p-3 text-xs text-err"><p className="mb-1 font-bold">Rows skipped ({imported.errors.length}{imported.errors.length >= 50 ? '+' : ''}):</p><ul className="list-disc space-y-0.5 pl-4">{imported.errors.map(e => <li key={e}>{e}</li>)}</ul></div>}
            {imported.codes.length > 0 && <div className="space-y-2 rounded-2xl bg-brand/5 p-3">
              <div className="flex items-center justify-between gap-2"><p className="font-bold text-brand">Access codes for {imported.codes.length} new student{imported.codes.length === 1 ? '' : 's'}</p>
                <Btn v="g" onClick={() => downloadCodes(imported.codes)}>Download as CSV</Btn></div>
              <p className="text-xs text-muted">Each student needs their own code, together with their roll number, to log in. Give each one theirs privately — write it on a slip of paper or tell them one at a time, not displayed to the whole class.</p>
              <div className="max-h-64 space-y-1 overflow-y-auto">{imported.codes.map(c => <div key={`${c.branch}-${c.className}-${c.admissionNumber}`} className="flex items-center justify-between rounded-xl bg-white px-3 py-2"><span>{c.name} <span className="text-muted">· {c.className} · Roll {c.admissionNumber}</span></span><span className="font-mono text-base font-black tracking-widest text-navy">{c.accessCode}</span></div>)}</div>
            </div>}
          </>}
        </div>
      </div>}

      {tab === 'Video Review' && <div className="space-y-4">
        <div className="flex gap-2">{(['submitted', 'all'] as const).map(f => <button key={f} className={pill(queueFilter === f)} onClick={() => { setQueueFilter(f); setSel(undefined) }}>{f === 'submitted' ? 'Awaiting review' : 'All videos'}</button>)}</div>
        {!current ? <p className={`${panel} text-center text-muted`}>{loading ? 'Loading…' : queueFilter === 'submitted' ? 'All caught up. No videos are waiting for review.' : 'No videos submitted yet.'}</p> :
        <div className="grid gap-4 xl:grid-cols-[18rem_1fr_20rem]">
          <div className={`${panel} max-h-[40rem] space-y-2 overflow-y-auto p-3`}>
            {queue.map(q => <button key={q.id} onClick={() => { setSel(q.id); setFb('') }} className={`flex w-full items-center gap-3 rounded-2xl p-2 text-left text-sm ${current.id === q.id ? 'bg-brand/10 ring-2 ring-brand' : 'hover:bg-bg'}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-cyan text-white">▶</span>
              <span className="min-w-0 flex-1"><b className="block truncate">{q.studentName}</b><span className="block truncate text-xs text-muted">{q.className} · v{q.version} · {q.sentence}</span></span>{queueFilter === 'all' && <Badge s={q.status} />}</button>)}</div>
          <div className="grid place-items-center rounded-3xl bg-gradient-to-br from-navy to-navy2 p-6 shadow-[0_30px_60px_-30px_rgba(16,26,53,.8)]">
            {current.videoUrl ? <video key={current.videoUrl} src={current.videoUrl} controls playsInline className="aspect-[9/16] max-h-[60vh] w-auto rounded-3xl bg-black object-cover ring-4 ring-cyan/50" /> : <p className="max-w-xs text-center text-sm text-white/60">{current.status === 'Accepted' ? 'This video was deleted after it was accepted, to save storage space. The score and feedback are kept.' : 'Video unavailable.'}</p>}
          </div>
          <div className={`${panel} space-y-3 text-sm`}>
            <div className="flex items-center justify-between gap-2"><p className="font-bold">{current.studentName}</p><Badge s={current.status} /></div>
            <p className="text-muted">Roll {current.admTail} · {current.branch} · {current.className}</p>
            <p className="text-muted">{current.assignment} · Version {current.version} · {current.at}</p>
            <p className="rounded-xl bg-bg p-3 text-base font-semibold">“{current.sentence}”</p>
            {current.reviewedAt && <p className="text-xs text-muted">Reviewed {current.reviewedAt}{current.reviewer && ` by ${current.reviewer}`}{current.feedback && `: “${current.feedback}”`}</p>}
            {current.status === 'Submitted' && <>
              <textarea className={`${inp} min-h-24 py-2`} placeholder="Feedback (required to request re-recording)" value={fb} onChange={e => setFb(e.target.value)} />
              <div className="grid grid-cols-2 gap-2"><Btn onClick={() => confirm(`Accept ${current.studentName}'s recording?\n\nThe video file will be deleted to save storage space. The student's progress and your feedback are kept.`) && review('accepted')}>Accept</Btn><Btn v="g" disabled={!fb.trim()} onClick={() => review('rerecord')}>Re-record</Btn></div></>}
          </div>
        </div>}
      </div>}
    </section></div>
}

export default function AdminApp() {
  // The signed-in person's school, shown in the top bar too (Manas sees "MIS Spoken English" as before).
  const [school, setSchool] = useState<StaffSessionInfo['school'] | null>(null)
  return (
    <main className="min-h-screen bg-bg font-sans text-ink">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-6 py-3">
        <Logo school={school} />
        <span className="rounded-full bg-navy px-3 py-1 text-xs font-bold tracking-wider text-white">ADMIN</span>
      </header>
      <Dashboard onSchool={setSchool} />
    </main>
  )
}
