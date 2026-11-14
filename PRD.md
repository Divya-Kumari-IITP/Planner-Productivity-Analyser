# Product Requirements Document (PRD)

## 1. Website summary

Planner & Productivity Analyser is a personal planning and activity-recording website. It helps users organise tasks, define routine targets, record daily activity and review simple trends.

## 2. Users and problem

The primary users are students and individuals who want one place to organise tasks and compare intended routines with recorded activity. The website does not diagnose, prescribe or evaluate a person’s health or ability.

## 3. Goals

- Provide a personal workspace with account sign-in.
- Allow users to create, update, complete, search and delete tasks.
- Record daily study, sleep, physical activity, mental activity, screen time and distractions.
- Let users define and save targets.
- Show daily target attainment and weekly summaries.
- Provide a configurable focus and break timer.
- Work on desktop, tablet and mobile browser sizes.

## 4. Out of scope for this version

- Native iOS or Android applications.
- Automatic device screen-time collection.
- AI-generated coaching or predictions.
- Multi-user collaboration and shared task boards.
- A custom server, Kubernetes cluster or distributed microservices.
- Automated reminders, push notifications and external calendar integrations.

## 5. Functional requirements

### Authentication
- Users can register and sign in using Supabase Auth.
- Existing sessions are restored on refresh.
- Users can explicitly sign out.
- Protected website sections are not shown without an authenticated session.

### Tasks
- A task has a title, optional subject, deadline, priority, status, optional estimate and notes.
- Users can create, edit, complete, filter, search and delete their own tasks.
- Invalid or missing required values must be rejected with a visible message.

### Daily log
- One daily record is stored per user and date.
- Durations and distraction counts are validated.
- Saving a record updates the dashboard and weekly report.

### Targets and timer
- Users can change targets and save preferences.
- Locked targets cannot be changed until unlocked.
- Focus and break durations are configurable.
- Completed focus sessions are recorded and their elapsed minutes are added to the matching daily activity category.

### Reporting
- The dashboard shows today’s actual values against targets.
- The weekly report shows recorded days, study totals, target attainment and category comparisons.
- Missing daily records are treated as missing data, not as zero activity.

## 6. Quality requirements

- Responsive layout from 320px mobile width upward.
- Keyboard-accessible controls and visible focus states.
- Clear success and error feedback.
- No horizontal page overflow at common mobile widths.
- User data protected by database RLS.
- No secret credentials in frontend files.
- Documentation kept aligned with the website behaviour.

## 7. Success criteria

- A user can register, sign in, refresh and remain signed in.
- A user can sign out and return to the sign-in screen.
- Task changes persist and remain isolated per account.
- Daily records and targets persist after refresh.
- Charts and weekly summaries reflect saved records.
- Core navigation works with mouse, keyboard and mobile menu.
