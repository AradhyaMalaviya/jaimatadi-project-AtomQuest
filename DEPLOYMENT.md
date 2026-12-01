# AtomQuest deployment runbook

Use this runbook to prepare a Phase 5 pilot. A pilot requires a provisioned PostgreSQL database, a Microsoft Entra application registration, user and manager assignments, and the acceptance checks below.

## Environment and build

Use Node.js 22.13+ in the 22.x line, 24.x, or 26 and later. Use the values in `backend/.env.example` as a template for deployment configuration.

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Defaults to `production`. Set `development` explicitly on a local database to enable demo sign-in. |
| `PORT` | API listener port. Defaults to 3001. |
| `HOST` | Optional bind address. Defaults to loopback in development and all interfaces in production. |
| `DATABASE_URL` | PostgreSQL connection URL for the running API. Use a dedicated runtime role. |
| `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` | Separate random secrets of at least 32 characters each. |
| `JWT_ACCESS_EXPIRES_IN` and `JWT_REFRESH_EXPIRES_IN` | Access token and session lifetimes. Default to 15 minutes and seven days. |
| `ALLOWED_ORIGINS` | Exact allowed frontend origins, comma-separated. The first receives Entra redirects. |
| `VITE_API_BASE_URL` | Frontend build-time API endpoint. Set to `/api` with a same-origin reverse proxy. |
| `REPORT_EXPORT_CRON` | Optional five-field UTC schedule for goals CSV snapshots. An empty value disables the job. |
| `REPORT_EXPORT_RETENTION_DAYS` | Retention for scheduled CSV files. Defaults to 30 days. HR audit history has its own policy. |

Use HTTPS and host the frontend and API on the same origin or same-site subdomains so the browser can send the Secure, HttpOnly session cookie. Serve the SPA fallback for `/dashboard` and route `/api` to Fastify before that fallback.

```sh
npm run install
npm run build
cd backend
npm run start
```

Set the frontend API variable before building and serve `frontend/dist`. Probe `GET /health` for process liveness and `GET /health/ready` for PostgreSQL readiness.

## Database migrations and roles

1. Provision PostgreSQL and take a backup before changing an existing database.
2. Use a migration role that owns the schema. With its `DATABASE_URL`, run `npm run db:migrate` from the root. For a database previously created by `db:push`, compare it to the initial migration in a restored copy. Once the schema matches, mark the initial migration applied with `npx prisma migrate resolve --applied 20261202000000_initial` from `backend`. Then apply the remaining migration normally.
3. Create a dedicated non-administrative login role for the API. As the schema owner, apply the checked-in grants with the following SQL. Replace `public` in both places if the application uses a different schema.

   ```sql
   SELECT public.atomquest_grant_runtime_access('public', 'atomquest_runtime');
   ```

   Put the runtime role's connection URL in the API environment. Keep migration credentials separate. The grant function gives the API read-only access to the user directory and append-only access to `AuditEvent` and `GoalSheetRevision`. It rejects inherited schema creation or protected-table write privileges. Database triggers also reject changes to existing history.
4. Provision pilot users with the correct roles, department, and manager relationships. Audit history is kept indefinitely until HR approves a retention policy and purge procedure. Scheduled CSVs use their separate retention setting, which also controls download availability while the scheduler is offline.

## Microsoft Entra ID

1. Register a single-tenant Web application and configure `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, and `AZURE_CLIENT_SECRET`. Assign the enterprise application to the intended pilot users or groups.
2. Register the exact `AZURE_REDIRECT_URI`, such as `https://atomquest.example.com/api/auth/callback/sso`. The sign-in entry route is `/api/auth/login/sso`.
3. Provision each user with the lowercase Entra object ID from that tenant in `User.entraObjectId`. AtomQuest uses the role and reporting scope stored on that user record.
4. Verify real tenant sign-in for all roles. Confirm session restoration on reload, immediate access revocation on sign-out, current role enforcement, rejection of an unprovisioned account, and employee and manager data isolation.

See [Microsoft's MSAL Node sign-in guidance](https://learn.microsoft.com/en-us/entra/identity-platform/tutorial-web-app-node-sign-in-sign-out).

## Pilot acceptance and recovery

- Test a fresh migration and an upgrade from a restored copy. Verify readiness with PostgreSQL running and unavailable.
- Run the build, lint, backend tests, and browser suite. Exercise approval, return, check-ins, score overrides, filtered exports, and baseline amendments in the hosted pilot.
- If scheduled reporting is enabled, confirm a CSV appears after the configured UTC time and that its download is audited.
- Restore a backup to a separate database, validate row counts, audit history, readiness and role-scoped access, and then switch the connection if recovery is needed. Users may have to sign in again after a restore.
- Keep the previous application build and document who can switch service traffic and credentials. If a code rollback needs the older schema, use a compatible restored database or a reviewed forward migration.
