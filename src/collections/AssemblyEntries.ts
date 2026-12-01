// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import type { CollectionConfig } from 'payload'
import { adminOrStaff, inheritSchoolFromStudent, schoolField } from '../lib/access'

// Students who missed videos and will say the sentences aloud at morning assembly.
export const AssemblyEntries: CollectionConfig = {
  slug: 'assembly-entries',
  // Version history is not needed here and would double database writes.
  versions: false,
  access: { create: adminOrStaff, read: adminOrStaff, update: adminOrStaff, delete: adminOrStaff },
  hooks: { beforeValidate: [inheritSchoolFromStudent] },
  admin: { defaultColumns: ['student', 'assignment', 'sentences', 'createdAt'], group: 'Practice' },
  fields: [
    schoolField,
    { name: 'student', type: 'relationship', relationTo: 'students', required: true, index: true },
    { name: 'assignment', type: 'relationship', relationTo: 'assignments', required: true, index: true },
    { name: 'sentences', type: 'textarea' },
  ],
}
