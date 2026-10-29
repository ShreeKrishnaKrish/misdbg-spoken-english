import type { Access, CollectionConfig } from 'payload'

const isPayloadAdmin: Access = ({ req }) => req.user?.collection === 'admins'

// Full-access school admins. They sign in at /admin (backend) and can also use /staff.
// The very first admin is created on the /admin "Create first user" screen.
export const Admins: CollectionConfig = {
  slug: 'admins',
  // Version history is not needed here and would double database writes.
  versions: false,
  access: {
    // Fixed: was `() => false`, which made "Admins → Create New" impossible.
    create: isPayloadAdmin,
    delete: isPayloadAdmin,
    read: isPayloadAdmin,
    update: isPayloadAdmin,
  },
  admin: { useAsTitle: 'email', group: 'School access' },
  auth: {
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
  },
  fields: [],
}
