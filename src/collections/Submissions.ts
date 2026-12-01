// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import type { CollectionConfig } from 'payload'
import { adminOnly, adminOrOwnStudent, adminOrStaff, inheritSchoolFromStudent, schoolField } from '../lib/access'

// One document per recording attempt; the highest version per sentence is the current one.
// When a student records again before review, the older attempt is marked 'replaced' so
// teachers never review an out-of-date video.
export const Submissions: CollectionConfig = {
  slug: 'submissions',
  // Version history is not needed here and would double database writes.
  versions: false,
  access: { create: adminOnly, read: adminOrOwnStudent, update: adminOrStaff, delete: adminOnly },
  hooks: { beforeValidate: [inheritSchoolFromStudent] },
  admin: { useAsTitle: 'sentenceText', defaultColumns: ['sentenceText', 'student', 'version', 'status', 'submittedAt'], group: 'Practice' },
  fields: [
    schoolField,
    { name: 'student', type: 'relationship', relationTo: 'students', required: true, index: true },
    { name: 'assignment', type: 'relationship', relationTo: 'assignments', required: true, index: true },
    { name: 'sentenceId', type: 'text', required: true, index: true },
    { name: 'sentenceText', type: 'text' },
    { name: 'version', type: 'number', required: true, min: 1 },
    // Not required: once a teacher accepts, the recording is deleted to save storage and this
    // link is cleared. The submission itself (version, status, feedback, score) is kept.
    { name: 'video', type: 'upload', relationTo: 'submission-videos', admin: { description: 'Empty once the recording has been deleted after acceptance.' } },
    { name: 'status', type: 'select', required: true, defaultValue: 'submitted', index: true, options: [{ label: 'Awaiting review', value: 'submitted' }, { label: 'Accepted', value: 'accepted' }, { label: 'Re-record requested', value: 'rerecord' }, { label: 'Replaced by a newer recording', value: 'replaced' }] },
    { name: 'submittedAt', type: 'date' },
    { name: 'feedback', type: 'textarea' },
    { name: 'reviewedBy', type: 'relationship', relationTo: 'admins' },
    { name: 'reviewedByStaff', type: 'relationship', relationTo: 'staff-users' },
    { name: 'reviewedAt', type: 'date' },
  ],
}
