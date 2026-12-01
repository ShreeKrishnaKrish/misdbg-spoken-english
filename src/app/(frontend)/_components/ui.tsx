// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
// Shared design primitives for the MIS Spoken English student app and admin dashboard.
import type { SStatus } from '../actions'

// Single section today. Add names here (e.g. ['A', 'B']) to show a section picker later.
export const SECTIONS: string[] = []
export const CLASSES = ['Nursery', 'LKG', 'UKG', ...Array.from({ length: 10 }, (_, i) => `Class ${i + 1}`)]
export const tone: Record<string, string> = {
  Accepted: 'bg-ok/10 text-ok', Submitted: 'bg-brand/10 text-brand', 'Re-record Requested': 'bg-warn/15 text-[#a8680c]',
  'Not Started': 'bg-bg text-muted', Missing: 'bg-err/10 text-err', 'All done': 'bg-ok/10 text-ok', Published: 'bg-ok/10 text-ok', Draft: 'bg-bg text-muted', Closed: 'bg-line text-muted', Replaced: 'bg-line text-muted',
}
export const Badge = ({ s }: { s: string }) => <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[0.7rem] font-bold ${tone[s] ?? 'bg-bg text-muted'}`}>{s}</span>
export const Btn = ({ children, onClick, v = 'p', disabled, className = '' }: { children: React.ReactNode; onClick?: () => void; v?: 'p' | 'g' | 'd' | 'w'; disabled?: boolean; className?: string }) => (
  <button disabled={disabled} onClick={onClick} className={`min-h-12 rounded-2xl px-5 font-bold transition duration-150 disabled:opacity-40 ${{
    p: 'bg-gradient-to-b from-[#5a8ff9] to-brand text-white shadow-[0_4px_0_#2a5fd0,0_12px_24px_-10px_rgba(57,120,246,.6)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_#2a5fd0]',
    g: 'border border-line bg-white text-ink shadow-[0_3px_0_#e5eaf3] hover:bg-bg active:translate-y-0.5 active:shadow-none',
    d: 'bg-gradient-to-b from-[#ee6b78] to-err text-white shadow-[0_4px_0_#b93a48] active:translate-y-[3px] active:shadow-none',
    w: 'bg-white text-navy shadow-[0_4px_0_rgba(16,26,53,.25)] hover:bg-bg active:translate-y-[3px] active:shadow-none',
  }[v]} ${className}`}>{children}</button>
)

// Cartoon-style brand mark: a chunky speech bubble with "ABC", sound waves and a star.
export function LogoMark({ size = 'size-11' }: { size?: string }) {
  const bubble = 'M18 22h70a14 14 0 0114 14v38a14 14 0 01-14 14H50l-20 18 4-18H18A14 14 0 014 74V36a14 14 0 0114-14z'
  return (
    <svg viewBox="0 0 120 120" className={`${size} shrink-0`} aria-label="Spoken English logo">
      <defs><linearGradient id="lmg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5a8ff9" /><stop offset="1" stopColor="#2a5fd0" /></linearGradient></defs>
      <path d={bubble} transform="translate(0 6)" fill="#172544" />
      <path d={bubble} fill="url(#lmg)" stroke="#101A35" strokeWidth="4" strokeLinejoin="round" />
      <path d="M16 32q2-6 10-6h20" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".5" fill="none" />
      <text x="53" y="67" textAnchor="middle" fontSize="27" fontWeight="900" fontFamily="system-ui, sans-serif" fill="#fff">ABC</text>
      <path d="M108 44q6 11 0 22M114 36q11 19 0 38" stroke="#55D6E8" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M100 6l3.5 7 7.5 1-5.5 5 1.5 7.5-7-3.5-7 3.5 1.5-7.5-5.5-5 7.5-1z" fill="#F3AE45" stroke="#101A35" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

/** The app name with the school's own name under it (e.g. "MIS Spoken English" / MANAS INTERNATIONAL SCHOOL). */
export function Logo({ dark, school }: { dark?: boolean; school?: { name: string; code: string } | null }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-tight">
        <div className={`text-base font-extrabold tracking-tight ${dark ? 'text-white' : 'text-navy'}`}>{school ? `${school.code} ` : ''}Spoken English</div>
        <div className={`text-[0.55rem] font-bold tracking-[0.14em] ${dark ? 'text-cyan' : 'text-muted'}`}>{school ? school.name.toUpperCase() : 'iYUKNAVA'}</div>
      </div>
    </div>
  )
}

export function Ring({ pct, size = 120, label, color = '#3978F6' }: { pct: number; size?: number; label: string; color?: string }) {
  const r = 42, c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} stroke="#E5EAF3" strokeWidth="10" fill="none" />
        <circle cx="50" cy="50" r={r} stroke={color} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="transition-all duration-700" />
      </svg>
      <div className="text-center"><div className="text-2xl font-extrabold text-ink">{Math.round(pct)}%</div><div className="text-[0.6rem] font-semibold uppercase tracking-wider text-muted">{label}</div></div>
    </div>
  )
}

export const BELL = 'M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 003.4 0'
export const MIC = 'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3'
export const LOOK: Record<SStatus, { icon: string; tile: string; label: string; chip: string }> = {
  Accepted: { icon: 'M5 12l5 5 9-10', tile: 'from-[#3fd19c] to-ok shadow-[0_4px_0_#178a62]', label: 'Done', chip: 'bg-ok/10 text-ok' },
  Submitted: { icon: 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z', tile: 'from-[#7aa6ff] to-brand shadow-[0_4px_0_#2a5fd0]', label: 'Review', chip: 'bg-brand/10 text-brand' },
  'Re-record Requested': { icon: 'M4 4v6h6M5.5 15a7 7 0 1 0 1.5-7.5L4 10', tile: 'from-[#ffc76b] to-warn shadow-[0_4px_0_#c9862a]', label: 'Redo', chip: 'bg-warn/15 text-[#a8680c]' },
  'Not Started': { icon: MIC, tile: 'from-[#8be6f2] to-[#2fb6c9] shadow-[0_4px_0_#1f8d9c]', label: 'Start', chip: 'bg-cyan/15 text-[#1c7f8c]' },
}
export const Icon = ({ d, className = 'size-5' }: { d: string; className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>

