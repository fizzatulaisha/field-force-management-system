# FieldFlow — Field Force Scheduling & Tracking

Angular + ASP.NET Core Web API + Dapper + MySQL. This repository is based on the supplied integration ZIP. The duplicate `backend/FieldForceManagement` project is retained for reference; **use `FieldForce.API` as the active API project** because it contains the wider set of controllers and services used by the current frontend.

## Technology

- Frontend: Angular standalone components, TypeScript, RxJS
- Backend: ASP.NET Core Web API (`net10.0`), C#, Dapper, MySqlConnector
- Database: MySQL 8+
- Authentication: JWT bearer tokens
- API contract: Swagger / OpenAPI
- Offline reports: IndexedDB queue + `Idempotency-Key`

## Requirements

- Node.js 24.15+ (Angular 22 toolchain requirement), npm 11+
- .NET 10 SDK
- MySQL 8+
- Git

## 1. Database setup

1. Start MySQL.
2. Open MySQL Workbench or a MySQL terminal.
3. Run `database/field_force_schema.sql`.
4. Run `database/seed_demo_data.sql`.

The seed script creates these local demo accounts:

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@fieldflow.demo` | `Admin@12345` |
| Planner | `planner@fieldflow.demo` | `Planner@12345` |
| Field Staff | `maya@fieldflow.demo` | `Maya@12345` |

These are development-only credentials. Do not use them in a deployed environment.

If you already created the database using an older version of the schema, take a backup first. Apply only the migrations that are missing from that database, in numeric order (`002`, `003`, `004`). Do not run these migrations after creating a fresh database from the updated `field_force_schema.sql`.

## 2. Configure and run the API

The active API project is `FieldForce.API`.

`FieldForce.API/appsettings.json` contains a local MySQL connection string and a development-only JWT signing key. Change the MySQL password to match your local installation. For anything beyond local development, provide the connection string and JWT key through environment variables / secret storage rather than committing credentials.

From the repository root:

```powershell
cd FieldForce.API
dotnet restore
dotnet run --launch-profile http
```

API base URL: `http://localhost:5052`  
Swagger: `http://localhost:5052/swagger`

The API expects the database name `field_force_db`.

## 3. Run the Angular frontend

Open a second terminal at the repository root:

```powershell
npm install
npm start
```

Open `http://localhost:4200`.

The frontend API URL is configured in:
- `src/environments/environment.ts`
- `src/environments/environment.development.ts`

Both currently point to `http://localhost:5052/api`.

## 4. Main user flows

### Office / planner
- Sign in as administrator or planner.
- View dashboard and job scheduling screens.
- Manage customers, sites, and staff where permitted.
- Create and assign jobs.
- Inspect the live-map and schedule screens.

### Field staff
- Sign in using the Field Staff demo account.
- Open the field app and review assigned jobs.
- Use on-duty controls and job/report interactions.
- Reports are queued in IndexedDB when the browser is offline; the same idempotency key is reused for retry.

## 5. Repository map

```text
FieldForce.API/             Active ASP.NET Core API
  Controllers/              HTTP endpoints
  Data/                     MySQL connection factory
  Models/                   Request and response models
  Repositories/             Dapper data access
  Services/                 Business rules (job status transitions)
database/
  field_force_schema.sql    Fresh-install schema
  seed_demo_data.sql        Local demo data
  migrations/               One-time schema upgrades
src/app/
  dashboard/                Office dashboard
  customers/                Customer screens
  sites/                    Site screens
  staff/                    Staff screens
  jobs/                     Job management
  schedule/                 Day/week planning
  live-map/                 Staff map screen
  field-app/                Responsive field workflow
  services/                 API and offline queue services
docs/diagrams/              Architecture and job state diagrams
```

## 6. Architecture and business rules

- Angular components handle presentation and user interaction.
- Controllers expose REST endpoints and validate request shape.
- Services contain business rules such as permitted job status transitions.
- Repositories use Dapper for SQL access.
- MySQL stores users, customers, sites, jobs, immutable status history, reports, and location pings.
- Job status lifecycle: `CREATED → ASSIGNED → STARTED → COMPLETED` or `FAILED`. Failed transitions must be rejected by the API.
- See `docs/diagrams/architecture.svg` and `docs/diagrams/job-state.svg`.

## 7. Verification before submission

The source has been updated to connect the field workflow to persisted job-status transitions, duty-state changes, browser geolocation pings, report submission/retry, and customer/site/staff create-update flows. The API also applies role checks to the principal office and field endpoints. These changes still require a full build and live integration run on a machine with the required toolchain; this environment did not have the .NET SDK and its Node version was below Angular 22's minimum, so a successful end-to-end build is not claimed here.

Run the automated build checks from the repository root:

```powershell
npm ci
npm run build
npm test -- --watch=false
cd FieldForce.API
dotnet restore
dotnet build
```

Then follow `docs/TESTING_CHECKLIST.md` for MySQL, API, role, field workflow, offline retry, and responsive-screen checks. Swagger is available at `http://localhost:5052/swagger` while the API runs in Development.

### Implementation boundaries to be aware of

- The supplied ZIP did not contain a `.git` directory, so this package cannot preserve the original repository commit history. Copy the updated files into the group's existing Git working copy and commit them there; do not submit a newly fabricated history. Complete `CONTRIBUTION_STATEMENT.md` with the actual group members and their verified work.
- The active backend is `FieldForce.API`. `backend/FieldForceManagement` is an older duplicate retained from the supplied archive and is not the project to run.
- Report photos and signatures are currently stored as data URLs in MySQL `LONGTEXT` fields. This satisfies a local demonstration flow but is not a production file-storage architecture.
- Location sharing requires browser location permission and a secure context (localhost is accepted by modern browsers). It sends a ping every 30 seconds while on duty.
- The live map screen polls the latest stored position; it is not a continuous WebSocket feed.
- Compare the running UI with the shared Figma file before submission. Visual equivalence cannot be certified from source code alone.

Never commit production passwords, signing keys, or private user data.
