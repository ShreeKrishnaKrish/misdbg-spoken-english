# Admin Dashboard Guide

Open `https://<your-domain>/staff` on a computer or tablet and sign in with
your teacher account or the admin account.

The left menu has five sections.

## Overview

- Summary cards: **Active students, Published, Videos submitted, Awaiting
  review, Accepted, Re-record**.
- **Latest submissions:** the most recent videos, with student, branch and class.
- These counts show practice completed, not English ability.

## Assignments — create sentence practice

1. Enter a **Title** (for example "Classroom Greetings") and an optional
   **Week label**.
2. Set a **Deadline**.
3. Choose the **Branches** (Laxmipur, BMP or both) and the **Classes**.
4. Type the **Sentences**, one per box. Click **+ Add sentence** to add more.
5. Click **Save draft** to finish later, or **Publish** to send it now.
   When you publish, students get a notification inside the app.

Each assignment in the list has these buttons:

| Button | Effect |
| --- | --- |
| **Publish** | Students in the selected branches and classes can see it |
| **Close** | Students can no longer submit; existing videos stay |
| **Delete** | Permanently removes the assignment (asks for confirmation) |

## Video Review — watch and give feedback

1. Open a submitted video. The sentence and student name appear beside it.
2. Choose one:
   - **Accept:** the student sees a green "Accepted" badge.
   - **Re-record:** write short, kind feedback (for example "Please speak a
     little more slowly"). The student is notified and can record again.
3. Once accepted, a video cannot be replaced, and the video file is deleted to free storage space. The student's progress, your feedback and all reports are kept.
4. If a student records again before you review, the older video is marked
   **Replaced** and leaves the queue, so you always review the newest one.

## Submissions — class report, ranking and assembly list

1. Choose the **Branch**, **Class** and **Assignment**.
2. The table shows each student's **Rank, Videos, Score, Status and Missing
   sentences**.
3. Score: **10 points** for each sentence with a video, **+5** when you accept it.
   The top three get gold, silver and bronze medals.
4. **Assembly:** tick students who will speak at morning assembly, or click
   **Add all missing to assembly**.
5. The **Assembly speaking list** shows everyone selected. Click **Print list**
   for a paper copy.

## Students

Students register themselves: on first login they choose school and class,
type their roll number and their name, and are shown a 4-digit **access
code** once on screen. They need their roll number **and** that code
together every later login, so a classmate who only knows the roll number
cannot open their account. If a student forgets their code, open `/admin` →
Students → their record → read or reset the **Access code** field, and tell
them privately. Fix a wrong name or roll number there too.

Optional — pre-fill a class from Excel:

1. Prepare an Excel sheet with **Name, Roll Number, Branch, Class**
   (optional **Active** column: "No" switches a student off).
2. Save it as **CSV** and click **Choose CSV file**. **Download template**
   gives an example file.
3. For a large file, it shows progress ("Importing… 120 of 398 checked so far") and keeps
   going on its own in small pieces — no need to wait on one screen without feedback.
   The result shows how many were added, updated or unchanged, and lists any rows
   that were skipped with the reason. If your connection drops partway, choosing
   the same file again continues from where it left off; nothing already saved is lost
   or duplicated.
4. After promotions, import the new list again — existing students are moved
   to their new class, not duplicated.

## Checking the app is healthy

- `/storage-check` — are video uploads working, and how much storage is used.
- `/security-check` — a plain-language security audit of the live site.

Open either while signed in at `/staff`.

## Weekly routine (suggested)

| Day | Task |
| --- | --- |
| Monday | Publish the week's sentences for each class |
| Tue–Thu | Review videos daily (10–15 minutes) |
| Friday | Check Submissions, then print the assembly list |
| Saturday | Close the week's assignment |

## Good practice

- Keep sentences short and age-appropriate. 3–5 sentences per assignment
  works well.
- Give encouraging feedback. Children and parents read it.
- Always **Sign out** on shared computers.
