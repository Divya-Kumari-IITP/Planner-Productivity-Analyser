# Website Architecture

## 1. Current architecture

This release is a client-rendered website. The browser loads the page structure and styles, then JavaScript handles navigation, forms, calculations, charts and database requests.

```text
Browser
  index.html
    ├── style.css
    ├── config.local.js
    └── app.js
          ├── DOM events and page rendering
          ├── website state and calculations
          ├── Chart.js visualisations
          └── Supabase JavaScript client
                    ├── Supabase Auth
                    └── Supabase Data API
                              └── PostgreSQL + Row Level Security
```

There is no custom Node.js or Python server in this version. Supabase hosts the authentication service and exposes the database through its API.

## 2. File responsibilities

- `index.html`: page structure, forms, navigation, dialogs and accessible labels.
- `style.css`: design tokens, layout, responsive rules, focus states and component styles.
- `app.js`: website state, validation, navigation, data requests, calculations, timer and rendering.
- `config.local.js`: local Supabase Project URL and publishable key. This file is excluded from Git.
- `config.example.js`: configuration template with placeholder values.
- `supabase-schema.sql`: tables, constraints, indexes and RLS policies.

The browser must never contain a database password, secret key or service-role key. A publishable key is intended for browser use, but database access must be restricted by RLS and appropriate grants.

## 3. Request flow

1. Supabase Auth creates or restores a user session.
2. The Supabase client sends authenticated requests.
3. PostgreSQL RLS checks the authenticated user ID against each row’s `user_id`.
4. The database returns only permitted rows.
5. `app.js` updates the website state and re-renders the affected sections.

## 4. Data ownership

Each user-owned table stores a `user_id` referencing `auth.users(id)`. RLS policies permit authenticated users to read and modify rows only when `auth.uid() = user_id`. The JavaScript queries also filter records by the signed-in user ID.

## 5. Reliability and security boundaries

Implemented in this project:
- Supabase-managed authentication.
- RLS policies for per-user database isolation.
- Client-side input validation and visible error feedback.
- Database constraints for valid values.
- Indexes for common user/date and user/deadline lookups.

Not implemented in this browser-only release:
- A custom server-side API, request rate limiting or an API gateway.
- Reverse proxy, load balancer or service discovery.
- Message queue, pub/sub or dead-letter processing.
- Custom cache layer, distributed locks or multi-region replication.
- CI/CD pipeline or infrastructure as code.
- Centralised monitoring, distributed tracing, SLOs or on-call operations.

These topics are future engineering considerations, not features of the current website.

## 6. Future considerations

If the project grows beyond a student capstone, evaluate server-side handling for privileged operations, managed rate limiting, request timeouts and retries, automated backups, monitoring, alerts and deployment health checks. Add more complex infrastructure only when measured requirements justify it.
