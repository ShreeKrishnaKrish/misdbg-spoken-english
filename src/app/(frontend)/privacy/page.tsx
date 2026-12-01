// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import type { Metadata } from 'next'
import { Logo } from '../_components/ui'
import { schoolForVisitor } from '@/lib/school'

export const dynamic = 'force-dynamic'

/** Manas keeps its original wording; other schools see their own name. */
async function names() {
  const s = await schoolForVisitor()
  const isManas = !s || s.isDefault
  return { app: isManas ? 'MIS Spoken English' : `${s.code} Spoken English`, school: isManas ? 'Manas International School, Darbhanga' : s.name, logo: s ? { name: s.name, code: s.code } : null }
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: `Privacy Policy · ${(await names()).app}` }
}

const sections = (app: string, school: string): [string, string[]][] => [
  ['Who we are', [`${app} is the spoken English practice app of ${school} ("the school"). It is used only by students and staff of the school.`]],
  ['Information we use', [
    'Student details: name, roll number, branch and class, entered by the student at first login or provided by the school. Only the school can change them afterwards.',
    'Practice recordings: short selfie videos with audio that a student records for each assigned sentence, plus the time and version of each recording.',
    "Teacher reviews: the review decision (accepted or re-record), written feedback and when it was given.",
    'A sign-in cookie that keeps the student logged in, and a small note on the device that remembers which notifications were already seen.',
  ]],
  ['Camera and microphone', ['The app asks for camera and microphone access only when the student taps to record a sentence. Nothing is recorded in the background.']],
  ['How we use it', ['Only to deliver spoken English practice: showing assignments, storing recordings, letting the school review them, and showing the student their own progress. Practice results are not a measure of English proficiency.']],
  ['Who can see it', [
    'Recordings are private. A student can only see their own videos. The school admin can see students and recordings for review.',
    'We do not sell data, show advertising, or share information with other companies for marketing.',
    'The school uses trusted service providers only to run the app: Vercel (website hosting), Neon (database) and Backblaze (private video storage). They process data on the school\'s instructions and may store it outside India.',
  ]],
  ['Children', ['The app is designed for school students, including children under 13. The school is responsible for obtaining any parental consent required before a student uses the app.']],
  ['Keeping and deleting data', ['Data is kept while the student is enrolled or for as long as the school decides. Parents or students can ask the school office to correct or delete records and recordings.']],
  ['Security', ['Sign-in is checked on the server, data travels over encrypted connections (HTTPS), and recordings are kept in private storage that can only be opened through short-lived links after the server checks who is asking.']],
  ['Contact', [`For questions or requests about this policy, please contact the office of ${school}.`]],
]

export default async function PrivacyPage() {
  const n = await names()
  return (
    <main className="min-h-screen bg-bg px-5 py-8 font-sans text-ink">
      <article className="mx-auto max-w-2xl space-y-6 rounded-3xl border border-line bg-white p-6 shadow-[0_16px_32px_-22px_rgba(16,26,53,.4)] sm:p-10">
        <Logo school={n.logo} />
        <header><h1 className="text-3xl font-extrabold text-navy">Privacy Policy</h1><p className="mt-1 text-sm text-muted">Last updated 29 October 2026</p></header>
        {sections(n.app, n.school).map(([title, paras]) => (
          <section key={title} className="space-y-2">
            <h2 className="text-lg font-bold text-navy">{title}</h2>
            {paras.length > 1 ? <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink">{paras.map(p => <li key={p}>{p}</li>)}</ul> : <p className="text-sm leading-relaxed text-ink">{paras[0]}</p>}
          </section>
        ))}
        <p className="border-t border-line pt-4 text-center text-[0.62rem] font-bold tracking-[0.22em] text-muted">MANAS INTERNATIONAL SCHOOL, DARBHANGA</p>
      </article>
    </main>
  )
}
