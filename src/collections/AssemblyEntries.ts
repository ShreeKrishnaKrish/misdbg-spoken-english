import type { CollectionConfig } from 'payload'
import { isAdmin } from '../lib/access'

// Students who missed videos and will say the sentences aloud at morning assembly.
export const AssemblyEntries: CollectionConfig = {
  slug: 'assembly-entries',
  // Version history is not needed here and would double database writes.
  versions: false,
  access: { create: isAdmin, read: isAdmin, update: isAdmin, delete: isAdmin },
  admin: { defaultColumns: ['student', 'assignment', 'sentences', 'createdAt'], group: 'Practice' },
  fields: [
    { name: 'student', type: 'relationship', relationTo: 'students', required: true, index: true },
    { name: 'assignment', type: 'relationship', relationTo: 'assignments', required: true, index: true },
    { name: 'sentences', type: 'textarea' },
  ],
}
