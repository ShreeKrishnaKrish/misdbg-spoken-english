# MIS Spoken English — Android (Google Play)

The student app is a Progressive Web App packaged for Android as a **Trusted Web
Activity (TWA)**. The Play Store app opens the website full-screen, so every
update pushed to GitHub (and deployed by Vercel) reaches students instantly —
no new Play Store release needed.

Full step-by-step instructions: **[../docs/DEPLOY_VERCEL_GITHUB.md](../docs/DEPLOY_VERCEL_GITHUB.md)**, Steps 6–8.

| App | Address | Where it runs |
| --- | --- | --- |
| Student app | `https://<your-domain>/` | Play Store app and any mobile browser |
| Teacher dashboard | `https://<your-domain>/staff` | Computer / tablet browser |
| Backend (student records) | `https://<your-domain>/admin` | Computer browser, admins only |
| Privacy policy | `https://<your-domain>/privacy` | Paste into Play Console |

## Build options

**Option A — PWABuilder (easiest, nothing to install).** pwabuilder.com →
enter the site address → Package for stores → Android. Package ID
`com.manasinternationalschool.misspokenenglish`.

**Option B — Bubblewrap CLI** (needs Node.js; it downloads JDK + Android SDK):
replace `REPLACE-WITH-YOUR-PUBLISHED-DOMAIN` in `twa-manifest.json`, then

```sh
npx @bubblewrap/cli init --manifest https://<domain>/manifest.webmanifest
npx @bubblewrap/cli build
```

Either way, **keep the signing key and passwords safe forever** and never commit
them (the `.gitignore` blocks `*.keystore`, `*.jks`, `*.aab`, `*.apk`).

## Removing the browser bar (Digital Asset Links)
Set the Vercel variable `ANDROID_CERT_SHA256` to the SHA-256 fingerprint(s)
from Play Console → Test and release → App integrity → App signing (app
signing key, plus upload key; comma separated). Redeploy and check
`https://<domain>/.well-known/assetlinks.json`.

## Play Console checklist
- **Category:** Education. **Contains ads:** No.
- **Store assets:** `store-assets/play-icon-512.png` (icon),
  `store-assets/feature-graphic-1024x500.png` (feature graphic), ≥ 2 phone screenshots.
- **Privacy policy URL:** `https://<domain>/privacy`.
- **Target audience:** includes children → follow the **Families policy**
  (no ads, no third-party analytics SDKs — this app has none).
- **Data safety:**
  - Collected: name and student ID (from school records); photos and videos
    (practice recordings); audio (in the recordings).
  - Purpose: app functionality. Not shared with third parties. Not sold.
  - Encrypted in transit: Yes. Deletion: users can request it through the school.
  - Service providers used to host data (not "sharing" under Play's definition):
    Vercel (hosting), Neon (database), Backblaze B2 (video storage).
- **Permissions:** camera and microphone are requested only when a student taps record.
- **App access:** give Google a test login: Laxmipur, Class 6, roll number `999`, name "Test Student".

## Store listing text
- **Short description:** Spoken English practice for Manas International School students.
- **Full description:** MIS Spoken English helps students of Manas International
  School, Darbhanga practise speaking English. Students sign in with their
  school details, see the sentences their teacher publishes, listen to each
  sentence, record a short selfie video, and get feedback from their teacher.
  Videos are private to the student and the school. No ads.
