# AtomQuest

AtomQuest is a role-based performance goal portal. Employees submit goal sheets and quarterly check-ins. Managers review goals, return or approve sheets, and provide feedback. HR admins configure cycles and goal templates, manage amendments, and export reports.

The React frontend uses a Fastify API backed by Prisma and PostgreSQL. The hackathon workflows and Phase 5 pilot features are implemented in this checkout. Pilot release still requires a configured Microsoft Entra tenant and deployment acceptance checks. Phases 6 and 7 are planned.

## Local setup

Use Node.js 22.13+ in the 22.x line, 24.x, or 26 and later, with npm. Use PostgreSQL 15 or a compatible version. Docker Compose is optional if you already have PostgreSQL.

1. Install both packages from their lockfiles with `npm run install`.
2. Copy `backend/.env.example` to `backend/.env`. In PowerShell, use `Copy-Item backend/.env.example backend/.env`. Configure the database URL and two development secrets. Keep `NODE_ENV=development` for local demo sign-in.
3. Start PostgreSQL. With the repository's container, run `docker compose -f backend/docker-compose.yml up -d`. Run `npm run db:migrate` from the root. The first demo sign-in seeds the demo users. To seed explicitly, run `npm run db:seed` in development.
4. Start the API and frontend in separate terminals.

   ```sh
   npm run dev:backend
   npm run dev:frontend
   ```

Open `http://localhost:5173`. The frontend defaults to `http://localhost:3001/api`. Set `VITE_API_BASE_URL` before building for a different API endpoint, and include the frontend origin in `ALLOWED_ORIGINS`. Use the same hostname for both local servers so the browser can send the session cookie. The root `npm run dev` is an alias for the frontend command.

## Try the workflow

1. Sign in as Alice, select a cycle, and submit a goal sheet with 100% total weightage.
2. Sign in as Charlie. Return the sheet with feedback or approve it to open quarterly check-ins.
3. Submit a check-in as Alice, then review it as Charlie. An override requires a justification.
4. Sign in as Diana and download a filtered report. Open **Performance cycles, templates, and amendments** to configure a cycle or archive and reopen an approved sheet.

## Verification

Use a disposable PostgreSQL database for tests. Apply migrations first and supply the API environment variables in your shell or in `backend/.env`. The integration and browser suites create test records.

```sh
npm run prisma:validate
npm run lint
npm run build
npm test
cd frontend
npx playwright install chromium
cd ..
npm run test:browser
```

See the [deployment runbook](DEPLOYMENT.md) for Entra registration and pilot checks, the [PRD](PRD.md) for product requirements, [GEMINI.md](GEMINI.md) for maintainer context, and the [hackathon problem statement](6a06fcd06885a_AtomQuest_Hackathon_1.0_Problem_Statement_.md) for the strategy and roadmap.
