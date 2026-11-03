# Troubleshooting

| Problem | Fix |
| --- | --- |
| Student forgot their access code | Admin: `/admin` → Students → open the student → read, or type a new, **Access code**. Tell the student privately, not in front of the class |
| Student sees someone else's name | Another child registered that roll number before them. Admin: `/admin` → Students → open that record → correct its roll number (or name). Then the real student logs in again |
| Student typed the wrong name at first login | Admin: `/admin` → Students → open the student → fix the name |
| "No access code is set for this account yet" | A record from before this feature, or one added without the usual flow. Admin: `/admin` → Students → open the student → set a 4-digit **Access code**, then tell the student |
| Logs in, then returns to the login screen | Open the app in its own browser tab or the installed app, not inside another page. Allow cookies for the site |
| "Too many attempts" | Wait 10 minutes and try again |
| Camera does not open | Allow camera and microphone permissions for the app or browser, then reopen it. Close other apps using the camera |
| Upload stuck or failed | Check the internet connection and tap Submit again. If it fails for every student, check the storage CORS rules include the site address (DEPLOY guide, Step 2/6) |
| Any upload fails | Admin: open `/storage-check` while signed in to `/staff`. It names which setting is wrong (missing key, bad endpoint, wrong bucket, etc.) in one line |
| `/storage-check` says "Malformed Access Key Id" | The two storage values are swapped. `S3_ACCESS_KEY_ID` must be the **keyID** (25 chars); `S3_SECRET_ACCESS_KEY` must be the **applicationKey** (31 chars, starts with `K`). Fix, then Redeploy |
| `/storage-check` is green but students still see "Storage refused the upload" | Bucket CORS: set it to share with **all HTTPS origins**, applied to **Both** APIs, then wait a minute. From v1.9 the app falls back to uploading through the school server automatically, so recordings still get through |
| "The recording is too large to send" | The fallback route is in use (direct storage upload is blocked) and the file exceeds ~4 MB. Ask students for shorter clips, or fix the bucket CORS so the fast path works again |
| "Video storage is not set up yet" | The `S3_*` variables are missing in Vercel. Add them and Redeploy. Re-check with `/storage-check` |
| Teacher sees "Video unavailable" or a video will not play | Check the `S3_*` variables and that the storage key has Read & Write on the bucket |
| Cannot re-record a sentence | The teacher has already accepted it, so it is complete |
| Assignment not showing | It may still be a draft, closed, or set for a different class. Check under Assignments in `/staff` |
| No notification | Notifications appear inside the app when it is opened. Pull down or reopen the app |
| Admin password forgotten | See [SETUP.md](SETUP.md#forgot-a-password) |
| `/admin` shows "Not found" | You've set `ADMIN_GATE_KEY` — visit `/admin?key=<the value>` once in that browser first (see SETUP.md) |
| Website shows an error after deploy | Vercel → Deployments → open the build log. Most often a missing `PAYLOAD_SECRET` or database variable |
| Play Store app shows a browser bar | Set `ANDROID_CERT_SHA256` in Vercel and Redeploy (DEPLOY guide, Step 8) |
