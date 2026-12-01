// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import type { CollectionConfig } from 'payload'
import { adminOnly, adminOrStaff, assignSchool, checkBranches, schoolField } from '../lib/access'
import { BRANCH_OPTIONS } from './Schools'

// Student records are private (minors). Only the student's own school can see them:
// its admins in /admin, and its teachers through the /staff screens (never the REST API).
// Deleting a student is for school admins only. Student login is verified server-side.

export const CLASS_OPTIONS = ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'] as const

export const Students: CollectionConfig = {
  slug: 'students',
  access: { create: adminOrStaff, read: adminOrStaff, update: adminOrStaff, delete: adminOnly },
  hooks: { beforeValidate: [assignSchool, checkBranches('branch')] },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'admissionNumber', 'branch', 'className', 'active'],
    listSearchableFields: ['name', 'admissionNumber'],
  },
  fields: [
    schoolField,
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
    // Branch codes: Manas keeps laxmipur/bmp; other schools use b1…b8 named in their School settings.
    { name: 'branch', type: 'select', required: true, index: true, options: BRANCH_OPTIONS },
    { name: 'className', label: 'Class', type: 'select', required: true, index: true, options: CLASS_OPTIONS.map(c => ({ label: c, value: c })) },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { description: 'Turn off to block this student from logging in.' } },
  ],
}
