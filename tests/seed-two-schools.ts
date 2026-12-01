// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// TEST DATA ONLY — never run against the live database.
// Adds a second school (ABC) next to Manas, with an admin, a teacher, a
// student and an assignment, and gives the old Manas test accounts
// passwords. Run:  pnpm payload run tests/seed-two-schools.ts
// =========================================================
import { getPayload } from 'payload'
import config from '@payload-config'
import { writeFileSync } from 'fs'

if (!/localhost|127\.0\.0\.1|host=\/tmp/.test(process.env.DATABASE_URI || '')) throw new Error('Refusing: test seed only runs against a local database.')
const payload = await getPayload({ config })
const o = { overrideAccess: true as const }
const mis = (await payload.find({ collection: 'schools', where: { isDefault: { equals: true } }, ...o })).docs[0]
const abc = await payload.create({ collection: 'schools', ...o, data: { name: 'ABC Public School', code: 'ABC', active: true, branches: [{ code: 'b1', label: 'Main' }, { code: 'b2', label: 'City' }], portalSchoolId: '11111111-1111-4111-8111-111111111111' } })

const PW = { misAdmin: 'Mis-admin-pass-1', misTeacher: 'Mis-teacher-pass-1', abcAdmin: 'Abc-admin-pass-1', abcTeacher: 'Abc-teacher-pass-1', ops: 'Ops-platform-pass-1' }
await payload.update({ collection: 'admins', id: '00000000-0000-4000-8000-0000000000a1', ...o, data: { password: PW.misAdmin } })
await payload.update({ collection: 'staff-users', id: '00000000-0000-4000-8000-0000000000b1', ...o, data: { password: PW.misTeacher } })
const abcAdmin = await payload.create({ collection: 'admins', ...o, data: { email: 'admin@abc.test', password: PW.abcAdmin, school: abc.id } })
const abcTeacher = await payload.create({ collection: 'staff-users', ...o, data: { email: 'teacher@abc.test', password: PW.abcTeacher, name: 'ABC Teacher', active: true, school: abc.id } })
const ops = await payload.create({ collection: 'admins', ...o, data: { email: 'ops@iyuknava.test', password: PW.ops, school: mis.id } })
const abcStudent = await payload.create({ collection: 'students', ...o, data: { name: 'Riya Das', admissionNumber: '12', accessCode: '4321', branch: 'b1', className: 'Class 6', active: true, school: abc.id } })
const abcAssignment = await payload.create({ collection: 'assignments', ...o, data: { title: 'ABC Week 1', status: 'published', branches: ['b1'], classes: ['Class 6'], sentences: [{ text: 'Good morning, teacher.' }], school: abc.id } })
const abcVideo = await payload.create({ collection: 'submission-videos', ...o, data: { student: abcStudent.id, key: 'schools/abc/students/b1/class-6/roll-12-x/a/s/v.webm', mimeType: 'video/webm', size: 1000 } })

writeFileSync('/tmp/se-ids.json', JSON.stringify({
  mis: mis.id, abc: abc.id, PW,
  abcAdmin: abcAdmin.id, abcTeacher: abcTeacher.id, ops: ops.id,
  abcStudent: abcStudent.id, abcAssignment: abcAssignment.id, abcVideo: abcVideo.id, abcVideoSchool: abcVideo.school,
  misStudent: '00000000-0000-4000-8000-0000000000c1', misStudent2: '00000000-0000-4000-8000-0000000000c2',
  misAssignment: '00000000-0000-4000-8000-0000000000d1', misVideo: '00000000-0000-4000-8000-0000000000e1', misSubmission: '00000000-0000-4000-8000-0000000000f1',
  misSentence: 'sent000000000000000000001', abcSentence: abcAssignment.sentences?.[0]?.id,
}, null, 2))
console.log('seeded')
process.exit(0)
