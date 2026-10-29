# Setup Guide (after deployment)

Deploying for the first time? Follow **[DEPLOY_VERCEL_GITHUB.md](DEPLOY_VERCEL_GITHUB.md)** first.

## Accounts

| Account type | Created where | Can use |
| --- | --- | --- |
| **Admin** (director / IT) | First one: `/admin` "Create first user". More: `/admin` → School access → Admins → Create New | `/admin` and `/staff` |
| **Teacher** (staff user) | `/admin` → School access → Staff Users → Create New | `/staff` only |
| **Student** | Registers on first login (school + class + roll number + name). Optional: pre-fill from CSV at `/staff` → Students | Student app `/` (no password: branch + class + roll number) |

Give every teacher their own account, so reviews show who gave the feedback.
To block a teacher, untick **Active** on their Staff User record.

### Forgot a password?
- Teacher: an admin opens `/admin` → Staff Users → the teacher → **Change password**.
- Admin: another admin resets it the same way under **Admins**. If you are the
  only admin, click **Forgot password** on `/admin/login`. No email service is
  set up, so the reset email is written to the server log instead: open
  Vercel → Project → **Logs**, find the message, and open the reset link.
  Create **two** admin accounts so this is rarely needed.

## Managing students

- **Self-registration (default):** the first time a roll number is used in a
  class, the student types their name and is added automatically.
- **Wrong name or roll number:** `/admin` → Students → open the student → fix it.
  If a child registered someone else's roll number, correct the roll number on
  the wrong record so the real student can log in.
- **Optional bulk add / promotion:** `/staff` → **Students** → CSV with Name,
  Roll Number, Branch, Class. Pre-filled students cannot be taken by someone else.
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
