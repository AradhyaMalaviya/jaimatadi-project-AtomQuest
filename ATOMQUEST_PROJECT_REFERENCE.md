# AtomQuest Project Reference

## Contents

- [Hackathon problem statement, strategy, and roadmap](#hackathon-problem-statement)
- [Deployment runbook](#deployment-runbook)
- [Project context for AI assistants and maintainers](#maintainer-context)
- [Product requirements document](#product-requirements)

---

<a name="hackathon-problem-statement"></a>

**Source file** `6a06fcd06885a_AtomQuest_Hackathon_1.0_Problem_Statement_.md`

# AtomQuest Hackathon 1.0 - Problem Statement, Product Strategy, and Roadmap

## 1. Executive Summary

AtomQuest is an in-house Goal Setting and Tracking Portal designed to replace spreadsheet-driven performance planning with a structured, transparent, role-based digital workflow. The portal helps employees define measurable goals, helps managers review and approve those goals, and gives HR or leadership a clearer view of completion, progress, and organizational alignment.

The hackathon prototype proved the core workflow from employee goal creation through manager approval and quarterly check-ins. The current checkout uses a React, TypeScript, and Vite frontend with a Fastify API and Prisma/PostgreSQL persistence. It includes Phase 5 pilot features for identity, reporting, and governance. Pilot acceptance still requires validation in the target environment.

This document defines the problem, users, product scope, implementation phases, acceptance criteria, technical direction, risks, and long-term roadmap for turning the prototype into a production-ready enterprise performance enablement platform.

## 2. Background and Problem Context

Many organizations still manage annual goals, quarterly progress, and appraisal inputs through manual tools such as spreadsheets, email threads, shared drives, and informal manager updates. These tools are flexible, but they create operational issues as the organization grows.

Key challenges include:

- Goal fragmentation: Goals live in multiple documents and are difficult to aggregate, compare, audit, or roll up.
- Limited alignment: Employees may not clearly map their work to strategic business thrust areas.
- Delayed feedback: Managers often discover risks late in the cycle, usually near appraisal time.
- Inconsistent scoring: Teams may use different interpretations of achievement, weightage, and progress.
- Low auditability: Approval, return, edit, and check-in decisions are difficult to reconstruct.
- HR overhead: HR teams spend unnecessary time chasing submissions, consolidating sheets, and preparing reports.

The result is a performance process that can feel reactive, subjective, and administratively heavy. AtomQuest solves this by creating one governed system for goal creation, approval, achievement tracking, manager feedback, and reporting.

## 3. Product Vision

AtomQuest should become the organization's trusted operating layer for performance goal management. The product should make goal planning more measurable, progress conversations more continuous, and leadership reporting more reliable.

The long-term vision is to provide:

- A single source of truth for employee goals and achievement history.
- A clear approval and lock workflow for goal baselines.
- Quarterly check-ins that preserve context before the final appraisal cycle.
- Role-specific dashboards for employees, managers, admins, and leadership.
- Reliable scoring rules that reduce ambiguity and manual calculation effort.
- Enterprise readiness through secure authentication, audit trails, integrations, and scalable storage.
- Future intelligence features that identify risk, suggest goals, and highlight alignment gaps.

## 4. Value Proposition

AtomQuest creates value for each stakeholder group.

For employees:

- Clearer expectations and measurable targets.
- Better visibility into approved goals and quarterly achievement history.
- Faster feedback from managers.
- Reduced confusion during performance reviews.

For managers:

- A structured review flow for team goals.
- Ability to edit targets and weightages before approval.
- A simple way to approve, return, lock, and comment on goal sheets.
- Better visibility into team progress across quarters.

For HR and admins:

- Organization-wide completion visibility.
- A stronger audit trail for approvals and status changes.
- Reduced manual consolidation effort.
- A platform foundation for future appraisal and reporting workflows.

For leadership:

- Better insight into strategic alignment.
- More timely signals on execution risk.
- A path toward analytics-driven workforce planning.

## 5. Target Users and Personas

| Persona | Primary Need | Core Actions | Success Measure |
| --- | --- | --- | --- |
| Employee | Define and track measurable goals | Create goals, submit goal sheet, log quarterly actuals, view manager feedback | Goals approved on time and check-ins completed |
| Manager L1 | Review and guide team performance | Review submitted goals, edit target or weightage, approve, return for rework, review check-ins | Team goals are aligned, complete, and reviewed promptly |
| Admin / HR | Monitor process adoption and governance | View completion metrics, inspect status distribution, prepare reports, manage policy | High submission compliance and reliable audit data |
| Leadership | Understand alignment and execution | Review roll-ups, identify risk areas, inspect trends | Strategic thrust areas are measurable and tracked |
| System Owner | Operate and scale the platform | Configure cycles, maintain integrations, monitor quality and uptime | Stable, secure, and supportable system |

## 6. Original Hackathon Prototype

The original hackathon prototype used mock data and browser storage. The list below records that release's scope. Current setup and deployment status are documented in [README.md](README.md) and [DEPLOYMENT.md](DEPLOYMENT.md).

Implemented capabilities:

- Mock login through user selection.
- Role-based routing for Employee, Manager, and Admin dashboards.
- Employee goal sheet creation and editing.
- Goal validation rules:
  - Maximum of 8 goals per employee.
  - Minimum 10 percent weightage per goal.
  - Total goal sheet weightage must equal exactly 100 percent.
  - Goal title and target are required.
- Strategic thrust area selection.
- Optional baseline capture for numeric and percentage goals.
- Lower-is-better metric configuration for metrics such as defects, incidents, or turnaround time.
- Supported units of measurement:
  - Numeric.
  - Percentage.
  - Timeline.
  - Zero-based.
- Draft save and submit for approval.
- Manager review of submitted goal sheets.
- Manager target and weightage edits before approval.
- Manager approval and lock behavior.
- Return for rework with required manager feedback.
- Employee quarterly check-in submission for Q1, Q2, Q3, and Q4 after approval.
- Achievement actuals and progress status logging.
- Manager quarterly check-in review and structured comments.
- Manager score override and override justification capture during check-in review.
- Automated score calculation for supported UoM types, including baseline-aware and lower-is-better numeric scoring.
- Weighted overall quarterly score display in the employee check-in view.
- Check-in submission timestamp capture.
- Admin overview for total employees, submitted goal sheets, approved goal sheets, average approval turnaround, goal alignment by thrust area, check-in compliance by quarter, filters, manager summaries, department summaries, returned-goal analysis, weighted rollups, persistent local audit events, detailed CSV export, Excel-compatible export, printable PDF export, and audit CSV export.
- localStorage persistence using `app_goal_sheets`, `app_shared_goals`, and `auth_user_id`.

Prototype constraints:

- No real backend or database.
- No password, SSO, or enterprise identity provider.
- No server-side authorization.
- No server-side immutable audit log table; prototype audit events persist in localStorage.
- Exports are implemented in the frontend prototype, but production export governance still requires backend support.
- No notifications or workflow reminders.
- No production-grade test suite.

## 7. Project Phase Model

AtomQuest should be described and delivered through the following phases. This phase model is used consistently across the problem statement, PRD, AI context file, and frontend README.

| Phase | Name | Primary Outcome | Current Status |
| --- | --- | --- | --- |
| Phase 0 | Discovery, Problem Definition, and Solution Design | Align on problem, users, rules, MVP boundaries, and success criteria | Complete for hackathon |
| Phase 1 | Prototype Foundation and Role-Based Shell | Establish frontend app, routing, mock login, role dashboards, shared state, and local persistence | Implemented |
| Phase 2 | Goal Creation, Validation, and Manager Approval | Allow employees to create goal sheets and managers to review, return, approve, and lock them | Implemented |
| Phase 3 | Achievement Tracking, Quarterly Check-ins, and Scoring | Allow employees to submit quarterly actuals and managers to review progress with comments | Complete for prototype scope |
| Phase 4 | Reporting, Analytics, and Governance | Add richer dashboards, exports, compliance views, summaries, rollups, and audit reporting | Complete |
| Phase 5 | Backend, Security, and Enterprise Authentication | Replace workflow browser storage with APIs, database, RBAC, audit logs, and SSO | Pilot implementation available. Hosted acceptance pending. |
| Phase 6 | Integrations, Notifications, and Workflow Automation | Connect to HRIS, org directory, email, Teams or Slack, reminders, and approval automation | Planned |
| Phase 7 | Intelligence, Scale, and Continuous Improvement | Add advanced analytics, recommendations, trend detection, risk prediction, and production scale | Planned |

## 8. Phase Details

### Phase 0 - Discovery, Problem Definition, and Solution Design

Purpose:

- Convert the hackathon idea into a clear product problem, target workflow, and delivery plan.

Key activities:

- Identify stakeholders and personas.
- Define the goal lifecycle from draft to approval to quarterly review.
- Establish validation rules for goal count and weightage.
- Define UoM categories and scoring expectations.
- Decide the MVP boundary for the hackathon.
- Prepare demo users and a believable organization model.
- Document assumptions, risks, and future scope.

Deliverables:

- Problem statement.
- Product requirements document.
- Phase roadmap.
- Initial data model.
- MVP acceptance criteria.

Acceptance criteria:

- All stakeholders can explain the problem and MVP in the same way.
- Functional scope is divided into completed, in-progress, and future phases.
- The prototype can be judged against specific acceptance criteria.

### Phase 1 - Prototype Foundation and Role-Based Shell

Purpose:

- Build the application foundation needed to demonstrate the core workflow.

Implemented capabilities:

- React, TypeScript, and Vite application structure.
- React Router protected dashboard route.
- Mock authentication through selectable users.
- Role-based dashboard routing:
  - Employee dashboard.
  - Manager dashboard.
  - Admin dashboard.
- Context providers for authentication and goal data.
- localStorage persistence for browser-based demo continuity.
- Mock user hierarchy:
  - Alice and Bob as employees.
  - Charlie as manager.
  - Diana as admin.

Future enhancements:

- Replace mock login with real authentication.
- Add route-level and API-level authorization.
- Add stronger layout, accessibility, and design system consistency.
- Add seeded data reset and demo setup utilities.

Acceptance criteria:

- A user can log in as any mock role without code changes.
- Each role lands on the correct dashboard.
- State persists after browser refresh.
- Users can log out and switch roles for demo flows.

### Phase 2 - Goal Creation, Validation, and Manager Approval

Purpose:

- Digitize the goal setting process and ensure goal sheets follow a consistent structure before approval.

Implemented employee capabilities:

- Create or edit a goal sheet.
- Add up to 8 goals.
- Remove non-shared goals.
- Choose a thrust area.
- Choose a unit of measurement.
- Enter title, description-ready structure, target, and weightage.
- Save as draft.
- Submit for manager approval.
- View submitted or approved goal sheet status.
- View manager feedback when a goal sheet is returned.

Implemented manager capabilities:

- View submitted goal sheets from team members.
- Review employee goal details.
- Edit target and weightage before approval.
- Validate total weightage before approval.
- Approve and lock a goal sheet.
- Return a goal sheet for rework with required feedback.
- View reviewed goal sheets and their statuses.

Business rules:

- Total weightage must equal exactly 100 percent.
- Every goal must carry at least 10 percent weightage.
- A goal sheet may contain no more than 8 goals.
- Goal title and target are required.
- Returned goal sheets become editable by the employee again.
- Approved goal sheets are locked from normal employee editing.

Future enhancements:

- Add timeline start and end dates.
- Add formal amendment workflow after approval.
- Add goal templates and shared KPIs managed by HR.
- Add validation for duplicate goals, invalid dates, and outlier weightages.

Acceptance criteria:

- Employees cannot submit an invalid goal sheet.
- Managers cannot approve invalid weightage distribution.
- Returned sheets include manager feedback.
- Approved sheets become the baseline for Phase 3 check-ins.

### Phase 3 - Achievement Tracking, Quarterly Check-ins, and Scoring

Purpose:

- Move the product from one-time goal capture to continuous performance tracking.

Implemented employee capabilities:

- Access quarterly check-ins only after goal sheet approval.
- Select Q1, Q2, Q3, or Q4.
- Enter actual achievement values for each approved goal.
- Select progress status:
  - Not Started.
  - On Track.
  - Completed.
- Submit the selected quarter check-in.
- View manager feedback for the selected quarter once saved.
- View a weighted overall score for the selected quarter.

Implemented manager capabilities:

- Open quarterly check-in review for approved goal sheets.
- Select the quarter to inspect.
- View submitted actual achievement, status, and computed score.
- Save structured manager feedback for the quarter.
- Enter an override score and justification for individual goal achievements.
- See whether an employee has not yet submitted the selected quarter.

Scoring behavior in the current prototype:

- Zero-based goals score 100 percent when actual achievement equals 0; otherwise 0 percent.
- Timeline goals score 100 percent when the actual date is on or before the target date; otherwise 0 percent.
- Numeric and percentage goals calculate `actual / target * 100` when no baseline is provided.
- Baseline-aware numeric and percentage goals calculate progress from baseline to target.
- Lower-is-better numeric and percentage goals are supported when the goal is marked as lower-is-better.
- Manager override score takes priority over calculated score when provided.
- Numeric and percentage scores are clamped between 0 percent and 200 percent in the current prototype.
- Missing or invalid actuals return no score.

Production enhancements:

- Require override justification. The pilot implementation enforces it in the UI and API.
- Add trend indicators across quarters. Tracked in Phase 7.
- Add check-in windows and late submission status. The pilot supports configured windows and late flags.
- Move scoring audit and review events to database-enforced append-only storage. Implemented in the pilot.

Acceptance criteria:

- Employees can submit actual values for all approved goals per quarter.
- Managers can review submitted check-ins and save comments.
- Score calculation displays clear results for supported UoM types.
- Check-in history persists locally in the prototype.
- Prototype Phase 3 is complete; remaining items are production governance and analytics enhancements.

### Phase 4 - Reporting, Analytics, and Governance

Purpose:

- Give HR, managers, and leadership reliable visibility into adoption, alignment, and performance progress.

Implemented capabilities:

- Admin dashboard shows total employees.
- Admin dashboard shows submitted goal sheet count.
- Admin dashboard shows approved goal sheet count.
- Admin dashboard shows average approval turnaround time for approved sheets.
- Admin dashboard shows goal alignment counts by thrust area.
- Admin dashboard shows check-in compliance by quarter.
- Admin dashboard filters reports by manager, department, employee, cycle, status, quarter, thrust area, and audit action.
- Admin dashboard shows manager-level summaries.
- Admin dashboard shows department-level summaries.
- Admin dashboard shows returned-goal analysis.
- Admin dashboard shows weighted score rollups.
- Admin dashboard shows a detailed goal, check-in, score, override, and manager comment report.
- Admin dashboard provides detailed CSV export.
- Admin dashboard provides Excel-compatible XLS export.
- Admin dashboard provides printable PDF report export.
- Admin dashboard provides audit CSV export.
- Persistent local audit events are stored in `app_audit_events`.
- Audit events are logged for submit, edit, return, approve, check-in, check-in review, and export actions.

Acceptance criteria:

- HR can identify who has not submitted goals.
- HR can identify which managers have pending reviews.
- Leadership can inspect goal alignment by thrust area. Current implementation satisfies this at prototype level.
- Reports can be exported for offline review as detailed CSV, Excel-compatible XLS, printable PDF, and audit CSV.
- Audit events are filterable and timestamped in persistent localStorage.
- Phase 4 prototype scope is fully complete and verified. (Server-side immutability and enterprise governance are tracked in Phase 5).

### Phase 5 - Backend, Security, and Enterprise Authentication

Purpose:

- Convert the prototype into a secure and reliable application with real persistence.

Pilot implementation:

- Fastify REST API, Prisma/PostgreSQL migrations, and database readiness.
- Server-side validation, role and manager scope checks, and append-only audit and amendment history.
- Microsoft Entra authorization-code flow, server-side sessions, and development-only demo accounts.
- Admin report filters, CSV downloads, and optional scheduled CSV generation.
- Configurable cycles and check-in windows, optional goal templates, and amendment snapshots.
- Environment configuration, structured server logs, API integration tests, and browser workflow checks.

Pilot acceptance still requires a real Entra tenant, a deployment and restore exercise, and an agreed HR audit retention policy.

Acceptance criteria:

- Users authenticate through enterprise identity.
- Data persists across devices and browsers.
- Authorization prevents cross-role data access.
- Audit events are written for all important workflow changes.
- Production deployment has documented environment variables and recovery steps.

### Phase 6 - Integrations, Notifications, and Workflow Automation

Purpose:

- Reduce manual follow-up by connecting the platform to existing enterprise systems.

Planned capabilities:

- HRIS or employee master data synchronization.
- Org hierarchy and manager mapping sync.
- Email notifications for submission, return, approval, and check-in reminders.
- Microsoft Teams or Slack notifications.
- Calendar-aware check-in windows.
- Automated reminders for pending manager reviews.
- Escalation rules for overdue submissions.
- Import and export APIs for downstream appraisal systems.

Acceptance criteria:

- Employees and managers receive timely workflow notifications.
- Org hierarchy changes are reflected without manual data edits.
- HR can configure reminders and escalation windows.
- Integration failures are logged and recoverable.

### Phase 7 - Intelligence, Scale, and Continuous Improvement

Purpose:

- Use platform data to improve decision-making, reduce risk, and support a larger user base.

Planned capabilities:

- Goal recommendation templates by role, department, and strategic theme.
- Alignment quality scoring.
- Achievement trend analysis.
- Risk prediction for goals likely to miss targets.
- Anomaly detection for unusual weightage or scoring patterns.
- Executive heatmaps.
- Multi-cycle performance history.
- Multi-tenant or business-unit partitioning if needed.
- Performance optimization for large organizations.

Acceptance criteria:

- Leadership can identify at-risk teams before the end of the cycle.
- Employees receive useful suggestions without losing manager control.
- Analytics are explainable and auditable.
- The system supports production-scale usage targets.

## 9. Functional Scope

### In Scope for Current Hackathon Prototype

- Mock login and role selection.
- Employee goal creation.
- Draft and submit workflow.
- Goal validation.
- Manager goal review.
- Manager approval and return workflow.
- Quarterly employee achievement logging.
- Manager quarterly check-in review.
- Baseline-aware, lower-is-better, override-aware, and weighted score calculation for prototype use.
- Admin reporting dashboard with completion, alignment, compliance, turnaround, filters, summaries, rollups, persistent local audit, and CSV/Excel/PDF/audit exports.
- localStorage persistence.

### Out of Scope for Current Hackathon Prototype

- Production backend.
- Real authentication or password flow.
- Enterprise SSO.
- Server-side immutable audit logging.
- HRIS integration.
- Notifications.
- Backend-governed reporting export suite.
- Advanced analytics.
- Multi-cycle configuration.
- Multi-department hierarchy management.

## 10. Core Data Concepts

| Concept | Description |
| --- | --- |
| User | A person using the portal with a role of Employee, Manager, or Admin |
| Role | Determines dashboard access and allowed actions |
| Goal Sheet | A collection of goals owned by an employee for a performance cycle |
| Goal | A measurable objective with thrust area, UoM, optional baseline, target, weightage, and optional lower-is-better flag |
| Thrust Area | Strategic category such as Revenue Growth or Operational Efficiency |
| UoM | Unit of Measurement: Numeric, Percentage, Timeline, or Zero-based |
| Status | Goal sheet state: Draft, Submitted, Approved, or Returned |
| Quarter | Q1, Q2, Q3, or Q4 check-in period |
| Check-in | Quarterly achievement record for a goal sheet |
| Achievement | Actual value, progress status, optional manager override score, and optional override justification |
| Manager Comment | Structured feedback added during approval or check-in review |

## 11. Recommended Technical Architecture

Original prototype:

- Frontend: React 19, TypeScript, Vite.
- Routing: React Router 7.
- State: React Context API.
- Persistence: browser localStorage.
- Styling: CSS and inline component styles.

Recommended production architecture:

- Frontend: React, TypeScript, Vite, tested component library or design system.
- Backend: Fastify on Node.js.
- Database: PostgreSQL.
- ORM: Prisma with committed migrations.
- Authentication: Microsoft Entra ID using OIDC.
- Authorization: Server-side RBAC with manager hierarchy checks.
- API: REST endpoints or GraphQL schema for goal, check-in, report, and admin workflows.
- Observability: Structured logs, application metrics, and error tracking.
- CI/CD: Lint, type-check, unit test, build, deploy to staging, then production.

## 12. Key Metrics

Adoption metrics:

- Goal sheet submission rate.
- Approval completion rate.
- Check-in submission rate by quarter.
- Active users by role.

Workflow metrics:

- Average approval turnaround time.
- Returned goal sheet rate.
- Average number of manager comments per check-in.
- Overdue submissions by manager or department.

Quality metrics:

- Goals mapped to thrust areas.
- Weightage distribution by employee and department.
- Goals with missing or invalid achievement data.
- Scoring outliers.

Business impact metrics:

- Alignment to strategic thrust areas.
- Achievement trend by quarter.
- Percentage of goals completed on time.
- Reduced HR manual consolidation time.

## 13. Testing and Quality Strategy

Prototype quality checks:

- Verify login for all mock users.
- Verify each role reaches the correct dashboard.
- Validate goal sheet rules with valid and invalid inputs.
- Verify manager approval and return flows.
- Verify approved sheets unlock quarterly check-ins.
- Verify score calculation for numeric, percentage, timeline, zero-based, baseline-aware, lower-is-better, and override cases.
- Verify weighted overall score appears in the employee check-in view.
- Verify admin reporting cards, filters, thrust-area alignment, check-in compliance, manager summaries, department summaries, returned-goal analysis, weighted rollups, persistent audit rows, detailed CSV export, Excel export, printable PDF export, and audit CSV export.
- Verify localStorage persistence after refresh.

Production quality checks:

- Unit tests for scoring and validation logic.
- Component tests for forms and dashboards.
- API integration tests for authorization and workflow transitions.
- End-to-end tests for employee and manager journeys.
- Accessibility checks for keyboard navigation and form labels.
- Security tests for role access and data isolation.
- Load testing for reporting endpoints.

## 14. Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Users treat goals as administrative compliance only | Low adoption and poor data quality | Provide templates, manager training, and useful feedback loops |
| Scoring rules are not yet governed by production policy | Perceived unfairness | Add configurable scoring policies, required override justification, and persistent audit |
| Manager hierarchy data is inaccurate | Wrong access and reporting | Integrate with HRIS or org directory in Phase 6 |
| localStorage prototype is mistaken for production-ready persistence | Data loss or demo confusion | Clearly document prototype limits and backend phase |
| Goals change after approval without traceability | Audit and trust issues | Add amendment workflow and immutable audit log |
| Reporting grows before data governance is ready | Misleading dashboards | Define metrics, ownership, and data validation rules early |

## 15. Hackathon Demo Flow

Recommended demo sequence:

1. Log in as Alice or Bob.
2. Create a goal sheet with strategic thrust areas and weightage.
3. Try an invalid weightage total to show validation.
4. Correct the sheet to 100 percent and submit for approval.
5. Log in as Charlie.
6. Review the submitted sheet.
7. Edit a target or weightage if needed.
8. Return the sheet once to show feedback, or approve it to lock the baseline.
9. Log back in as the employee.
10. Open the approved sheet and submit a quarterly check-in.
11. Log in as Charlie again and save a manager check-in comment, optionally adding an override score and justification.
12. Log in as Diana to show filters, completion, alignment, compliance, approval turnaround, manager summaries, department summaries, returned-goal analysis, weighted rollups, persistent audit rows, detailed CSV export, Excel export, printable PDF export, and audit CSV export.

## 16. Acceptance Criteria for Hackathon Submission

The hackathon submission is successful when:

- The application runs locally with `npm run dev`.
- At least three roles can be demonstrated: Employee, Manager, and Admin.
- Employees can create, save, submit, and revise goal sheets.
- Validation prevents invalid total weightage and invalid minimum weightage.
- Managers can approve or return submitted goal sheets.
- Approved goal sheets are locked from normal employee editing.
- Employees can submit quarterly check-ins after approval.
- Managers can review check-ins and add comments.
- Managers can apply score overrides with visible justifications.
- The admin dashboard shows completion, approval visibility, filters, alignment, check-in compliance, approval turnaround, manager summaries, department summaries, returned-goal analysis, weighted rollups, persistent audit rows, detailed CSV export, Excel export, printable PDF export, and audit CSV export.
- Documentation clearly explains the phase roadmap and future production path.

## 17. Future Product Enhancements

Priority enhancements after the hackathon:

- Validate the Phase 5 backend, Entra authentication, append-only audit, and HR reports with the pilot team.
- Confirm HR policy for audit retention, optional shared KPIs, cycle assignment, and post-approval acknowledgement.
- Email or Teams notifications.
- Production scoring policy configuration.
- Manager and admin weighted score roll-ups.
- Performance review integration.
- Advanced analytics and recommendations.

## 18. Conclusion

AtomQuest addresses a practical and high-value organizational problem: turning goal management from a manual, fragmented process into a structured, measurable, and reviewable workflow. The current prototype proves the core lifecycle and gives the team a strong foundation for expansion. The next step is to harden the product through reporting, backend persistence, authentication, governance, integrations, and analytics while preserving the simple role-based experience demonstrated in the hackathon.

---

<a name="deployment-runbook"></a>

**Source file** `DEPLOYMENT.md`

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

---

<a name="maintainer-context"></a>

**Source file** `GEMINI.md`

# AtomQuest Project Context for AI Assistants and Maintainers

## 1. Purpose of This File

This file provides concise but complete project context for AI assistants, contributors, and maintainers working on the AtomQuest Goal Setting and Tracking Portal. Use it as the operating guide for understanding the current prototype, respecting project phases, and making future changes consistently.

## 2. Project Summary

AtomQuest is an in-house web portal for structured goal setting, manager approval, quarterly achievement tracking, and performance governance. The product is intended to replace manual spreadsheet and email workflows with a role-based system that makes goals measurable, approvals traceable, check-ins continuous, and reporting easier for HR and leadership.

The core hackathon workflows and Phase 5 pilot features are implemented. Fastify persists workflow data through Prisma and PostgreSQL. Microsoft Entra sign-in is available when configured for a provisioned tenant and user directory. The target deployment and tenant still need pilot acceptance testing.

## 3. Current Technical Stack

| Area | Current Choice |
| --- | --- |
| Frontend framework | React 19 |
| Language | TypeScript |
| Build tool | Vite |
| Routing | React Router 7 |
| State management | React Context API |
| Persistence | Prisma and PostgreSQL with checked-in migrations |
| Styling | CSS and inline component styles |
| Backend | Fastify, Prisma, PostgreSQL schema, JWT auth |
| Authentication | Microsoft Entra ID authorization code with PKCE, opaque HttpOnly sessions, and JWT access tokens. Demo sign-in in development. |

## 4. Project Structure

Important files and folders:

```text
.
+-- 6a06fcd06885a_AtomQuest_Hackathon_1.0_Problem_Statement_.md
+-- GEMINI.md
+-- PRD.md
+-- package.json
+-- frontend
    +-- README.md
    +-- package.json
    +-- index.html
    +-- src
    |   +-- App.tsx
    |   +-- main.tsx
    |   +-- types/index.ts
    |   +-- utils/scoreCalculator.ts
    |   +-- context/AuthProvider.tsx
    |   +-- context/DataProvider.tsx
    |   +-- pages/Login.tsx
    |   +-- pages/EmployeeDashboard.tsx
    |   +-- pages/ManagerDashboard.tsx
    |   +-- pages/AdminDashboard.tsx
    |   +-- components
    |       +-- GoalForm.tsx
    |       +-- ManagerReview.tsx
    |       +-- EmployeeCheckIn.tsx
    |       +-- ManagerCheckInReview.tsx
    |       +-- Layout.tsx
    +-- public
```

## 5. Commands

From the project root:

```bash
npm run install
npm run db:migrate
npm run dev:backend
npm run dev:frontend
npm run build
npm run lint
npm test
npm run test:browser
```

From `frontend`:

```bash
npm install
npm run dev
npm run build
npm run lint
npm run preview
```

Use Node.js 22.13+ in the 22.x line, 24.x, or 26 and later. The root build type-checks both apps. Set up PostgreSQL and `backend/.env` using the root README. Use a disposable database for tests.

## 6. Mock Users

In development, the login screen allows selecting a seeded demo user.

| User | Role | Purpose |
| --- | --- | --- |
| Alice (Employee) | Employee | Create goals, submit approval requests, log quarterly achievements |
| Bob (Employee) | Employee | Additional employee for manager workflow testing |
| Charlie (Manager L1) | Manager | Review goal sheets and quarterly check-ins |
| Diana (Admin) | Admin | View organization-level completion overview |

Demo users are defined in `backend/src/config/mockUsers.ts`. Managers and admins load their authorized directory from the API.

## 7. Sessions

The browser sends an HttpOnly session cookie to the API. The frontend keeps the short-lived access token in memory and restores the session on reload. Protected API calls check that the server-side session is active and read the user's current role. Logout revokes both access and refresh. The frontend removes legacy browser-stored tokens on startup.

## 8. Standard Project Phase Model

Use this phase model whenever updating documentation, roadmaps, issues, or implementation plans.

| Phase | Name | Status |
| --- | --- | --- |
| Phase 0 | Discovery, Problem Definition, and Solution Design | Complete for hackathon |
| Phase 1 | Prototype Foundation and Role-Based Shell | Implemented |
| Phase 2 | Goal Creation, Validation, and Manager Approval | Implemented |
| Phase 3 | Achievement Tracking, Quarterly Check-ins, and Scoring | Complete for prototype scope |
| Phase 4 | Reporting, Analytics, and Governance | Complete |
| Phase 5 | Backend, Security, and Enterprise Authentication | Pilot implementation available. Hosted acceptance pending. |
| Phase 6 | Integrations, Notifications, and Workflow Automation | Planned |
| Phase 7 | Intelligence, Scale, and Continuous Improvement | Planned |

Describe the app as a Phase 5 pilot implementation until the hosted deployment and Entra tenant pass acceptance checks.

## 9. Implemented Capabilities by Phase

### Phase 0 - Discovery, Problem Definition, and Solution Design

Implemented through documentation:

- Problem statement.
- Product requirements.
- Phase roadmap.
- MVP boundaries.
- Demo flow.
- Known limitations and future path.

### Phase 1 - Prototype Foundation and Role-Based Shell

Implemented in the app:

- Vite and React frontend.
- TypeScript app structure.
- React Router routes.
- Protected dashboard route.
- Mock login and logout.
- Role-based dashboard routing.
- Auth context.
- Data context.
- Backend-backed workflow persistence and session restore through the API.

Key files:

- `frontend/src/App.tsx`
- `frontend/src/pages/Login.tsx`
- `frontend/src/context/AuthProvider.tsx`
- `frontend/src/context/DataProvider.tsx`
- `frontend/src/types/index.ts`

### Phase 2 - Goal Creation, Validation, and Manager Approval

Implemented in the app:

- Employee goal form.
- Draft saving.
- Submission for approval.
- Goal count validation.
- Minimum weightage validation.
- Total weightage validation.
- Required title and target validation.
- Manager pending approval list.
- Manager target and weightage edits.
- Approval and lock behavior.
- Return for rework with required feedback.
- Employee display of submitted, approved, and returned states.

Key files:

- `frontend/src/components/GoalForm.tsx`
- `frontend/src/components/ManagerReview.tsx`
- `frontend/src/pages/EmployeeDashboard.tsx`
- `frontend/src/pages/ManagerDashboard.tsx`

### Phase 3 - Achievement Tracking, Quarterly Check-ins, and Scoring

Implemented in the app:

- Quarterly check-in selector for Q1, Q2, Q3, and Q4.
- Employee actual achievement entry.
- Employee progress status entry.
- Check-in submission.
- Check-in submission timestamp.
- Manager check-in review.
- Manager check-in comments.
- Manager override score and override justification capture.
- Weighted overall score display in the employee check-in view.
- Score calculation for Numeric, Percentage, Timeline, and Zero-based goals.
- Baseline-aware numeric and percentage scoring.
- Lower-is-better numeric and percentage scoring.

Key files:

- `frontend/src/components/EmployeeCheckIn.tsx`
- `frontend/src/components/ManagerCheckInReview.tsx`
- `frontend/src/utils/scoreCalculator.ts`

### Phase 4 - Reporting, Analytics, and Governance

Implemented in the app:

- Admin dashboard.
- Total employee count.
- Submitted goal sheet count.
- Approved goal sheet count.
- Average approval turnaround.
- Goal alignment counts by thrust area.
- Check-in compliance counts by quarter.
- Report filters by manager, department, employee, cycle, status, quarter, thrust area, and audit action.
- Manager and department summaries.
- Returned goal analysis.
- Weighted score roll-ups.
- Detailed goal, check-in, score, override, and manager comment report.
- Persistent audit event model backed by the backend audit API.
- Audit event logging for submit, edit, return, approve, check-in, check-in review, and export actions.
- Detailed CSV export.
- Excel-compatible XLS export.
- Printable PDF export.
- Audit CSV export.

Key file:

- `frontend/src/pages/AdminDashboard.tsx`

### Phase 5 - Backend, Security, and Enterprise Authentication

Implemented capabilities:

- Fastify backend API under `backend/src`.
- Prisma PostgreSQL schema under `backend/prisma/schema.prisma`.
- Backend routes for auth, users, goal sheets, check-ins, audit events, and reports.
- Server-side validation with Zod.
- JWT authentication and backend role checks.
- Manager hierarchy authorization for manager-owned workflow actions.
- Server-side audit event writes for workflow and export actions.
- Microsoft Entra ID authorization-code flow with MSAL, PKCE, and provisioned object IDs.
- Frontend API client in `frontend/src/services/api.ts`.
- Frontend `AuthProvider` and `DataProvider` use backend APIs for auth and workflow data.
- CI workflow with PostgreSQL migrations, backend and frontend builds, integration tests, lint, and a browser workflow.
- Environment template in `backend/.env.example`.
- Named cycles, per-quarter windows, late submission flags, and optional goal templates by department.
- Admin-approved amendments that preserve the previous baseline, check-ins, and scores in append-only history.
- Shared filters for dashboard queries and CSV export. Optional UTC scheduled CSV generation and audited admin downloads.

Pilot acceptance:

- Configure the deployment database, verify a backup restore, and confirm readiness probes.
- Register the target Entra callback and verify live sign-in for each provisioned role.
- Agree on HR audit retention, report scheduling, and pilot workflow policies.

### Phase 6 - Integrations, Notifications, and Workflow Automation

Planned:

- HRIS or employee master data sync.
- Manager hierarchy sync.
- Email notifications.
- Microsoft Teams or Slack notifications.
- Check-in window reminders.
- Escalation workflows.
- Appraisal system import and export.

### Phase 7 - Intelligence, Scale, and Continuous Improvement

Planned:

- Goal recommendations.
- Alignment quality checks.
- Risk signals.
- Achievement trend analysis.
- Scoring anomaly detection.
- Executive dashboards.
- Performance optimization for larger organizations.

## 10. Business Rules to Preserve

Current enforced rules:

- A goal sheet may contain a maximum of 8 goals.
- Each goal must have at least 10 percent weightage.
- Total goal sheet weightage must equal exactly 100 percent.
- Goal title is required.
- Goal target is required.
- Manager feedback is required when returning a goal sheet.
- Approved sheets are locked from normal employee editing.
- Check-ins are available only for approved sheets.
- Check-in data is stored by quarter.
- Check-in submissions store a timestamp.
- Optional baselines are supported for numeric and percentage scoring.
- Lower-is-better metrics are supported for numeric and percentage scoring.
- Manager override scores and override justifications are supported during check-in review.
- Goal sheets carry a prototype cycle value.
- Mock users carry department values for Phase 4 department summaries.
- Audit events are persisted through backend audit storage.

Remaining policy decisions include goal start and end dates, employee acknowledgement for approved amendments, and audit retention. The pilot enforces override justification and opening dates, marks late check-ins, and archives approved baselines before reopening them.

## 11. Current Scoring Rules

Current implementation in `frontend/src/utils/scoreCalculator.ts`:

- `ZERO`: actual value of 0 scores 100 percent; any other value scores 0 percent.
- `TIMELINE`: actual date on or before target date scores 100 percent; later date scores 0 percent.
- `NUMERIC` and `PERCENTAGE` without baseline: score is `actual / target * 100`.
- `NUMERIC` and `PERCENTAGE` with baseline: score is calculated as progress from baseline to target.
- Lower-is-better metrics reverse the numeric or percentage scoring direction.
- Manager override score takes priority over the calculated score.
- Numeric and percentage scores are clamped from 0 percent to 200 percent.
- Missing or invalid data returns no score.

Important limitation:

- Cross-quarter trend indicators remain in Phase 7. The pilot records late submissions and requires a justification for score overrides.

## 12. Development Guidance

When changing code:

- Prefer existing React Context patterns unless the change justifies a new state model.
- Keep TypeScript types in `frontend/src/types/index.ts` aligned with UI behavior.
- Keep validation rules consistent between employee and manager workflows.
- Update documentation when phase scope or business rules change.
- Be explicit about prototype limitations.
- Avoid describing localStorage as a production workflow data store.
- Preserve the mock demo flow unless replacing it with a complete alternative.

When changing documentation:

- Use the standard phase model from this file.
- Distinguish implemented features from planned features.
- Keep terminology consistent:
  - Goal sheet.
  - Thrust area.
  - Unit of Measurement or UoM.
  - Weightage.
  - Approval.
  - Return for rework.
  - Quarterly check-in.
  - Manager feedback.
- Keep Markdown ASCII-only unless there is a clear reason to add special characters.

## 13. Recommended Manual QA Flow

Use this flow after significant changes:

1. Start the backend and frontend with `npm run dev:backend` and `npm run dev:frontend` after applying migrations.
2. Log in as Alice.
3. Create a goal sheet with invalid total weightage and confirm validation appears.
4. Correct total weightage to 100 percent and submit.
5. Log out and log in as Charlie.
6. Confirm Alice appears in pending approvals.
7. Return the sheet with feedback.
8. Log back in as Alice and confirm feedback appears.
9. Submit a corrected sheet.
10. Log in as Charlie and approve it.
11. Log in as Alice and submit a Q1 check-in.
12. Log in as Charlie and save a Q1 manager comment, with an override score if needed.
13. Log in as Diana and confirm filters, counts, alignment, compliance, turnaround, manager summaries, department summaries, returned-goal analysis, weighted rollups, persistent audit rows, CSV export, Excel export, PDF print export, and audit CSV export are available.

## 14. Known Limitations

- Hosted pilot deployment and real Entra tenant verification remain pending.
- The production audit-retention period remains an HR decision.
- HRIS, notifications, and reminder automation belong to Phase 6.
- Cross-cycle trends and recommendations belong to Phase 7.
- PDF export uses the browser print flow.

## 15. Documentation Set

Use the documents as follows:

- `6a06fcd06885a_AtomQuest_Hackathon_1.0_Problem_Statement_.md`: Strategic problem statement, value proposition, phase roadmap, risks, demo flow, and long-term direction.
- `PRD.md`: Product requirements, user journeys, business rules, phase-specific requirements, and acceptance criteria.
- `GEMINI.md`: AI assistant and maintainer context for working on the codebase.
- `README.md`: Local setup, demo workflow, and verification commands.
- `DEPLOYMENT.md`: Migration, identity, readiness, reporting, and recovery procedures.

---

<a name="product-requirements"></a>

**Source file** `PRD.md`

# Product Requirements Document: AtomQuest Goal Setting and Tracking Portal

## 1. Document Control

| Field | Value |
| --- | --- |
| Product | AtomQuest Goal Setting and Tracking Portal |
| Document Type | Product Requirements Document |
| Version | 2.0 |
| Prepared For | AtomQuest Hackathon 1.0 and post-hackathon product handoff |
| Current Status | Hackathon scope complete. Phase 5 pilot implementation available. Deployment acceptance pending. |
| Primary Platform | Web application |
| Current Persistence | PostgreSQL through Prisma. The server stores sessions, the browser holds the HttpOnly session cookie, and access tokens stay in memory. |

## 2. Product Overview

AtomQuest is a role-based web portal for goal setting, manager approval, quarterly achievement tracking, and performance visibility. It helps an organization move from manual goal tracking to a structured digital workflow where goals are measurable, validated, reviewed, locked, tracked, and eventually reported.

The current implementation uses React, Vite, React Router, and Context API backed by Fastify, Prisma, and PostgreSQL. The API persists the workflow, audit and amendment records, and scheduled reports. Microsoft Entra sign-in is implemented for provisioned users. Demo sign-in is available in development.

## 3. Problem Statement

Manual goal management creates fragmentation, delayed feedback, inconsistent scoring, and heavy HR administration. Employees may not know whether their goals are aligned. Managers may not review goals consistently. HR may struggle to know which teams have submitted, which managers are blocking approvals, and whether check-ins are happening on time.

AtomQuest solves this by creating a governed workflow for:

- Goal creation.
- Goal validation.
- Manager review.
- Approval or return for rework.
- Goal lock after approval.
- Quarterly achievement updates.
- Manager check-in feedback.
- Admin completion visibility.
- Future reporting, authentication, audit, and integrations.

## 4. Goals and Non-Goals

### 4.1 Product Goals

- Provide one structured system for employee goal sheets.
- Enforce consistent goal validation rules.
- Give managers a clear approval and feedback workflow.
- Enable quarterly progress tracking after approval.
- Calculate achievement scores from actuals and targets.
- Give admins visibility into completion and approval status.
- Create a scalable foundation for backend persistence, enterprise authentication, reporting, and analytics.

### 4.2 Current Prototype Goals

- Demonstrate the end-to-end role-based journey.
- Validate business rules through frontend behavior.
- Prove the data model and workflow before backend implementation.
- Support a polished hackathon demo with mock users and local persistence.

### 4.3 Non-Goals for the Original Hackathon Prototype

- Production authentication.
- Real database persistence.
- Server-side authorization.
- Server-side immutable audit log implementation.
- Enterprise SSO.
- HRIS integration.
- Notification delivery.
- Scheduled or backend-governed report delivery.
- Advanced analytics or AI recommendations.

## 5. Personas and Role Responsibilities

| Role | Description | Responsibilities | Current Implementation |
| --- | --- | --- | --- |
| Employee | Individual contributor who owns goals | Create goals, save drafts, submit for approval, update quarterly achievements, view feedback | Implemented |
| Manager L1 | Direct manager of employees | Review submitted goals, edit targets and weightage, approve, return with feedback, review check-ins | Implemented |
| Admin / HR | Process owner and governance stakeholder | Monitor submissions, approvals, completion, alignment, check-in compliance, exports, score rollups, returned sheets, summaries, and audit events | Implemented for prototype scope |
| Leadership | Strategic stakeholder | Review alignment, trends, and risk across teams | Planned |
| System Admin | Technical and operational owner | Configure cycles, users, roles, integrations, and data retention | Planned |

## 6. Project Phase Roadmap

| Phase | Name | Objective | Status |
| --- | --- | --- | --- |
| Phase 0 | Discovery, Problem Definition, and Solution Design | Define problem, users, workflow, rules, and MVP boundaries | Complete |
| Phase 1 | Prototype Foundation and Role-Based Shell | Build app shell, mock auth, role routing, shared state, and local persistence | Implemented |
| Phase 2 | Goal Creation, Validation, and Manager Approval | Enable goal sheet drafting, submission, manager review, return, approval, and lock | Implemented |
| Phase 3 | Achievement Tracking, Quarterly Check-ins, and Scoring | Enable quarterly actuals, status updates, score calculation, weighted scoring, manager comments, and score overrides | Complete for prototype scope |
| Phase 4 | Reporting, Analytics, and Governance | Add exports, richer dashboards, status filters, audit reports, compliance views, rollups, and summaries | Complete |
| Phase 5 | Backend, Security, and Enterprise Authentication | Add APIs, database, server RBAC, audit logs, SSO, and deployment hardening | Pilot implementation available. Hosted acceptance pending. |
| Phase 6 | Integrations, Notifications, and Workflow Automation | Add HRIS sync, org hierarchy sync, reminders, email, Teams or Slack workflows | Planned |
| Phase 7 | Intelligence, Scale, and Continuous Improvement | Add analytics, recommendations, risk signals, trend analysis, and scale readiness | Planned |

## 7. Functional Requirements by Phase

### 7.1 Phase 0 - Discovery, Problem Definition, and Solution Design

Requirements:

- Define the business problem and stakeholders.
- Identify user roles and permissions.
- Define core workflow states.
- Define goal sheet validation rules.
- Define supported units of measurement.
- Define hackathon MVP and future scope.
- Prepare documentation for delivery and handoff.

Acceptance criteria:

- The product problem is documented.
- The phase roadmap is documented.
- MVP and future scope are clearly separated.
- Demo flow and success criteria are available.

### 7.2 Phase 1 - Prototype Foundation and Role-Based Shell

Requirements:

- The application must run as a React and TypeScript web app.
- The app must support route protection for dashboard access.
- The app must provide mock login without requiring passwords.
- The app must route users by role:
  - Employee to Employee Dashboard.
  - Manager to Manager Dashboard.
  - Admin to Admin Dashboard.
- The Phase 1 prototype persisted active user and goal sheet state in browser localStorage.
- Phase 5 now keeps frontend session state in browser storage while moving goal workflow data to backend APIs.

Current implementation:

- `AuthProvider` manages mock login and logout.
- `DataProvider` manages goal sheet state through backend API persistence.
- `App.tsx` routes users through a protected dashboard route.
- Mock users are defined in `frontend/src/types/index.ts`.

Acceptance criteria:

- Users can log in as Alice, Bob, Charlie, or Diana.
- Each role sees the correct dashboard.
- Refreshing the browser does not immediately clear saved data.
- Logging out clears the active user session.

### 7.3 Phase 2 - Goal Creation, Validation, and Manager Approval

Requirements:

- Employees must be able to create a goal sheet.
- Employees must be able to save a draft.
- Employees must be able to submit goals for approval.
- Goals must include:
  - Title.
  - Thrust area.
  - Unit of measurement.
  - Optional baseline.
  - Target.
  - Weightage.
  - Optional lower-is-better flag.
  - Optional description field in the data model.
- Supported thrust areas must include:
  - Revenue Growth.
  - Operational Efficiency.
  - Customer Satisfaction.
  - Innovation.
  - Safety and Compliance.
- Supported UoM values must include:
  - Numeric.
  - Percentage.
  - Timeline.
  - Zero-based.
- Validation must enforce:
  - Maximum 8 goals.
  - Minimum 10 percent weightage per goal.
  - Total weightage exactly 100 percent.
  - Title required.
  - Target required.
- Managers must be able to view submitted goal sheets for their team members.
- Managers must be able to edit targets and weightage before approval.
- Managers must be able to approve valid sheets.
- Managers must be able to return sheets for rework.
- Return for rework must require feedback.
- Approved sheets must be locked from normal employee editing.
- Returned sheets must be editable by employees.

Current implementation:

- `GoalForm.tsx` handles employee goal creation and validation.
- `ManagerReview.tsx` handles review, target edits, weightage edits, approval, and return.
- `EmployeeDashboard.tsx` displays status and returned feedback.
- `ManagerDashboard.tsx` groups pending and reviewed goal sheets.

Acceptance criteria:

- Invalid weightage totals cannot be submitted.
- Goals below 10 percent weightage cannot be submitted.
- More than 8 goals cannot be added.
- Manager cannot approve an invalid weightage total.
- Manager feedback is required for return.
- Approved goal sheets display as locked to employees.

### 7.4 Phase 3 - Achievement Tracking, Quarterly Check-ins, and Scoring

Requirements:

- Employees must be able to access check-ins after goal sheet approval.
- Employees must be able to select Q1, Q2, Q3, or Q4.
- Employees must be able to enter actual achievement for each goal.
- Employees must be able to set progress status:
  - Not Started.
  - On Track.
  - Completed.
- Employees must be able to submit check-ins per quarter.
- Managers must be able to review submitted check-ins.
- Managers must be able to view target, actual, UoM, status, and score.
- Managers must be able to save quarterly check-in comments.
- The system must calculate achievement scores for supported UoM types.
- The system should support weighted overall score display.
- Managers should be able to override calculated scores with a justification.

Current scoring rules:

- Zero-based: score is 100 percent when actual is 0, otherwise 0 percent.
- Timeline: score is 100 percent when actual date is on or before target date, otherwise 0 percent.
- Numeric and percentage without baseline: score is `actual / target * 100`, clamped between 0 percent and 200 percent.
- Numeric and percentage with baseline: score is calculated as progress from baseline to target.
- Lower-is-better numeric and percentage goals are supported.
- Manager override score takes priority over calculated score when provided.
- Empty or invalid actuals return no score.

Current implementation:

- `EmployeeCheckIn.tsx` supports quarterly actual entry and submission.
- `EmployeeCheckIn.tsx` displays weighted overall score for the selected quarter.
- `ManagerCheckInReview.tsx` supports quarterly review, comments, override score, and override justification capture.
- `scoreCalculator.ts` computes achievement scores, baseline-aware scores, lower-is-better scores, and override scores.
- `GoalForm.tsx` captures optional baseline and lower-is-better configuration.

Acceptance criteria:

- Check-ins appear only for approved goal sheets.
- Employees can submit Q1 through Q4 check-ins.
- Managers can inspect submitted check-ins.
- Manager comments persist with the selected quarter.
- Scores appear consistently for valid actuals.
- The pilot enforces configured check-in windows and mandatory override justification, records late submissions, and locks employee edits after manager review. Cross-quarter trend indicators remain a Phase 7 item.

### 7.5 Phase 4 - Reporting, Analytics, and Governance

Requirements:

- Admins must be able to monitor goal sheet completion.
- Admins must be able to monitor approval status.
- Admins should be able to inspect audit activity.
- Managers should be able to view team-level summaries.
- HR should be able to export data for analysis.
- Reports should support filtering by manager, department, employee, status, cycle, quarter, thrust area, and audit action.

Implemented capabilities:

- `AdminDashboard.tsx` shows total employees, submitted goal sheets, approved sheets, and average approval turnaround.
- `AdminDashboard.tsx` shows goal alignment counts by thrust area.
- `AdminDashboard.tsx` shows check-in compliance by quarter.
- `AdminDashboard.tsx` provides filters for manager, department, employee, cycle, status, quarter, thrust area, and audit action.
- `AdminDashboard.tsx` provides manager-level summaries.
- `AdminDashboard.tsx` provides department-level summaries.
- `AdminDashboard.tsx` provides returned-goal analysis.
- `AdminDashboard.tsx` provides weighted score rollups.
- `AdminDashboard.tsx` provides detailed goal, check-in, score, override, and comment report rows.
- `AdminDashboard.tsx` provides detailed CSV export.
- `AdminDashboard.tsx` provides Excel-compatible XLS export.
- `AdminDashboard.tsx` provides printable PDF export.
- `AdminDashboard.tsx` provides audit CSV export.
- The admin dashboard loads filtered goal sheets and audit events from the reports API.
- The backend writes workflow and export audit events. PostgreSQL rejects edits and deletions of audit history.

Acceptance criteria:

- HR can identify missing submissions and pending manager approvals from status metrics and filters.
- HR can export detailed goal, check-in, score, comment, and audit data.
- Admins can inspect persistent server-side audit history for critical workflow changes.
- Leadership can inspect thrust-area alignment, compliance, manager summaries, department summaries, and weighted score rollups.
- Phase 4 prototype scope is 100% complete. (Production immutability, scheduled exports, and backend governance are tracked in Phase 5).

### 7.6 Phase 5 - Backend, Security, and Enterprise Authentication

Requirements:

- Replace localStorage with persistent backend storage.
- Provide APIs for:
  - Users.
  - Goal sheets.
  - Goals.
  - Check-ins.
  - Manager comments.
  - Audit events.
  - Reports.
- Add PostgreSQL or equivalent relational database.
- Add server-side validation for all business rules.
- Add role-based access control on the backend.
- Add manager hierarchy authorization.
- Add SSO through Microsoft Entra ID or equivalent identity provider.
- Add immutable audit event storage and make events server-enforced.
- Move reports and audit storage from localStorage to backend APIs.
- Add scheduled exports and report-level access controls.
- Add deployment environment configuration.
- Add CI checks for linting, type-checking, tests, and build.

Current implementation:

- `backend/src/app.ts` exposes Fastify API routes for auth, users, goal sheets, check-ins, reports, and audit events.
- `backend/prisma/schema.prisma` defines a PostgreSQL relational schema for users, goal sheets, goals, check-ins, achievements, and audit events.
- `backend/src/validators/index.ts` adds server-side validation for goal sheets, manager review, check-ins, and check-in review.
- `backend/src/middleware/auth.ts` enforces JWT authentication and role checks.
- Manager hierarchy authorization is enforced for manager review and check-in review services.
- Mock-user login issues backend JWTs and upserts local development users into the database.
- Microsoft Entra ID sign-in uses authorization code with PKCE, and the callback matches provisioned tenant object IDs. Target tenant sign-in still needs acceptance testing.
- Audit events are written server-side for submit, edit, return, approve, unlock, check-in, check-in review, and export actions.
- Frontend auth and workflow data now call backend APIs instead of persisting goal workflow data only in browser localStorage.
- `backend/.env.example` documents deployment environment variables.
- Committed migrations set up PostgreSQL and append-only history. CI provisions PostgreSQL and runs schema validation, builds, backend tests, frontend lint, and the browser workflow.
- Admins configure cycles and quarter windows, publish optional goal templates, and archive an approved sheet before reopening it with a reason.

Acceptance criteria:

- Data persists across browsers and devices.
- Users authenticate through enterprise identity.
- Employees cannot access other employees' private goal data.
- Managers can only access authorized team members.
- Admin access is controlled and auditable.
- Audit events are written for submit, return, approve, edit, unlock, and check-in actions.

### 7.7 Phase 6 - Integrations, Notifications, and Workflow Automation

Requirements:

- Integrate with HRIS or employee master data source.
- Sync manager hierarchy.
- Send notifications for:
  - Goal submission.
  - Goal return.
  - Goal approval.
  - Pending approval reminders.
  - Quarterly check-in opening.
  - Overdue check-ins.
- Support email notifications.
- Support Microsoft Teams or Slack notifications.
- Support reminder schedules and escalation rules.
- Provide import and export interfaces for appraisal systems.

Acceptance criteria:

- New employees and manager changes sync without manual entry.
- Users receive notifications at key workflow points.
- Admins can configure reminder timing.
- Failed integrations are visible to system owners.

### 7.8 Phase 7 - Intelligence, Scale, and Continuous Improvement

Requirements:

- Provide trend analysis across quarters and cycles.
- Identify goals at risk of missing targets.
- Suggest goal templates based on role or department.
- Highlight weak alignment to thrust areas.
- Detect scoring or weightage anomalies.
- Provide leadership heatmaps and executive summaries.
- Support large organization performance targets.
- Improve accessibility, responsiveness, and observability.

Acceptance criteria:

- Risk signals are explainable.
- Recommendation features are optional and manager-controlled.
- Reporting remains performant for large datasets.
- Data insights improve planning without reducing transparency.

## 8. Core User Journeys

### 8.1 Employee Goal Submission

1. Employee logs in.
2. Employee opens dashboard.
3. Employee creates or edits goals.
4. Employee confirms total weightage equals 100 percent.
5. Employee saves draft or submits for approval.
6. System stores the goal sheet and updates status.
7. Employee sees submitted status while waiting for manager review.

### 8.2 Manager Approval

1. Manager logs in.
2. Manager opens pending approvals.
3. Manager reviews submitted goal sheet.
4. Manager edits target or weightage if needed.
5. Manager approves valid sheet or returns it with feedback.
6. System updates the status and stores manager feedback or approval timestamp.

### 8.3 Employee Quarterly Check-in

1. Employee logs in after goal sheet approval.
2. Employee opens quarterly check-in.
3. Employee selects a quarter.
4. Employee enters actual achievement and status for each goal.
5. System calculates score where possible.
6. Employee submits check-in.
7. System stores check-in data by quarter.

### 8.4 Manager Check-in Review

1. Manager opens reviewed goal sheets.
2. Manager selects quarterly check-in for an approved employee sheet.
3. Manager selects the relevant quarter.
4. Manager reviews submitted actuals, statuses, and scores.
5. Manager adds structured feedback.
6. System saves the manager comment.

### 8.5 Admin Monitoring

1. Admin logs in.
2. Admin views total employees.
3. Admin views submitted and approved goal sheet counts.
4. Admin views average approval turnaround.
5. Admin reviews goal alignment by thrust area.
6. Admin reviews check-in compliance by quarter.
7. Admin exports current goal sheet data to CSV.
8. Admin inspects filtered, server-side audit history.
9. Admin configures cycles and templates or archives an approved baseline before reopening a sheet.

## 9. Data Model Requirements

### 9.1 User

Required fields:

- `id`
- `name`
- `role`
- `managerId` when the user reports to a manager
- `department`

Allowed roles:

- `EMPLOYEE`
- `MANAGER`
- `ADMIN`

### 9.2 Goal

Required fields:

- `id`
- `title`
- `description`
- `thrustArea`
- `uom`
- `baseline` when available
- `target`
- `weightage`
- `isShared` when the goal is managed as a shared KPI
- `isLowerBetter` when lower actuals should score better

Allowed UoM values:

- `NUMERIC`
- `PERCENTAGE`
- `TIMELINE`
- `ZERO`

### 9.3 Goal Sheet

Required fields:

- `id`
- `employeeId`
- `cycle`
- `status`
- `goals`
- `submittedAt`
- `approvedAt`
- `managerFeedback`
- `checkIns`

Allowed statuses:

- `DRAFT`
- `SUBMITTED`
- `APPROVED`
- `RETURNED`

### 9.4 Check-in

Required fields:

- `quarter`
- `achievements`
- `managerComment`
- `isSubmitted`
- `submittedAt`

Allowed quarters:

- `Q1`
- `Q2`
- `Q3`
- `Q4`

### 9.5 Achievement

Required fields:

- `actual`
- `status`
- `overrideScore`
- `overrideJustification`

Allowed progress statuses:

- `NOT_STARTED`
- `ON_TRACK`
- `COMPLETED`

### 9.6 Audit Event

Required fields:

- `id`
- `timestamp`
- `action`
- `actorId`
- `targetId`
- `details`

Supported prototype actions:

- `SUBMIT`
- `RETURN`
- `APPROVE`
- `EDIT`
- `UNLOCK`
- `CHECK_IN`
- `CHECK_IN_REVIEW`
- `EXPORT`

## 10. Business Rules

- A goal sheet must have no more than 8 goals.
- Every submitted goal must have a title and target.
- Every goal must have at least 10 percent weightage.
- Total goal sheet weightage must equal exactly 100 percent.
- Employees can edit draft and returned goal sheets.
- Submitted goal sheets wait for manager review.
- Approved goal sheets are locked from normal employee editing.
- Returned goal sheets must include manager feedback.
- Check-ins are available only after approval.
- Check-in data is stored by quarter.
- Manager check-in comments are stored by quarter.
- Numeric and percentage goals can use optional baselines.
- Numeric and percentage goals can be marked as lower-is-better.
- Managers can enter override scores and override justifications during check-in review.
- Named performance cycles can define one opening time and due time per quarter. A check-in submitted after the due time is accepted and marked late. Reviewing it locks employee edits.
- Department or organization goal templates are optional. An administrator must give a reason to reopen an approved sheet. Reopening archives the previous goals, check-ins, and scores before the employee edits a new draft.

## 11. Technical Requirements

### 11.1 Current Frontend

- React 19.
- TypeScript.
- Vite.
- React Router 7.
- Context API.
- Backend API persistence for workflow data.
- HttpOnly session cookie for restoration. The frontend holds access tokens in memory.
- CSS and inline styles.

### 11.2 Current Commands

From the repository root:

```bash
npm run install
npm run dev
npm run build
npm run lint
```

From the frontend folder:

```bash
npm install
npm run dev
npm run build
npm run lint
npm run preview
```

### 11.3 Production Technical Direction

- Fastify REST API on Node.js.
- PostgreSQL database.
- Prisma with committed migrations.
- Microsoft Entra ID for SSO.
- Server-side RBAC and manager hierarchy checks.
- Immutable audit event table.
- Reporting jobs or query views for admin dashboards.
- CI/CD pipeline for lint, type-check, test, build, and deploy.
- Monitoring, structured logs, and error tracking.

## 12. Reporting Requirements

Current:

- Total employees.
- Submitted goal sheets.
- Approved goal sheets.
- Average approval turnaround.
- Goal alignment by thrust area.
- Check-in compliance by quarter.
- Filters by manager, department, employee, cycle, status, quarter, thrust area, and audit action.
- Manager summary.
- Department summary.
- Returned goal analysis.
- Weighted score rollups.
- Detailed goal, check-in, score, override, and manager comment report.
- Detailed CSV export.
- Excel-compatible XLS export.
- Printable PDF export.
- Audit CSV export.
- Server-side audit events for submit, edit, return, approve, amendment, check-in, check-in review, and export actions.

The pilot includes filtered report queries, admin-only exports, scheduled CSV generation when configured, and append-only audit history. HRIS-backed departments and reporting hierarchy are Phase 6 work.

## 13. Security and Governance Requirements

Current pilot implementation:

- JWT-authenticated API requests check the active session and current role before enforcing employee, manager, and admin scope. Logout invalidates access immediately. Demo users are restricted to explicitly configured development environments.
- PostgreSQL persists workflow data and server-side sessions. Role protections and resource ownership are checked on the API.
- The database enforces append-only audit and amendment history. The production audit retention policy remains an HR decision.

Production:

- Authenticate all users through enterprise identity.
- Authorize all API requests server-side.
- Prevent employees from reading or editing others' data.
- Restrict manager access to assigned team members.
- Restrict admin actions to approved HR/system admin roles.
- Record audit events for sensitive actions.
- Validate all inputs server-side.
- Protect production deployments with HTTPS and secure environment configuration.

## 14. Success Metrics

Prototype success:

- Demo can complete employee, manager, and admin journeys.
- Validation prevents incorrect submissions.
- Goal approval and check-in flows persist in PostgreSQL.
- Phase 3 is complete for the prototype scope.
- Phase 4 is complete for the hackathon scope, with filtered reports, summaries, rollups, and CSV, Excel-compatible, printable PDF, and audit exports.
- Documentation clearly communicates completed and future phases.

Product success:

- More than 90 percent goal sheet submission by target date.
- More than 90 percent manager approval completion by target date.
- More than 80 percent quarterly check-in completion.
- Reduced HR manual consolidation time.
- Improved visibility into strategic goal alignment.
- Lower number of late-cycle goal disputes due to clearer approval history.

## 15. Dependencies and Assumptions

Dependencies:

- Employee and manager hierarchy source for production.
- HR policy for goal cycles and check-in windows.
- Identity provider for SSO.
- Agreement on scoring rules by UoM.
- Reporting requirements from HR and leadership.

Assumptions:

- Employees have one direct manager for the prototype.
- One active goal sheet per employee is sufficient for the prototype.
- The original hackathon used browser storage. The pilot uses PostgreSQL and server-side sessions.
- Current score calculation supports baseline, lower-is-better, weighted overall display, and manager overrides, but still needs production policy validation.
- Admin dashboard is a complete Phase 4 prototype, but production HR reporting still requires backend-backed data governance.

## 16. Open Questions

- Which cycle naming, assignment, and check-in policies should HR use in the pilot? The application supports named cycles and configured windows.
- Manager score overrides require a justification. HR still needs to agree on the scoring policy for the pilot.
- Should weightage edits after approval require employee acknowledgement?
- What exact server-side audit retention rules are mandatory for HR compliance?
- Which HRIS or employee directory should become the source of truth?
- Should exports be scheduled or only generated on demand?
- Should shared KPIs be mandatory for selected roles or optional templates?

## 17. Release Plan

### Hackathon Release

- Complete prototype flow.
- Polish documentation.
- Demonstrate core user journeys.
- Capture known limitations.

### Pilot Release

- Validate the implemented database migrations, Entra sign-in, access controls, append-only history, and report APIs in the target deployment.
- Agree on HR policies for audit retention and amendments before provisioning the pilot team.
- Pilot with a small team and verify the recovery procedure.

### Organization Release

- Add HRIS sync.
- Add notifications.
- Add admin reporting.
- Add manager hierarchy support.
- Add production monitoring and support model.

### Scale Release

- Add analytics and recommendations.
- Add multi-cycle history.
- Add executive dashboards.
- Optimize performance and reliability.

## 18. Appendix: Demo Users

| User | Role | Purpose |
| --- | --- | --- |
| Alice (Employee) | Employee | Create goals and submit check-ins |
| Bob (Employee) | Employee | Additional employee for manager view |
| Charlie (Manager L1) | Manager | Review employee goals and check-ins |
| Diana (Admin) | Admin | View organization-level overview |

No password is required in the current prototype. Users are selected from the login screen.
