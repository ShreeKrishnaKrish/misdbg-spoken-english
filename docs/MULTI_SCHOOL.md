<!-- iYUKNAVA · Spoken English · Developed by Shree Krishna Krish -->
# Spoken English — more than one school

Spoken English is now part of **iYUKNAVA**. One copy of the app can serve many schools. Each school sees only its own students, teachers, assignments and recordings.

**For Manas nothing changes.** The same web address, the same student codes and the same teacher logins all work. Manas is the *default school*, and every existing record belongs to it.

## What changed

| | Before | Now |
|---|---|---|
| Schools | One (Manas) | A **Schools** list in /admin. Manas is the default school. |
| Branches | Laxmipur and BMP, fixed in the code | Set per school. Manas keeps Laxmipur and BMP. |
| Teacher accounts | Could also use the database API at `/api/*` and list, change or delete any record | Work **only** through the /staff screens. `/api/*` refuses them. |
| Deleting a student | Any admin or teacher | School admins only, and only in their own school |
| Playing a recording | Any teacher or admin | Only teachers and admins of the recording's own school |
| School of a record | — | Always taken from the person's account on the server. Anything the browser sends is ignored. |
| Plan | — | If the school's iYUKNAVA plan doesn't include Spoken English, students see "paused" and teachers get a read-only view. **Nothing is deleted.** |

## Settings (Vercel → Settings → Environment Variables)

| Name | Value | Needed? |
|---|---|---|
| `PLATFORM_ADMIN_EMAILS` | Your /admin email, e.g. `you@example.com` | Only to add schools |
| `PORTAL_URL` | `https://misdbgforms.vercel.app` | Only for the plan check |
| `PORTAL_SERVICE_KEY` | The same long random value as `PLATFORM_SERVICE_KEY` on the **portal's** Vercel project | Only for the plan check |

If you leave all three empty, the app behaves exactly as it does today.

## Going live (Windows Command Prompt)

1. **Back up the database first.** In Neon, open the Spoken English project and go to Branches → Create branch, named `before-multi-school`. It's a full copy you can go back to.
2. Push the code:
   ```
   cd C:\Users\PC\misdbg-spoken-english
   git add -A
   git commit -m "Multi-school Spoken English (iYUKNAVA)"
   git push
   ```
   Vercel runs `payload migrate` on deploy. That creates Manas as the default school and puts every existing record under it.
3. Check on your phone:
   - A student can log in with the same roll number and code.
   - A teacher's /staff page shows the same students, assignments and videos.

**Rollback:** in Vercel, go to Deployments → the previous deployment → Instant Rollback. The new columns stay in the database, unused, which is harmless. To undo them too, restore the Neon branch from step 1.

## Adding a second school (no code change)

1. Put your /admin email in `PLATFORM_ADMIN_EMAILS` and Redeploy.
2. In /admin, go to **iYUKNAVA platform → Schools → Create New**. Fill in:
   - **Name** and **Code**, e.g. `ABC`.
   - **Branches**: pick a code (`b1`, `b2`…) and give each one the name students will see, e.g. `Main`.
   - **iYUKNAVA portal school ID**: copy it from the portal's platform page.
3. Create that school's first admin in /admin → Admins, and choose the school in the sidebar.
4. That admin then creates their own teachers in **Staff Users**. They can only see their own school.
5. Students use the link `https://<your-site>/?school=ABC` once. The phone remembers it. Later you can give the school its own address under **Web addresses**.

Recordings of other schools are stored in their own folder (`schools/<code>/…`). Manas keeps the existing `students/…` folders.

## Plan check

When `PORTAL_URL` and `PORTAL_SERVICE_KEY` are set, the app asks the portal once a minute whether the school has **Spoken English** (`FEATURE_SPOKEN_ENGLISH`).

- Manas isn't linked to a portal school ID, so it is always allowed. Link it later if you want its plan to count.
- If the portal can't be reached, the last answer is used. If there is no last answer, the school is allowed. A network problem never locks a school out.
