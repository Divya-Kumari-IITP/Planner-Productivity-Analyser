# Database Design

## 1. Database technology

Supabase PostgreSQL is the persistent data store. The SQL setup is in `supabase-schema.sql`.

## 2. Tables

### `user_settings`
One row per authenticated user. Stores study, sleep, physical and mental targets, screen-time limit, planned study days, focus/break durations and target lock preferences.

### `tasks`
Stores each task with title, subject, deadline, priority, status, estimated duration, notes and timestamps.

### `daily_logs`
Stores one record per user per date. Includes study, sleep, physical, mental and screen minutes, distraction count and notes. A unique constraint on `(user_id, log_date)` supports upsert behaviour.

### `focus_sessions`
Stores focus-session date, activity section, optional linked task, elapsed minutes, planned duration, break duration, completion state and distraction count.

## 3. Relationships

- `user_settings.user_id` references `auth.users.id` and is the primary key.
- `tasks.user_id`, `daily_logs.user_id` and `focus_sessions.user_id` reference `auth.users.id`.
- `focus_sessions.task_id` optionally references `tasks.id`; deleting a task sets the reference to null.

## 4. Indexes

- `tasks(user_id, deadline)` supports a user’s deadline-oriented task queries.
- `daily_logs(user_id, log_date DESC)` supports recent daily-record retrieval.
- `focus_sessions(user_id, session_date DESC)` supports recent session retrieval.

## 5. Access control

RLS is enabled on all four tables. Policies require `auth.uid() = user_id` for reads and writes. The website uses the signed-in user’s session and a publishable key; it must not use a secret or service-role key.

## 6. Validation and consistency

Database checks constrain durations, counts, priorities and statuses. The daily-record uniqueness rule prevents duplicate records for the same user and date. The website uses upsert for settings and daily records.

## 7. Performance notes

The current schema uses targeted indexes and small per-user data queries. Connection pooling, read replicas, partitioning, query-plan analysis and caching are not configured in this project. They should be considered only after observing query volume, latency and database resource use.
