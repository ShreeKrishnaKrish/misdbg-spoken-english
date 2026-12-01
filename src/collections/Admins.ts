// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import type { CollectionConfig } from 'payload'
import { adminOnly, assignSchool, schoolField } from '../lib/access'

// School admins. They sign in at /admin (backend) and can also use /staff, and only ever
// reach their own school. iYUKNAVA platform admins are admins whose email is listed in
// PLATFORM_ADMIN_EMAILS; they manage every school and the Schools list.
// The very first admin is created on the /admin "Create first user" screen.
export const Admins: CollectionConfig = {
  slug: 'admins',
  // Version history is not needed here and would double database writes.
  versions: false,
  access: {
    // Fixed: was `() => false`, which made "Admins → Create New" impossible.
    create: adminOnly,
    delete: adminOnly,
    read: adminOnly,
    update: adminOnly,
  },
  hooks: { beforeValidate: [assignSchool] },
  admin: { useAsTitle: 'email', group: 'School access' },
  auth: {
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
  },
  fields: [schoolField],
}
