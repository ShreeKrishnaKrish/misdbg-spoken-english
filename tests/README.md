<!-- iYUKNAVA · Spoken English · Developed by Shree Krishna Krish -->
# Two-school tests

These tests run against a **local** copy of the app and a local Postgres database, never against the live site.

1. Create an empty local database and run `pnpm migrate`.
2. Run `pnpm payload run tests/seed-two-schools.ts`. It refuses to run against anything but a local database.
3. Start a fake portal that answers `/api/platform/service-entitlements`. Then start the app with:
   - `PLATFORM_ADMIN_EMAILS=ops@iyuknava.test`
   - `PORTAL_URL` pointing at the fake portal
   - `PORTAL_SERVICE_KEY`
   - dummy `S3_*` values
4. Run `PHASE=locked node --test tests/two-schools.http.test.mjs` with ABC's plan **without** Spoken English, then `PHASE=open` with it.

What's checked:
- Teacher tokens are refused by `/api/*`.
- Each admin sees only their own school.
- A `school` sent by the browser is ignored.
- One school can't mix in another school's branches, students or assignments.
- Schools can't be created by school admins or deleted by anyone.
- Recordings play only within their own school.
- The diagnostic pages are limited.
- Manas students record exactly as before.
- ABC is paused or open according to its plan.
- Cross-school uploads are refused.
