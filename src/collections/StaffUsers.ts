import type { Access, CollectionConfig } from 'payload'

const isPayloadAdmin: Access = ({ req }) => req.user?.collection === 'admins'

// Teacher accounts for the /staff dashboard only (they cannot open /admin).
// Create them in /admin → School access → Staff Users.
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
    create: isPayloadAdmin,
    delete: isPayloadAdmin,
    read: isPayloadAdmin,
    update: isPayloadAdmin,
  },
  admin: {
    useAsTitle: 'email',
    group: 'School access',
    description: 'Teacher email/password accounts for the /staff dashboard.',
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'active', type: 'checkbox', required: true, defaultValue: true },
  ],
}
