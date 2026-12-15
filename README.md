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
├── config.local.js    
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
