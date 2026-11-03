# Deploy MIS Spoken English: GitHub → Vercel → Play Store

This guide takes the app from this folder to a live website and then to Google Play.
Follow the steps in order. Budget about **2 hours** the first time.

You will create four free accounts. Use the **school's** email (for example
`it@yourschooldomain`), not a personal one, and turn on two-factor login for each.

| Service | What it does | Cost to start |
| --- | --- | --- |
| GitHub | Stores the code | Free |
| Vercel | Runs the website | Free (Hobby) — see the note in Step 4 |
| Neon (added from inside Vercel) | Database: students, assignments, reviews | Free (0.5 GB) |
| Backblaze B2 | Private storage for students' videos | Free up to 10 GB, no card |

---

## Step 1 — Put the code on GitHub

1. Install **Git** (git-scm.com) and **Node.js 24** (nodejs.org) on your computer.
2. On github.com click **New repository**. Name: `mis-spoken-english`.
   Choose **Private**. Do **not** tick "Add a README". Click **Create**.
3. Unzip this project, open a terminal in the folder and run:

```bash
git init
git add .
git commit -m "MIS Spoken English v1.1 (standalone)"
git branch -M main
git remote add origin https://github.com/<your-github-name>/mis-spoken-english.git
git push -u origin main
```

4. Before pushing, check that no secrets are included:
   `git ls-files | grep -E "\.env$|keystore|\.jks|\.csv"` must print nothing.
   (The `.gitignore` already blocks these.)

> Never upload `.env`, student CSV files, or Android signing keys to GitHub.

---

## Step 2 — Create private video storage (Backblaze B2, no card needed)

1. Go to **backblaze.com → Sign Up → B2 Cloud Storage**. Use the school email.
   Choose the region **EU Central** (closest to India of the options; it cannot be
   changed later). Verify the email Backblaze sends you.
2. Left menu **Buckets → Create a Bucket**:
   - Name: something unique, e.g. `mis-english-videos-2026`
   - Files in Bucket: **Private**
   - Default Encryption: **Enable**. Object Lock: **Disable**. → **Create a Bucket**
3. On the new bucket, copy the **Endpoint**, e.g. `s3.eu-central-003.backblazeb2.com`.
4. Click **Lifecycle Settings** → **Keep only the last version of the file** → Update.
   (Otherwise deleted videos are kept as hidden old versions and still use space.)
5. Click **CORS Rules** → **Share everything in this bucket with all HTTPS
   origins** → apply to **Both** APIs → **Update CORS Rules**. (The bucket stays
   Private; this only controls which pages may *attempt* an upload. Files are
   still readable only through the short-lived signed links the app issues.)
6. Left menu **Application Keys → Add a New Application Key**:
   - Name: `mis-app`; Allow access to Bucket: your bucket only
   - Type of Access: **Read and Write** → **Create New Key**
7. Copy the two values now (the second is shown only once):
   - **keyID** → `S3_ACCESS_KEY_ID`
   - **applicationKey** → `S3_SECRET_ACCESS_KEY`

Your storage settings for Step 4:

| Name | Value |
| --- | --- |
| `S3_BUCKET` | the bucket name |
| `S3_ENDPOINT` | `https://` + the endpoint, e.g. `https://s3.eu-central-003.backblazeb2.com` |
| `S3_REGION` | `auto` (the app reads the region from the endpoint) |
| `S3_ACCESS_KEY_ID` | keyID |
| `S3_SECRET_ACCESS_KEY` | applicationKey |

**Free limits without a card:** 10 GB of storage, plus a daily limit on file
operations (each video upload check and each video play counts). A 30-second
recording is about 3–4 MB, so 10 GB holds roughly 2,500–3,000 videos. That is
plenty for a pilot with a few classes. For the whole school, delete old videos
each term (a Lifecycle rule can do this) or add a card later — about US $6 per
TB per month after the free 10 GB. If Backblaze shows a "cap reached" warning,
uploads and playback stop until the next day.

**Using Cloudflare R2 instead** (needs a card, also 10 GB free): create a
private bucket, set its CORS policy to allow `PUT`, `GET`, `HEAD` with header
`Content-Type` from your site address, create an API token with Object Read &
Write, and use `S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com`.

---

## Step 3 — Create the Vercel project and database

1. Sign up at **vercel.com** with **Continue with GitHub**.
2. **Add New → Project** → import `mis-spoken-english`. Vercel detects Next.js.
   **Do not click Deploy yet** — first open **Environment Variables** (next step).
   If you already clicked Deploy, the first build fails; that is fine, continue.
3. In the project go to **Storage → Create Database → Neon (Serverless Postgres)**.
   Region: **Singapore (ap-southeast-1)** — closest to Bihar. Connect it to the
   project. This automatically adds `DATABASE_URL`.

---

## Step 4 — Add the settings (environment variables)

Project → **Settings → Environment Variables**. Add each one for
**Production** (and Preview, if you use preview links):

| Name | Value |
| --- | --- |
| `PAYLOAD_SECRET` | A long random string. Generate one: `openssl rand -base64 48` (or any password generator, 48+ characters). **Never change it after launch** — everyone would be signed out. |
| `NEXT_PUBLIC_SITE_URL` | `https://mis-spoken-english.vercel.app` for now (your final domain later) |
| `S3_BUCKET` | from Step 2 |
| `S3_REGION` | `auto` |
| `S3_ENDPOINT` | from Step 2 |
| `S3_ACCESS_KEY_ID` | from Step 2 |
| `S3_SECRET_ACCESS_KEY` | from Step 2 |
| `ANDROID_CERT_SHA256` | leave empty until Step 8 |

`DATABASE_URL` was added by Neon. (The app also accepts `DATABASE_URI`.)

