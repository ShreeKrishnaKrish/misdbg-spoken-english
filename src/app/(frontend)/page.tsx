// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import StudentApp from './_components/StudentApp'
import { schoolInfo } from './actions'

// The school (from the web address or school link, or the signed-in student's own) is worked
// out on the server, so the login page shows the right name and branches straight away.
export const dynamic = 'force-dynamic'

export default async function Page() {
  const school = await schoolInfo()
  return <StudentApp school={school} />
}
