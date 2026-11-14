# Planner & Productivity Analyser

A browser-based website for planning tasks, recording daily activity, setting personal targets and reviewing weekly progress. It is built with HTML, CSS and vanilla JavaScript. Supabase provides authentication and database access.

## Features

- Email registration, sign-in and sign-out through Supabase Auth
- Task creation, editing, completion, search, filtering and deletion
- Calendar view of task deadlines and completion status
- Daily records for study, sleep, physical activity, mental activity, screen time and distractions
- Editable daily targets and routine preferences
- Configurable focus and break timer with recorded focus sessions
- Daily dashboard and seven-day summaries with Chart.js
- Privacy Notice and Terms of Use pages
- Responsive layout for desktop, tablet and mobile browsers

## Technology

- HTML5 and CSS3
- Vanilla JavaScript
- Supabase JavaScript client and Supabase Auth
- Supabase PostgreSQL with Row Level Security (RLS)
- Chart.js
- Visual Studio Code and Live Server for local development

The profile photo is stored in the current browser on the current device; it is not uploaded to Supabase. Username changes are saved to Supabase Auth user metadata. The calendar reads task deadlines and notes from the `tasks` table.

This is a client-rendered website. It does not include a custom Node.js or Python server. Supabase hosts the authentication service and database API.

## Project structure

```text
Planner_Productivity_Analyser/
├── index.html
├── style.css
├── app.js
├── config.example.js
├── config.local.js       # Create locally; ignored by Git
├── terms.html
├── privacy.html
├── supabase-schema.sql
├── PRD.md
├── ARCHITECTURE.md
├── DATABASE.md
├── FEATURES.md
├── PRIVACY.md
├── TERMS.md
├── TESTING.md
└── README.md
```

## Run locally

1. Open the project folder in Visual Studio Code.
2. Install the Live Server extension.
3. Open `config.local.js`. If it is not present (for example, after cloning the GitHub repository), copy `config.example.js` and rename the copy to `config.local.js`.
4. Enter the Supabase Project URL and publishable key in `config.local.js`. Do not replace it with a secret or service-role key.
5. Open the Supabase SQL Editor and run `supabase-schema.sql`.
6. In Supabase Authentication settings, add the local Live Server URL to the allowed redirect URLs.
7. Open `index.html` with Live Server.

The website checks for `config.local.js` when it loads. The example file is only a template and does not contain working credentials.

## Supabase key and GitHub security

`config.local.js` is excluded by `.gitignore`, so the local project configuration is not added to the public GitHub repository. Before committing, check the staged files and confirm that `config.local.js` is not included.

The Supabase publishable key is designed for browser use. Anyone who visits a deployed website can inspect it, so it cannot be made secret in a static website. Keep secret keys, service-role keys and database passwords out of all browser files and GitHub. Protect user records with correctly configured RLS policies and least-privilege database grants.

For a public static deployment, the site still needs its client configuration file at runtime. A deployment process can create that file from repository secrets so the value is not stored in the source repository, but the publishable key will remain visible to website visitors.



## Data flow

1. The browser loads `index.html`, `style.css`, `config.local.js` and `app.js`.
2. `app.js` creates a Supabase client with the project URL and publishable key.
3. Supabase Auth registers the user or restores an existing signed-in session.
4. The website requests settings, tasks, daily records and focus sessions for the signed-in user.
5. PostgreSQL RLS checks that the authenticated user matches each row’s `user_id`.
6. The website renders the returned records and charts.
7. Form submissions save changes through the Supabase client.

## Calculation notes

- Target attainment is actual minutes divided by target minutes, capped at 100% in progress displays.
- The combined routine score is a project-defined weighted indicator using study, sleep, exercise and task completion. It is not a validated measure of health, learning quality or productivity.
- Weekly study targets are calculated across days with saved daily records. Missing days are shown as missing data, not as zero activity.
- Focus sessions add completed minutes to the matching study, physical or mental activity field in the daily record.

## Next

- Configure the local Supabase settings and run the SQL schema.
- Test registration, email confirmation if enabled, sign-in, sign-out and session restoration.
- Test task changes, daily records, targets and the focus timer.
- Test with two separate accounts to confirm that records remain isolated.
- Check the website at 320px, 375px, 768px and desktop widths.
- Keep real user records, passwords, secret keys and service-role keys out of GitHub.
- Complete the manual test record in `TESTING.md` after testing.