Now go to **Deployments → Redeploy**. The build runs the database setup
(`payload migrate`) and then builds the site — about 3–5 minutes.

> **Plan note:** Vercel's free Hobby plan is meant for non-commercial use. A
> school app may need the Pro plan (about US $20/month) under Vercel's terms.
> Check vercel.com/legal before launch and decide which plan fits.

The project's `vercel.json` sets the server region to Singapore (`sin1`) so the
website sits next to the database.

---

## Step 5 — First sign-in and student list

1. Open `https://<your-site>/admin`. You see **Create first user**. Enter the
   school admin email and a strong password. This is the main admin account.
2. Open `https://<your-site>/staff` and sign in with the **same** email and password.
3. Students register themselves on first login (school + class + roll number +
   name) and are shown a 4-digit access code once, which they need together
   with their roll number every later login. Importing a class list is
   optional (see below); either way, every student ends up with their own code.
4. Teachers: in `/admin` → **School access → Staff Users → Create New** give
   each teacher their own email and password. Teachers can use `/staff`
   but cannot open `/admin`.
5. Create a small test assignment for one class, then sign in as a test
   student on a phone, record, submit, and review it in `/staff`.

### Optional: pre-fill a class list
Not required. Pre-filling means students only type their roll number, and no
child can register someone else's roll number first.

- Use the school's Excel roster with the columns **Name, Roll Number, Branch,
  Class**, then **File → Save As → CSV**, and import it at `/staff` → **Students**.
- Branch must be `Laxmipur` or `BMP`. Class can be `Class 6`, `6`, `VI`,
  `Nursery`, `LKG` or `UKG`. Access codes are generated automatically and
  shown in the import result for you to download and hand out privately —
  there is no Access Code column to fill in.
- Importing the same file again later updates classes (promotions) instead of
  creating duplicates. Rows with problems are listed so you can fix them.

Delete the CSV from your computer's Downloads afterwards — it contains
children's data.

---

## Step 6 — Your own domain (recommended before the Play Store)

The Play Store app is tied to one web address, so choose the final address
**before** publishing it — for example `english.yourschooldomain`.

1. Vercel → Project → **Settings → Domains → Add** → type the address.
2. Vercel shows a DNS record (usually a **CNAME** to `cname.vercel-dns.com`).
   Add it where the school domain is managed (GoDaddy, Hostinger, Google
   Domains…). It works within minutes to a few hours.
3. Update `NEXT_PUBLIC_SITE_URL` to the new address and **Redeploy**.
4. Update the Backblaze **CORS Rules** to the new address.

---

## Step 7 — Build the Android app (no Android Studio needed)

The Play Store app is a **Trusted Web Activity**: a thin Android shell that
opens your website full-screen. Every website update reaches the app instantly,
without a new Play Store release.

1. Check `https://<your-domain>/manifest.webmanifest` opens.
2. Go to **pwabuilder.com**, enter `https://<your-domain>/`, click **Start**.
3. **Package for stores → Android → Generate package**, with:
   - Package ID: `com.manasinternationalschool.misspokenenglish`
   - App name: `MIS Spoken English` — Launcher name: `MIS English`
   - Version: `1.0.0`, version code `1`
   - Signing key: **Create new**
4. Download the zip. It contains the `.aab` (what you upload), a `.apk` (for
   testing on a phone), the **signing key** and its passwords.

> **Keep the signing key file and passwords forever** (school password manager
> plus an offline copy). Without them you can never update the app.

---

## Step 8 — Publish on Google Play

1. Create a **Google Play Console** developer account (one-time US $25).
   - An **Organisation** account (needs the school's D-U-N-S number) is
     recommended for a school.
   - A new **Personal** account must first run a **closed test with at least
     12 testers for 14 days** before it can publish publicly — teachers and
     parents can be the testers.
2. **Create app** → name `MIS Spoken English`, App, Free.
3. **Test and release → Testing → Closed testing** (or Internal testing first)
   → create a release → upload the `.aab`.
4. **Remove the browser address bar:** Play Console → **Test and release →
   App integrity → App signing** → copy the **SHA-256 certificate fingerprint**
   of the *App signing key*. Also copy the *Upload key* fingerprint.
   In Vercel set `ANDROID_CERT_SHA256` to both, separated by a comma, then
   Redeploy. Check `https://<your-domain>/.well-known/assetlinks.json` shows them.
5. Store listing: icon `android/store-assets/play-icon-512.png`, feature graphic
   `android/store-assets/feature-graphic-1024x500.png`, at least 2 phone
   screenshots, texts in `android/README.md`.
6. **App content** section:
   - Privacy policy: `https://<your-domain>/privacy`
   - Ads: **No**
   - **Target audience:** includes under-13s → the app must follow Google
     Play's **Families policy** (no ads, no third-party analytics — this app
     has none).
   - **Data safety:** see `android/README.md`.
   - **App access:** sign-in is required, so give Google a **test student**
     (branch, class, roll number, access code) — e.g. tell Google to register
     with Laxmipur, Class 6, roll number `999` and the name "Test Student" on
     first login, and to use the access code the app then shows on screen.
7. When testing is done, **Promote release → Production**. Google's review
   usually takes a few days.

---

## Updating the app later

- **Website / app changes:** commit and push to GitHub `main`. Vercel
  deploys automatically, and the Play Store app shows the change at once.
- **Database changes** (new fields in `src/collections`): run
  `pnpm migrate:create <name>` locally against a test database, commit the
  new file in `src/migrations`, push. The build applies it.
- **New Play Store release** is only needed if the domain, app name or icon
  changes.

## Running it on your own computer (optional)

```bash
cp .env.example .env      # fill in a local or Neon test database + R2 keys
pnpm install
pnpm migrate
pnpm dev                  # http://localhost:3000
```
