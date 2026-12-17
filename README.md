# HCI101 Final Project – Peer Evaluation

Students rate each teammate (not themselves) on the 4 items of the Peer Evaluation Form, from 5 (excellent) to 1 (poor), plus each teammate's share of the work. A comment is required when they give a 1 or 2.

Submissions go to a Google Sheet. The **results page** averages each member's ratings from their teammates and sets criterion 12:

| Teammates' average (rounded to 1 decimal) | Points |
|---|---|
| 4.5 or higher | 10 |
| 3.5 to 4.4 | 8 |
| 2.5 to 3.4 | 6 |
| below 2.5 | 4 |

## Files

| File | For | What it does |
|---|---|---|
| `index.html` | Students | The evaluation form (works well on phones) |
| `results.html` | Instructor | Averages, points, who has not submitted, comments, CSV downloads, access-code slips |
| `google-apps-script/Code.gs` | Google Sheet | Stores submissions, checks access codes, writes a **Summary** tab |
| `style.css` | Both pages | Shared styles |

## Setup (about 10 minutes)

1. Create a new Google Sheet, for example "HCI101 Peer Evaluation".
2. Open **Extensions → Apps Script**. Delete the sample code and paste in everything from `google-apps-script/Code.gs`.
3. In the Apps Script editor (not in this repository), change:
   - `READ_KEY = 'CHANGE-ME'` to a password only you know (for the results page).
   - `CODE_SECRET = 'CHANGE-ME-TOO'` to any long random text. Student access codes are made from it, so do not change it after you hand out the slips.

   Save the project.
4. **Deploy → New deployment →** type **Web app**. Execute as **Me**, Who has access **Anyone**. Click **Deploy**, allow access, and copy the **Web app URL** (ends in `/exec`).
5. Paste the URL into `const API_URL = '';` near the top of **both** `index.html` and `results.html`.
6. Publish the folder, for example with GitHub Pages (repository → Settings → Pages → deploy from the main branch). Students open `…/index.html`, and you open `…/results.html`.
7. Open `results.html`, enter the URL and read key, and click **Load results**. Then click **Print access-code slips**: one slip per student with their name, 6-character code, and the form link. Cut them and hand them out.

## On presentation day

- Give each student their slip. They choose their team, then their name, type the code, and rate their teammates.
- Watch `results.html` (tick **Refresh every 30 seconds**). It lists who has not submitted yet.
- A student can submit again. The newest submission replaces the earlier one.
- To close the form, set `ACCEPTING = false` in Code.gs, then **Deploy → Manage deployments → Edit → New version**. The URL stays the same.

## Getting the scores into the Scoring System

In the Scoring System's **Settings**, enter the same web-app URL and read key, then click **Load peer results**. Criterion 12 then fills in for all 26 students.

Without a connection: on `results.html`, click **Download ratings CSV**, then in the Scoring System use **Settings → Import peer CSV**.

## Notes

- **Privacy:** the ratings and comments are readable only with the read key. The class list (team and student names) is readable by anyone who has the web-app URL, because the form needs it to show the name buttons.
- **Access codes:** codes stop students from submitting as someone else. To turn them off, set `REQUIRE_CODES = false`.
- **If you edit Code.gs later**, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.
- **Roster:** the team list lives in `Code.gs` (`TEAMS`). It must match the names in the Scoring System's `js/data.js`.
