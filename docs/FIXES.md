# v1.1 — What changed and why

## Made it run outside Figma (required for GitHub + Vercel)
The original app depended on Figma Make's managed backend (`@payloadcms/figma`):
database, file storage, secrets and sign-in all lived on Figma's platform, so the
code alone could not run on Vercel.

- Database → **PostgreSQL** (`@payloadcms/db-postgres`, Neon recommended) with a
  committed migration in `src/migrations`, applied automatically on every Vercel build.
- Video files → **private S3-compatible bucket** (Backblaze B2 or Cloudflare R2),
  `src/lib/storage.ts`.
- Removed Figma-only code: image loader, site-settings/custom-code injection,
  `.figma` asset route, Figma SSO logout override, MCP plugin, unused
  Media/Folders/Tags collections, preview-iframe settings in `next.config.ts`.
- New **CSV student import** (`/staff` → Students), because the new database
  starts empty.

## Bugs fixed
| # | Problem | Fix |
| --- | --- | --- |
| 1 | Videos were uploaded through the server. Vercel rejects request bodies over ~4.5 MB, so most uploads would fail | Browser uploads straight to private storage with a 10-minute signed link (`/student-upload/start` → upload → `/student-upload/finish`). The server re-checks file size, type and that the file sits in the student's own folder |
| 2 | The school admin account could not sign in to `/staff` (only "staff users" were allowed) | `/staff` accepts admins and teacher accounts |
| 3 | `Admins → Create New` always failed (`create: () => false`) | Admins can create admins |
| 4 | Times and deadlines would show in UTC (5½ hours off) on Vercel | All dates formatted in Asia/Kolkata; deadlines saved as 11:59 pm IST |
| 5 | "Due undefined" on assignments without a deadline | Deadline only shown when set |
| 6 | "Record again" in My Videos (and the screen after uploading) could open a sentence from the wrong assignment | Practice screen tracks the chosen assignment |
| 7 | Re-recording before review left the old video in the teacher's queue | Older pending takes become **Replaced**; teachers cannot review a replaced take |
| 8 | Recording could fail on iPhone / older Android (no format check) | Picks a supported format, falls back safely, clear message if the camera API is missing |
| 9 | Cookies used `SameSite=None; Partitioned` (a Figma preview workaround) | First-party `SameSite=Lax` cookies, `Secure` in production |
| 10 | `.gitattributes` stored all PNG icons in Git LFS — icons break on GitHub/Vercel unless LFS is set up | Removed; icons are normal files |
| 11 | Deleting a video record left the file in storage | File is deleted with the record |
| 12 | Leftover demo text "Sample entry: no video in this demo" | Real message, plus an empty state on My Videos |
| 13 | Version history was on for every collection, doubling database writes | Off for submissions, videos, accounts and assembly entries |
| 14 | Service worker could be cached, delaying app updates | `/sw.js` served with `no-store`; basic security headers added |

## v2.3 — Dictation, daily puzzles, security audit page
- **Dictate sentences:** every sentence row in `/staff` → Assignments now has a
  mic button, plus one that adds a new spoken sentence to the list. It uses the
  browser's own speech recognition — no key, no cost, nothing sent to us. Works
  in Chrome and Edge (Android included); the button simply does not appear in
  browsers that lack it, so teachers type as before.
- **Daily English puzzles:** a "Daily English puzzles" card on the student home
  opens five quick puzzles — unscramble a word, odd one out, fill the blank,
  and arrange words into a sentence. They are built from the date, so every
  student in a class gets the same set and it changes at midnight IST, like a
  newspaper puzzle. Graded into junior (Nursery–3), middle (4–7) and senior
  (8–10). A day streak is kept on the student's own device. Nothing is stored
  on the server and there is no cost.
- **Security audit page:** `/security-check` (admins only, signed in at
  `/staff`) runs real checks against the running site: HTTPS, secret strength,
  whether the extra `/admin` lock is on, private video storage, student lockout,
  how many admin accounts exist, which students are currently locked, cookie
  settings and data handling. Each row says plainly what to fix.

## v2.1 — Login lockout, AI sentence help, storage meter
- **Login security:** 3 wrong access codes now lock that student's account for
  2 hours; even the correct code is refused until it expires. Counted per
  student, not per network, so one child's typos cannot lock out a whole class
  on the shared school Wi-Fi. A teacher can unlock early in `/admin` → Students
  (clear **Locked until**). The student is told how many tries remain.
- **Sentence suggestions (no API key, no cost):** in `/staff` → Assignments, a
  "Suggest" button fills in practice sentences graded for the chosen class
  (Nursery–Class 10) across six themes — school, home, friends, festivals,
  nature, about myself. Sentence length and grammar rise with the class
  (3–4 words at Nursery; 11–15 words with conditionals, passive and reported
  speech by Class 10). It never repeats a sentence already in the assignment.
  Teachers review and edit before publishing. A `GOOGLE_AI_API_KEY` is
  optional: if one is set the wording comes from Google Gemini instead, and if
  that call fails it quietly falls back to the built-in bank.
- **Storage meter:** `/storage-check` now shows how many videos are stored, how
  many GB that is, a bar against the 10 GB free plan, and a direct link to the
  bucket in the provider's dashboard.

