// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { Admins } from './collections/Admins'
import { StaffUsers } from './collections/StaffUsers'
import { Students } from './collections/Students'
import { Assignments } from './collections/Assignments'
import { Submissions } from './collections/Submissions'
import { SubmissionVideos } from './collections/SubmissionVideos'
import { AssemblyEntries } from './collections/AssemblyEntries'
import { Schools } from './collections/Schools'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Standalone Payload config (no Figma platform). Required environment variables:
//   DATABASE_URI    PostgreSQL connection string (or DATABASE_URL, which the Vercel–Neon integration sets)
//   PAYLOAD_SECRET  long random string; never commit it
// See docs/DEPLOY_VERCEL_GITHUB.md.
export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || '',
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  admin: {
    user: Admins.slug,
    meta: { titleSuffix: ' · Spoken English · iYUKNAVA' },
    importMap: { baseDir: path.resolve(dirname) },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  collections: [Schools, Admins, StaffUsers, Students, Assignments, Submissions, SubmissionVideos, AssemblyEntries],
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || process.env.DATABASE_URL || '',
      // Serverless functions open many short connections; keep each pool small.
      max: 5,
    },
    // UUIDs keep IDs as strings (the app compares IDs as strings) and are not guessable.
    idType: 'uuid',
    migrationDir: path.resolve(dirname, 'migrations'),
    // Schema changes in production go through committed migrations only.
    push: false,
  }),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  graphQL: { disable: true },
})
