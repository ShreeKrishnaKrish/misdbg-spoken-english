// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// Schools using this app. Every student, teacher, assignment and
// recording belongs to exactly one school. The school marked
// "Default school" (Manas International School) is used whenever a
// web address or school link doesn't name another one, so the app
// keeps working exactly as before for Manas.
// Only platform admins (see PLATFORM_ADMIN_EMAILS) can add or edit schools.
// =========================================================
import type { CollectionConfig } from 'payload'
import { isPlatformAdmin, schoolIdOf } from '../lib/access'

/**
 * Branch codes. Manas's two branches keep their original codes so no existing
 * record changes; other schools use the numbered slots and give them their own names.
 */
export const BRANCH_SLOTS = ['laxmipur', 'bmp', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'] as const
export type BranchCode = (typeof BRANCH_SLOTS)[number]
export const BRANCH_OPTIONS = BRANCH_SLOTS.map(v => ({ label: v === 'laxmipur' ? 'Laxmipur' : v === 'bmp' ? 'BMP' : `Branch ${v.slice(1)}`, value: v }))

export const Schools: CollectionConfig = {
  slug: 'schools',
  versions: false,
  access: {
    read: ({ req }) => {
      if (isPlatformAdmin(req.user)) return true
      // A school's own admins can see (not change) their school's settings.
      if (req.user?.collection === 'admins') { const id = schoolIdOf(req.user); return id ? { id: { equals: id } } : false }
      return false
    },
    create: ({ req }) => isPlatformAdmin(req.user),
    update: ({ req }) => isPlatformAdmin(req.user),
    // Never deleted: switch a school off instead, so its records are always kept.
    delete: () => false,
  },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'code', 'active', 'isDefault'], group: 'iYUKNAVA platform' },
  hooks: {
    beforeValidate: [({ data }) => {
      if (data?.code) data.code = String(data.code).trim().toUpperCase()
      if (Array.isArray(data?.hosts)) data.hosts = data.hosts.map((h: { host?: string }) => ({ ...h, host: String(h?.host ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '') }))
      return data
    }],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'code', type: 'text', required: true, unique: true, index: true,
      admin: { description: 'Short code, e.g. MIS. Students of this school can use the link  /?school=CODE  on the shared address.' },
      validate: (v: unknown) => (typeof v === 'string' && /^[A-Z0-9]{2,12}$/.test(v.trim().toUpperCase())) || '2–12 letters or numbers.',
    },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { description: 'Off = nobody from this school can sign in. No data is deleted.' } },
    { name: 'isDefault', label: 'Default school', type: 'checkbox', defaultValue: false, admin: { description: 'Used when the address names no school. Exactly one school (Manas) should have this.' } },
    {
      name: 'hosts', label: 'Web addresses', type: 'array',
      admin: { description: 'Addresses that always mean this school, e.g. mis.iyuknava.com' },
      fields: [{ name: 'host', type: 'text', required: true }],
    },
    {
      name: 'branches', type: 'array', required: true, minRows: 1,
      admin: { description: 'The school\'s branches as students will see them.' },
      fields: [
        { name: 'code', type: 'select', required: true, options: BRANCH_OPTIONS },
        { name: 'label', type: 'text', required: true },
      ],
    },
    {
      name: 'portalSchoolId', label: 'iYUKNAVA portal school ID', type: 'text',
      admin: { description: 'The school\'s ID in the iYUKNAVA staff portal. Used to check that Spoken English is in its plan.' },
    },
  ],
}
