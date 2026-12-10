# BGH Platform (website)

Internal website for BGH Agency, opened in any browser from a link, on a phone or a computer. Nothing to install. It replaces bghplatform.netlify.app. One login opens several separate tools:

| Page | Tool | What it does |
|---|---|---|
| `index.html` | Home | Shows the tools, with a key number for each. |
| `earnings.html` | **Editor earnings** | Each person logs finished videos with a price. The admin records a payment as an amount, and it is subtracted from what is owed. Nothing is deleted to settle a payment. Tabs: Overview (team balances, or "My account") · **Pay** · Videos · Payments. On the Pay page the admin picks a person and types the amount (e.g. 5 000 DA). Before saving, the page shows how the amount covers that person's videos one by one, oldest first: fully paid, partly paid with the rest shown, or waiting. Every video then shows "Paid" or "X left", and every payment lists the videos it covered. |
| `manage.html` | **Production management** | The Notion "Video editing fulfillment" setup, rebuilt with hand-offs. Statuses: To film → Ready to edit → Editing → Internal review ⇄ Editor revision → Client review → Ready to post → Posted. Views: **With me** (cards for the videos you hold now, sorted by late / this week / later, with the hand-off button on each card; planners also see what is late in the team) · Status board · Main editing table (grouped by status, with a step strip on top that shows each step, who does it and how many videos are there; tap a step to filter) · Revision table · Status board (drag and drop) · Editing calendar · All videos (sortable) · Dashboard. Fields: name, client, editor, filmmaker, SMM, raw footage link, content URL (f.io), format, edit style, shoot date, editing deadline, post date, brief, plus comments and history. |
| `team.html` | Team & clients | Access requests: each new person signs up with their name, job and password, and the CEO accepts (job can be changed) or refuses. Members list. Planners manage the client list. |

**Deadline at each hand-off:** whoever passes the video on writes the deadline for the next step. Cards, the calendar and "with me" all use that date, and the history keeps it.

**References:** anyone can attach links (Drive, Instagram, YouTube, TikTok, f.io…) or upload a video, image or PDF (max 50 MB, the Supabase free limit). They can do it when creating a video, when handing it off, or from the video window. References appear as chips on the board card, and uploaded videos play inside the website. Files go to a private Supabase Storage bucket (`refs`) and open through links that expire after one hour.

**Editor progress:** on each video in editing, the editor presses "Where am I?" and records the date he started, how far he is (0–100 %) and a short note (e.g. "edit done up to 1:20, captions left"). The bar appears on cards, the board and the table, and each update is added to the video history. The start date fills itself when editing starts, and sending to review sets 100 %.

**Notifications:** a bell in the header on every page. Whoever receives a video (hand-off, new video, change request, posted) gets a notification with the sender, the note and the deadline, and a click opens the video. The database writes them (trigger on video_events and videos), so nobody can skip them. While the website is open in the background, the browser can also show a system notification.

**Hand-off:** each person presses one button when their step is done, and the video moves to the next person. A request for changes needs a note and increases the revision count. When an editor sends a video for review, they can add its price to their earnings in the same step.

**Roles** (enforced in the database by `supabase/schema.sql`):
- admin: everything.
- manager: moves any video, edits videos.
- ceo: internal and client review, posting, sees all money.
- smm: creates videos, client review, posting.
- filmmaker: marks a video as filmed.
- editor: starts, delivers and fixes their own videos, and edits only the two links.
- Only the admin records payments and approves earnings.

**Languages:** Arabic (RTL), French and English.

## Stack
- Static HTML/CSS/JS (ES modules), no build step.
- Supabase free plan (Postgres + Auth + Realtime).
- Hosting: GitHub Pages under the `bghagency` account.

## Run locally
`node .claude/portfolio-serve.js bgh-platform 4177`, run from the project root, then open http://localhost:4177.
While `js/config.js` is empty, the website runs in **demo mode**: the same sign-in / sign-up screen, with accounts kept in your browser. Seeded test accounts use `<first name>@bgh.test` (aymen, mohamed, sara, lina, yacine, imad, walid, rayan) with the test password `DEMO_PW` from `js/api.js`. Rayan is a pending request, so you can test accept/refuse.

## Connect the real database (one time)
1. Create a free project at supabase.com. The user creates the account and types the password.
2. SQL Editor → paste `supabase/schema.sql` → Run.
3. Authentication → Sign In / Providers → Email: optionally turn off "Confirm email" so sign-ups are instant.
4. Authentication → URL Configuration: set the Site URL to the hosted address.
5. Project Settings → API: copy the Project URL and the anon public key into `js/config.js`.
6. The first account to sign up becomes the CEO (admin). Everyone after that signs up with their own name, picks their job and sets their own password. They wait until the CEO accepts them (the job can be changed) or refuses them on the Team page.

Supabase pauses free projects after 7 days with no activity. Daily use keeps the project awake. A paused project can be restored from the dashboard.
