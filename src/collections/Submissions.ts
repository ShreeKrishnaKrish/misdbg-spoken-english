import type { CollectionConfig } from 'payload'
import { adminOrOwnStudent, isAdmin } from '../lib/access'

// One document per recording attempt; the highest version per sentence is the current one.
// When a student records again before review, the older attempt is marked 'replaced' so
// teachers never review an out-of-date video.
export const Submissions: CollectionConfig = {
  slug: 'submissions',
  // Version history is not needed here and would double database writes.
  versions: false,
  access: { create: isAdmin, read: adminOrOwnStudent, update: isAdmin, delete: isAdmin },
  admin: { useAsTitle: 'sentenceText', defaultColumns: ['sentenceText', 'student', 'version', 'status', 'submittedAt'], group: 'Practice' },
  fields: [
    { name: 'student', type: 'relationship', relationTo: 'students', required: true, index: true },
    { name: 'assignment', type: 'relationship', relationTo: 'assignments', required: true, index: true },
    { name: 'sentenceId', type: 'text', required: true, index: true },
    { name: 'sentenceText', type: 'text' },
    { name: 'version', type: 'number', required: true, min: 1 },
    { name: 'video', type: 'upload', relationTo: 'submission-videos', required: true },
    { name: 'status', type: 'select', required: true, defaultValue: 'submitted', index: true, options: [{ label: 'Awaiting review', value: 'submitted' }, { label: 'Accepted', value: 'accepted' }, { label: 'Re-record requested', value: 'rerecord' }, { label: 'Replaced by a newer recording', value: 'replaced' }] },
    { name: 'submittedAt', type: 'date' },
    { name: 'feedback', type: 'textarea' },
    { name: 'reviewedBy', type: 'relationship', relationTo: 'admins' },
    { name: 'reviewedByStaff', type: 'relationship', relationTo: 'staff-users' },
    { name: 'reviewedAt', type: 'date' },
  ],
}
