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
    // A 4-digit code the student must enter together with their roll number to log in, so
    // knowing a classmate's roll number alone is not enough to see their account. Generated
    // automatically and shown once at registration (or in the Students import result); an
    // admin can view or change it here if a student forgets it. Left blank only on records
    // that existed before this field was added — fill one in so that student can log in.
    { name: 'accessCode', label: 'Access code', type: 'text', unique: true, admin: { description: '4-digit code the student also needs to log in. Blank = that student cannot log in until one is set.' } },
    // Login lockout, kept per student (not per network) so one child's wrong guesses cannot
    // lock out a whole class sharing the school Wi-Fi.
    { name: 'failedLogins', label: 'Failed login attempts', type: 'number', defaultValue: 0, admin: { description: 'Resets to 0 on a successful login. Set to 0 to unlock a student early.' } },
    { name: 'lockedUntil', label: 'Locked until', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Set automatically after 3 wrong access codes. Clear this field to unlock the student now.' } },
    { name: 'branch', type: 'select', required: true, index: true, options: [{ label: 'Laxmipur', value: 'laxmipur' }, { label: 'BMP', value: 'bmp' }] },
    { name: 'className', label: 'Class', type: 'select', required: true, index: true, options: CLASS_OPTIONS.map(c => ({ label: c, value: c })) },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { description: 'Turn off to block this student from logging in.' } },
  ],
}
