# Repository Guidelines

## Project Structure

- `frontend/src/` contains the React and Vite app. Role dashboards live in `pages/`, reusable UI in `components/`, shared state in `context/`, and API calls in `services/api.ts`. Use `frontend/src/assets/` for imported assets and `frontend/public/` for static files.
- `backend/src/` contains the Fastify API. Keep HTTP handling in `routes/`, Zod schemas in `validators/`, and business logic in `services/`. The PostgreSQL schema and migrations live in `backend/prisma/`.

## Build and Development

Run commands from the repository root. To match CI, use Node 22.13 or later in the 22.x line and PostgreSQL 15.

- `npm run install` installs both packages from their lockfiles and generates the Prisma client.
- `npm run db:migrate` applies committed migrations to the configured database.
- `npm run dev:backend` and `npm run dev:frontend` start the API and UI in separate terminals.
- `npm run build` type-checks and builds both packages. `npm run lint` runs frontend ESLint. `npm run prisma:validate` checks the Prisma schema.

## Coding Style

Use two-space indentation, single quotes, and the surrounding file's semicolon style. Use PascalCase for React components and page files, such as `EmployeeDashboard.tsx`, and camelCase for hooks and services, such as `useAuth.ts` and `goalSheetService.ts`. Keep role and ownership checks on the API. Update both scoring utilities when changing score rules.

## Testing

Run `npm test` for Vitest unit and integration tests in `backend/tests/` (`*.test.ts`). Run `npm run test:browser` for Playwright scenarios in `frontend/tests/` (`*.spec.ts`). Build first and install Chromium with `npx playwright install chromium` from `frontend/`. Point `DATABASE_URL` at a disposable PostgreSQL database and apply migrations before running the suites. Add regression coverage for behavior changes, especially role access and approval transitions.

## Commits and Pull Requests

Use short, plain-language commit subjects, such as `Complete AtomQuest Phase 5 pilot hardening`. Describe the behavior change and verification in the PR, link relevant issues, and include screenshots for visible UI changes. Call out migration, permission, and configuration changes.

## Security and Configuration

Use `backend/.env.example` to configure local development and keep secrets out of Git. Enable demo sign-in with `NODE_ENV=development` on a local database. Follow [DEPLOYMENT.md](DEPLOYMENT.md) for Entra and database roles. Preserve append-only audit and amendment history.
