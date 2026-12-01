// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import type { CollectionConfig } from 'payload'
import { adminOrStaff, assignSchool, checkBranches, schoolField } from '../lib/access'
import { BRANCH_OPTIONS } from './Schools'
import { CLASS_OPTIONS } from './Students'

export const Assignments: CollectionConfig = {
  slug: 'assignments',
  access: { create: adminOrStaff, read: adminOrStaff, update: adminOrStaff, delete: adminOrStaff },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'weekLabel', 'status', 'deadline'], group: 'Practice' },
  hooks: {
    beforeValidate: [assignSchool, checkBranches('branches')],
    beforeChange: [({ data, originalDoc }) => {
      if (data.status === 'published' && !(data.publishedAt ?? originalDoc?.publishedAt)) data.publishedAt = new Date().toISOString()
      return data
    }],
  },
  fields: [
    schoolField,
    { name: 'title', type: 'text', required: true },
    { name: 'weekLabel', label: 'Week label', type: 'text' },
    { name: 'branches', type: 'select', hasMany: true, required: true, options: BRANCH_OPTIONS },
    { name: 'classes', type: 'select', hasMany: true, required: true, options: CLASS_OPTIONS.map(c => ({ label: c, value: c })) },
    { name: 'deadline', type: 'date' },
    { name: 'status', type: 'select', required: true, defaultValue: 'draft', index: true, options: [{ label: 'Draft', value: 'draft' }, { label: 'Published', value: 'published' }, { label: 'Closed', value: 'closed' }] },
    { name: 'publishedAt', type: 'date', admin: { readOnly: true, position: 'sidebar', description: 'Set automatically when first published.' } },
    { name: 'sentences', type: 'array', required: true, minRows: 1, fields: [{ name: 'text', type: 'text', required: true }] },
  ],
}
