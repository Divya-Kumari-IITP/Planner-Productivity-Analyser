# Features and Implementation Map

| Feature | Website interface | JavaScript responsibility | Database |
|---|---|---|---|
| Registration/sign-in | Account form | Supabase Auth calls and session handling | Supabase Auth |
| Overview | Dashboard metrics and charts | Load records, calculate attainment and render Chart.js | `daily_logs`, `user_settings`, `tasks` |
| Task management | Task list and task dialog | Validation, create/update/delete/status changes | `tasks` |
| Calendar | Month view and task lists | Render deadlines and completion status | `tasks` |
| Daily log | Daily activity form | Validate values, save and refresh the website | `daily_logs` |
| Weekly report | Summary cards and charts | Aggregate seven-day records and derive insights | `daily_logs`, `tasks` |
| Targets | Range and number inputs | Update settings state and persist preferences | `user_settings` |
| Focus timer | Timer controls | Run focus and break countdowns, pause/reset and record completed focus sessions; add elapsed minutes to the matching daily activity field | `focus_sessions`, `daily_logs` |
| Account controls | Profile and sign-out controls | Update user metadata and handle sign-out | Supabase Auth |
| Terms and privacy | Separate information pages | Static page content | None |

## File responsibilities

- `index.html`: website structure and content.
- `style.css`: visual presentation and responsive breakpoints.
- `app.js`: behaviour, state, data requests and calculations.
- `config.local.js`: local Supabase connection settings; excluded from Git.
- `config.example.js`: setup template.
- `supabase-schema.sql`: tables, constraints, indexes and RLS policies.
- `terms.html` and `privacy.html`: website information pages.

## Engineering topics for future study

The following subjects are a learning and future-design checklist. They are not represented as deployed features of this website.

### Core infrastructure and architecture
Rate limiting, caching, load balancing, reverse proxies, API gateways, CI/CD, Docker, Kubernetes, service discovery, circuit breakers, timeouts, retries, exponential backoff, idempotency, message queues, pub/sub, event-driven architecture, distributed transactions, saga pattern and dead-letter queues.

### Databases and performance
N+1 queries, connection pooling, read replicas, WebSockets, long polling, Server-Sent Events, database indexing, query optimisation, CAP theorem, eventual consistency, optimistic locking, pessimistic locking, distributed locks, partitioning, replication, leader election, data validation and deadlocks.

### Deployments and reliability
Feature flags, blue-green deployment, canary releases, rolling deployments, health checks, liveness/readiness probes, monitoring, logging, distributed tracing, cache invalidation, alerts, SLOs, error budgets and observability.

### Security
JWT/OAuth, SQL injection, XSS, CSRF, secrets management, IAM, WAF, DDoS protection, TLS/SSL, encryption at rest and encryption in transit.

### Operations and resilience
Backup, disaster recovery, failover, multi-region deployment, chaos engineering, cost optimisation, cold starts and serverless limits.

### Performance metrics and networking
Latency, throughput, P99 latency, tail latency, network partitions, clock skew, DNS, TCP versus UDP, HTTP/2 and HTTP/3, gRPC, webhooks, API versioning and semantic versioning.

### Infrastructure and build tools
Infrastructure as code, Terraform, Helm charts, build caching and dependency management.

### Production practice
Production incidents, on-call processes and postmortems.

## Testing checklist

- Register, confirm email if enabled, sign in and sign out.
- Refresh while signed in and while signed out.
- Test each navigation item.
- Create, edit, complete, filter and delete tasks.
- Save a daily record and check dashboard and weekly calculations.
- Change, lock, save and reload targets.
- Complete focus sessions for study, physical activity and mental activity; confirm daily values update correctly.
- Test with two accounts to verify RLS isolation.
- Test at 320px, 375px, 768px and desktop widths.
