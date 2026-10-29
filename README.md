# MIS Spoken English

Spoken English practice app for **Manas International School, Darbhanga**
(Laxmipur and BMP branches). Students record short selfie videos of teacher-set
sentences; teachers review them, give feedback and track progress.

- **Student app** `/` — installable PWA, also packaged for Google Play (`android/`)
- **Teacher dashboard** `/staff` — assignments, video review, class reports, student import
- **Backend** `/admin` — Payload CMS for records and accounts

**Stack:** Next.js 16 · Payload 4 (beta) · PostgreSQL · private S3-compatible
storage (Backblaze B2 / Cloudflare R2) · Tailwind CSS 4 · hosted on Vercel.

## Start here
1. **Deploy:** [docs/DEPLOY_VERCEL_GITHUB.md](docs/DEPLOY_VERCEL_GITHUB.md)
2. **After deploy:** [docs/SETUP.md](docs/SETUP.md)
3. **What changed in v1.1:** [docs/FIXES.md](docs/FIXES.md)
4. **All guides:** [docs/README.md](docs/README.md)

## Local development
```bash
cp .env.example .env   # fill in DATABASE_URI, PAYLOAD_SECRET, S3_* values
pnpm install
pnpm migrate
pnpm dev               # http://localhost:3000
```
Requires Node.js 24 and pnpm 10. Never commit `.env`, student CSVs or Android keys.
