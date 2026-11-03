# Setup Guide (after deployment)

Deploying for the first time? Follow **[DEPLOY_VERCEL_GITHUB.md](DEPLOY_VERCEL_GITHUB.md)** first.

## Accounts

| Account type | Created where | Can use |
| --- | --- | --- |
| **Admin** (director / IT) | First one: `/admin` "Create first user". More: `/admin` → School access → Admins → Create New | `/admin` and `/staff` |
| **Teacher** (staff user) | `/admin` → School access → Staff Users → Create New | `/staff` only |
| **Student** | Registers on first login (school + class + roll number + name), given a 4-digit access code on screen. Optional: pre-fill from CSV at `/staff` → Students | Student app `/` (branch + class + roll number + access code) |

Give every teacher their own account, so reviews show who gave the feedback.
To block a teacher, untick **Active** on their Staff User record.

### Forgot a password?
- Teacher: an admin opens `/admin` → Staff Users → the teacher → **Change password**.
- Admin: another admin resets it the same way under **Admins**. If you are the
  only admin, click **Forgot password** on `/admin/login`. No email service is
  set up, so the reset email is written to the server log instead: open
  Vercel → Project → **Logs**, find the message, and open the reset link.
  Create **two** admin accounts so this is rarely needed.

## Admin gate (optional second lock on /admin)

`/admin` already needs an email and password. This adds a second, outer lock so
the sign-in screen itself can't be found by a stranger or a scanning bot.

1. Generate a value the same way as `PAYLOAD_SECRET` (PowerShell:
   `[Convert]::ToBase64String((1..48|%{Get-Random -Max 256}))`, or any long
   random text).
2. In Vercel → Settings → Environment Variables, add `ADMIN_GATE_KEY` with
   that value, for Production and Preview. Redeploy.
3. Visit `https://<your-domain>/admin?key=<that value>` **once**, in the
   browser you'll use to manage the school (works on a phone too). It sets a
   private cookie for 180 days and sends you to the normal `/admin` sign-in
   screen with the key removed from the address bar.
4. After that, open `/admin` normally — no key needed, until the cookie
   expires or you clear your browser's cookies, then repeat step 3.
5. Only share that full link, never written out as "key=...", with other
   admins over a private channel (not public chat groups). It does not
   replace each admin's own password — it only hides the door.
6. To turn this off, delete `ADMIN_GATE_KEY` in Vercel and Redeploy.

This does not affect `/staff` or the student app — they open normally for
everyone, as before.

## Managing students

- **Self-registration (default):** the first time a roll number is used in a
  class, the student types their name, is added automatically, and is shown a
  4-digit access code once. They need their roll number **and** that code
  together every later login — a roll number alone is not enough.
- **Forgotten access code:** `/admin` → Students → open the student → read or
  change the **Access code** field, and tell the student privately (not to the
  whole class).
- **Wrong name or roll number:** fix it the same way, in `/admin` → Students.
- **Optional bulk add / promotion:** `/staff` → **Students** → CSV with Name,
  Roll Number, Branch, Class. Every student added this way also gets an
  access code automatically, shown in the import result with a button to
  download and print them — give each student theirs privately.
- **New academic year:** roll numbers usually change, so update classes and
  roll numbers (CSV re-import, or edit in `/admin`) before students log in.
- **Student left:** untick **Active** (keeps their history) rather than deleting.
- A roll number belongs to one student per branch and class.

## Environment variables (Vercel → Settings → Environment Variables)

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` / `DATABASE_URI` | PostgreSQL connection (set by the Neon integration) |
| `PAYLOAD_SECRET` | Signs logins. Never change after launch |
| `NEXT_PUBLIC_SITE_URL` | Final https address, no trailing slash |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Private video storage (Backblaze B2 or Cloudflare R2) |
| `ANDROID_CERT_SHA256` | Play Store signing fingerprints (removes the browser bar) |
| `ANDROID_PACKAGE_NAME` | Only if the package ID changes |

After changing any variable, **Redeploy** for it to take effect.

## Data and privacy summary
- Videos are stored in a private bucket. They play only for the student who
  recorded them, signed-in teachers and admins, through links that expire after 10 minutes.
- Students only see their own assignments, videos and feedback.
- A student stays signed in on their device for 30 days unless they log out.
- No ads, no public profiles, no chat between students.
- The camera turns on only when the student opens the recorder.
- Deleting a video record in `/admin` also deletes the video file.
