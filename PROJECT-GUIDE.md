# Nagarik One: project guide

Give this file, both folders (GitHub files and this one) and your request to any developer or AI assistant. State as of 28 December 2026.

## The idea
One Nepal-government-style citizen services portal, usable on phone and laptop. Citizens use one link; each department has its own admin login and dashboard. Live: https://star-light77.github.io/nagarik-one/ (repository `Star-light77/nagarik-one`). It is a prototype, not yet officially approved.

## How it is built
- Plain HTML, CSS and JavaScript on GitHub Pages. No build step, no PHP.
- Supabase (PostgreSQL, Auth, Storage, row level security). `config.js` holds the Project URL and publishable key. Never put a secret key or password in any file.
- Shared files: `prefs.js` (header, Back to Home, Nepali/English dictionary, light/dark, popups, login check), `theme.css` (look), `auth-guard.js` (dashboard access by role), `roles.js` (sends each admin from `admin.html` to their dashboard).

## Home page order
Flood emergency banner, Notices, Public Voice, Education and Opportunity, Health, Place Finder, Emergency services. Citizen and official login sit in the top bar.

## Sections
| Section | Public page | Admin page | Role | Data |
|---|---|---|---|---|
| Notices | notices.html | admin.html | notices | `notices` |
| Public Voice | public-voice.html, public-voice.js, complaint-storage.js, ward.js | admin-dashboard.html, admin-review.html | publicvoice | `pv`, `pv_member`, bucket `pv` |
| Flood relief (Rasuwa, 26 Aug 2026) | flood.html | admin-flood.html | flood | `flood_materials` |
| Education and Opportunity | opportunity.html | admin-opportunity.html | opportunity | `opportunities`, `applications`, bucket `opportunity` |
| Health | health.html | admin-health.html | health | `health_hospitals`, `health_vaccines`, `health_history` |
| Place Finder | place-finder7.html, places.json | none | none | file |
| Emergency | emergency.html | none | none | written in page |

## What each section does
- **Notices:** numbered list, search, link to the original notice; admin publishes and deletes.
- **Public Voice:** choose a ward first (searchable dropdown, 1 to 32). Citizens are locked to their ward; admins can view any ward or all. Four tabs: complaints with photo or video, work progress and public review, priority poll, suggestions. Admin approves, updates progress, manages projects and polls, reviews reports, and can delete any item.
- **Flood:** button to the official fund portal (https://pmdrf.nchl.com.np/), material pledges and their status. No payments or donation records, on purpose.
- **Education and Opportunity:** two tabs, Volunteering (left) and Education and Scholarship (right). Login to apply. Admin sets Pending, Approved or Rejected, and can delete. Traffic volunteering is permanent. No scores or results.
- **Health:** hospital search and details, comparison, blood bank, vaccination schedule, emergency contacts, first aid; admin manages them and sees reports and history.

## Logins
- Citizens: email code the first time, then a password (`login.html`).
- Admins: created in Supabase (Authentication > Users), then one row in `admins`. One email, one dashboard.
- Email codes need custom SMTP (Gmail App password): host smtp.gmail.com, port 465. Put `{{ .Token }}` in the Confirm sign up and Magic link templates. Allow new sign-ups.

## Moving to another Supabase project
1. Run `database-setup.sql`, then edit and run `admins.sql`.
2. Set up Authentication as above.
3. Put the new URL and publishable key in `config.js`.

With the current project, run nothing. These files recreate the structure and starting content only. They do not copy users, passwords, applications, complaints, uploaded files, or anything added later from a dashboard. The SQL was test-run on a local PostgreSQL with stand-ins for Supabase features, not on a real Supabase project.

## How the owner likes it
- Professional, modern, Nepal-government look: navy and crimson, matching header and Back to Home on every page. Nothing childish or cramped; details on separate spaced lines.
- Simple and easy to understand. Works on phone first, and on laptop.
- Keep every existing function when merging new files. Read all supplied files fully, and merge them into few files.
- Reuse the same login, database and style. Keep file names so they can be replaced on GitHub.
- Changes must be visible on other devices.
- Nepali mode should translate everything.
- No "sample notice" banners and no browser "github.io says" popups.
- Give short, step-by-step instructions: which files to add, replace or delete, and what to run in Supabase.

## Mistakes made earlier, and fixes
- Left out volunteering listings (Chautari, college events) and the traffic drive, and mixed categories. Fixed. Check every listing in supplied files.
- Built plain or cramped layouts, and overlapping home cards. Redesigned.
- One admin account had access to everything. Now one role each.
- An admin got locked to a ward. Admins are no longer locked.
- Data saved only in the browser (Public Voice). Moved to Supabase.
- Nepali covered only some words, more than once. Check every page, including buttons, messages and database content.
- Wrongly blamed Chrome for an email shown on the login page; it was in the file. Check the code first.

## Still open
- Nepali is incomplete in parts of Public Voice, its dashboards, the flood dashboard, and for anything added later.
- The latest Public Voice and Health work needs testing on real devices.
- Confirm citizen email codes send without errors.
- Volunteer event places and times, hospital figures and some emergency numbers are demo or unverified data. Confirm before real use.
- Get official approval before presenting it as a government website.

## Added 2 January 2027
My Activity (`my-activity.html`), Nearest to me (Health, Place Finder), Share, A− / A+, app install and offline (`manifest.webmanifest`, `sw.js`, icons), complaint category with charts, 7-day overdue highlight, photo shrinking, page fade. Shared code is in `extras.js`. Hospital coordinates are in `health.html` (`COORDS`); new hospitals need adding there to get a distance.
