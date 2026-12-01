// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import type { CollectionConfig } from 'payload'
import { adminOnly, assignSchool, schoolField } from '../lib/access'

// Teacher accounts for the /staff dashboard only (they cannot open /admin).
// Create them in /admin → School access → Staff Users. Each belongs to one school;
// a school admin only sees and creates teachers for their own school.
export const StaffUsers: CollectionConfig = {
  slug: 'staff-users',
  // Version history is not needed here and would double database writes.
  versions: false,
  auth: {
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 12 * 60 * 60,
  },
  access: {
    admin: () => false,
    create: adminOnly,
    delete: adminOnly,
    read: adminOnly,
    update: adminOnly,
  },
  hooks: { beforeValidate: [assignSchool] },
  admin: {
    useAsTitle: 'email',
    group: 'School access',
    description: 'Teacher email/password accounts for the /staff dashboard.',
  },
  fields: [
    schoolField,
    { name: 'name', type: 'text', required: true },
    { name: 'active', type: 'checkbox', required: true, defaultValue: true },
  ],
}
