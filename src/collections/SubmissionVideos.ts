// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import type { CollectionConfig } from 'payload'
import { adminOnly, adminOrOwnStudent, inheritSchoolFromStudent, schoolField } from '../lib/access'
import { deleteObject, storageConfigured } from '../lib/storage'

// Private selfie recordings. The file itself lives in a private S3-compatible bucket;
// this record holds its key. Playback goes through /video/<id>, which checks access first.
export const SubmissionVideos: CollectionConfig = {
  slug: 'submission-videos',
  // Version history is not needed here and would double database writes.
  versions: false,
  access: { create: adminOnly, read: adminOrOwnStudent, update: () => false, delete: adminOnly },
  admin: { group: 'Practice', defaultColumns: ['student', 'mimeType', 'size', 'createdAt'] },
  hooks: {
    beforeValidate: [inheritSchoolFromStudent],
    // Deleting the record also deletes the private file, so no orphaned videos are left behind.
    afterDelete: [async ({ doc, req }) => {
      if (!doc?.key || !storageConfigured()) return
      try { await deleteObject(doc.key) } catch (e) { req.payload.logger.error({ err: e, msg: 'Could not delete video file' }) }
    }],
  },
  fields: [
    schoolField,
    { name: 'student', type: 'relationship', relationTo: 'students', required: true, index: true },
    { name: 'key', type: 'text', required: true, unique: true, admin: { readOnly: true, description: 'Location of the private file in storage.' } },
    { name: 'mimeType', type: 'text', admin: { readOnly: true } },
    { name: 'size', type: 'number', admin: { readOnly: true, description: 'Bytes' } },
    {
      name: 'watch', type: 'ui',
      admin: { components: { Field: '/components/WatchVideoLink#WatchVideoLink' } },
    },
  ],
}