## v2.0.1 — Fixed: v2.0 broke deployment on an existing database
v2.0 shipped a regenerated "initial" database setup file, which a live site
would try to run from scratch — failing with `type ... already exists` and
stopping the deploy. The original setup files are restored unchanged and the
v2.0 change (allowing a submission's video to be removed) is now a small
separate step. Verified on both a database that already had the earlier steps
applied and a brand-new one.

## v2.0 — Reel-style recorder + storage freed automatically on accept
- **Recorder redesigned**: the small circular preview is replaced by a large
  portrait (9:16) frame filling the screen width, with the sentence overlaid at
  the bottom and the timer on top — the short-video layout students already
  know, instead of a form field.
- **Accepting now deletes the recording.** When a teacher accepts, the video
  file is removed from storage immediately. The submission record, version
  history, status, score and the teacher's feedback are all kept, so reports
  are unaffected — only the playable file goes. The Accept button now warns
  about this first. This keeps a 398-student school inside a 10 GB plan, which
  roughly 2,000 recordings (~1.5 assignments) would otherwise fill.
- The `video` link on a submission is now optional (it is cleared when the file
  is deleted), and the review screen explains why an accepted video no longer
  plays.

## v1.9 — Uploads now work even when storage blocks the browser
Two changes, after uploads kept failing against a correctly-configured
Backblaze B2 bucket (`/storage-check` green, CORS set to all HTTPS origins):
- The browser now sends the recording as raw bytes instead of a Blob. A Blob
  makes the browser attach its own `Content-Type` header, which turns the
  upload into a "preflighted" request — and the simple CORS presets offered by
  storage dashboards reject those. Raw bytes keep it a plain request.
- New fallback: if the direct upload is still blocked, the app automatically
  re-sends the video to the school's own server (`/student-upload/via-server`),
  which writes it to storage itself — the same path `/storage-check` proves
  works. Slower and limited to ~4 MB by the hosting platform, so it is only
  used when the fast path fails. The student sees no difference.
Verified by blocking storage at the browser and confirming the recording still
reaches the teacher's review queue and plays back.

## v1.8 — Fixed: uploads refused by storage (CORS / Content-Type)
The signed upload link included a Content-Type, which forces the browser to
send a matching `Content-Type` header. The simple CORS presets offered by
storage dashboards — including Backblaze B2's web form, whose "all HTTPS
origins" preset does not permit that header — then refuse the upload before
any bytes are sent, showing as a failed upload at ~3%. Uploads are now signed
without a Content-Type and the browser sends no such header, so the built-in
presets work with no command-line tooling. The video's type is taken from the
key this server generated (already validated at the start of the upload),
so nothing is lost.

## v1.7 — Clearer upload errors + a storage self-check page for admins
- The student app now shows the *actual* reason an upload failed (e.g. storage
  rejected the key, CORS blocked it, the endpoint is wrong, timed out),
  instead of the catch-all "check your internet". Teachers can read the
  message and know what to fix without opening developer tools.
- New admin page: `/storage-check` (open while signed in to `/staff`). It
  verifies all 5 `S3_*` settings, then tries a one-line test write to the
  bucket and reports back — green if video uploads will work, red with a
  one-line explanation if not.

## v1.6 — Fixed: large imports (300+ students) could stop partway
A single request can only run for a limited time on Vercel, and the Students
import was sending the whole file in one request. With a few hundred rows,
it could be cut off mid-way — already visible as "130 added" then "Import
failed" on a 398-row file. The browser now sends the file in small pieces
(40 rows at a time) and keeps going until done, showing live progress.
Anything already saved is never lost, and choosing the same file again
always continues from where it left off rather than starting over or
duplicating students. Tested with 390 students across 13 classes: completed
in under 5 seconds, every one got an access code, and a repeat import
correctly found all 390 already added.

## v1.5 — Access codes (roll number alone is no longer enough to log in)
- Every student now also has a private 4-digit **access code**. Self-registration
  shows it once on screen; CSV import generates one per new student and lists
  them for the admin to download and hand out. A roll number by itself can no
  longer open another student's account or see their videos/feedback.
- New database column (`accessCode` on Students), added by migration
  `20261031_034818_add_access_code`; existing records are unaffected (blank
  until an admin sets one, same as any other field).
- An admin can view or reset a student's code any time in `/admin` → Students.

## v1.4 — Optional second lock on /admin
- New: an `ADMIN_GATE_KEY` environment variable, unset by default. When set,
  `/admin` and its API (`/api/*`) return "Not found" to everyone except a
  browser that has visited `/admin?key=<the value>` once (sets a 180-day
  cookie). `/staff` and the student app are unaffected.

## v1.3 — Roll-number login (no student list needed)
- Students log in with school + class + roll number (1–3 digits; "007" = "7").
  A new roll number asks once for the student's name and registers them.
- The school may still pre-fill classes from CSV (column **Roll Number**).
- Videos are stored in a private folder per student:
  `students/<branch>/<class>/roll-<n>-<id>/<assignment>/<sentence>/…`
- Login attempt limit raised to 60 per 10 minutes per network, so a whole
  class on the school Wi-Fi is not blocked.
- Trade-off accepted by the school: without a password or pre-filled list, a
  child could use a classmate's roll number. Teachers fix this in `/admin`.

## Verified before hand-over
TypeScript check clean; production build passes; migration applied to a real
PostgreSQL database; automated browser test (24 checks) passed: first-admin
creation, `/staff` login with the admin account, CSV import and re-import
without duplicates, publishing an assignment, student login and session
restore, recording with a camera, direct upload to S3-compatible storage,
re-record → "Replaced", teacher playback and acceptance, class report and
overview counts, and access checks (anonymous users get 403 on videos,
students and submissions; invalid assignments are rejected).

Not testable from the build environment: real phones (Android Chrome, iPhone
Safari), Backblaze B2 / Cloudflare R2 specifically (tested with an S3-compatible stand-in), and
the Play Store build. Test these during the closed-testing stage.
