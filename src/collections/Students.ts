import type { CollectionConfig } from 'payload'
import { isAdmin } from '../lib/access'

// Student records are private (minors). Only the signed-in school admin can
// read or manage them; student login is verified server-side in a narrow action.

export const CLASS_OPTIONS = ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'] as const

export const Students: CollectionConfig = {
  slug: 'students',
  access: { create: isAdmin, read: isAdmin, update: isAdmin, delete: isAdmin },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'admissionNumber', 'branch', 'className', 'active'],
    listSearchableFields: ['name', 'admissionNumber'],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    // Stores the roll number (field name kept for database compatibility). Students register
    // themselves on first login with school + class + roll number; fix mistakes here.
    { name: 'admissionNumber', label: 'Roll number', type: 'text', required: true, index: true },
    { name: 'branch', type: 'select', required: true, index: true, options: [{ label: 'Laxmipur', value: 'laxmipur' }, { label: 'BMP', value: 'bmp' }] },
    { name: 'className', label: 'Class', type: 'select', required: true, index: true, options: CLASS_OPTIONS.map(c => ({ label: c, value: c })) },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { description: 'Turn off to block this student from logging in.' } },
  ],
}
