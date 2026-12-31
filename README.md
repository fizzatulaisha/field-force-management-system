# Field Force Management System

A full-stack **Field Force Management System** for managing customers, sites, jobs, field teams, reports, and field activity from a centralized web application.

The integrated application uses **Angular** for the frontend, **ASP.NET Core Web API** for backend services, and **MySQL** with **Dapper** for data access.

## Key Features

- **Authentication and authorization:** JWT-based login and role-aware access for Admin, Planner, and Field Staff.
- **Dashboard:** Operational overview and role-relevant information.
- **Customer and site management:** Maintain customers and their work locations.
- **Job management:** Create, schedule, assign, and track jobs.
- **Field operations:** Support staff workflows, duty status, and location updates.
- **Reports:** Submit job reports with an idempotency key and support offline report queueing.
- **Offline support:** Queue eligible work locally using IndexedDB and synchronize when connectivity returns.
- **API documentation:** Explore endpoints through Swagger in the Development environment.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular, TypeScript, HTML, CSS |
| Backend | ASP.NET Core Web API, C# |
| Database | MySQL |
| Data access | Dapper, MySqlConnector |
| Authentication | JWT |
| API documentation | Swagger / Swashbuckle |
| Offline support | IndexedDB |

## Project Structure

```text
Field-Force-Management-System/
├── FieldForce.API/       # Integrated ASP.NET Core API
├── database/
│   ├── field_force_schema.sql
│   └── migrations/
├── public/
├── src/                  # Angular application
├── package.json
├── RUNNING_THE_PROJECT.md
└── README.md
```

The Angular application connects to **FieldForce.API**. There is no separate standalone backend project in the current submission.

## Prerequisites

- Node.js and npm
- .NET 10 SDK
- MySQL Server (MySQL Workbench is recommended)
- Git

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/fizzatulaisha/field-force-management-system.git
cd field-force-management-system
```

### 2. Create the database

For a new database:

1. Start MySQL Server.
2. Execute `database/field_force_schema.sql` in MySQL Workbench.
3. Execute `database/migrations/001_create_api_idempotency_keys.sql` once. This creates the table used to make report submissions idempotent.

For an existing database created from the older schema, execute `database/migrations/002_align_existing_database_with_api.sql` once instead. That migration adds the required columns and creates the idempotency table. Do not run migration 002 against a fresh database created from the current schema.

### 3. Configure local API settings

The API reads its database connection string and JWT settings from .NET configuration. Keep these values local; do not commit passwords or signing keys.

From the repository root, set the values using .NET User Secrets:

```powershell
cd FieldForce.API
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Database=field_force_db;User ID=YOUR_MYSQL_USER;Password=YOUR_MYSQL_PASSWORD;"
dotnet user-secrets set "Jwt:Key" "REPLACE_WITH_A_RANDOM_SECRET_OF_AT_LEAST_32_BYTES"
dotnet user-secrets set "Jwt:Issuer" "FieldForceManagement"
dotnet user-secrets set "Jwt:Audience" "FieldForceManagement"
```

Use the same JWT issuer and audience values expected by your local configuration. Generate a private, sufficiently long signing key for local development; never publish it.

### 4. Run the backend

From the `FieldForce.API` directory:

```powershell
dotnet restore
dotnet run --launch-profile http
```

The API listens at `http://localhost:5052`. Swagger is available at `http://localhost:5052/swagger` while running in the Development environment.

### 5. Run the frontend

Open a second terminal at the repository root:

```powershell
npm install
npm start
```

Open `http://localhost:4200` in your browser.

## Initial Data and Application Workflow

The database does not automatically seed demo accounts. Sign in with an existing active account in the `users` table.

A typical setup/workflow is:

1. Sign in with an account that has the appropriate role.
2. Create an active customer.
3. Create an active site for that customer.
4. Create and schedule a job using the active site.
5. Assign the job to an eligible field staff member.
6. Use the field staff workflow to update job activity and submit a report.
7. Review operational and location information according to the account's role.

## Important Notes

- The integrated frontend uses `FieldForce.API` on port `5052`.
- Start Angular on port `4200` so it matches the API's configured CORS origin.
- Configure database credentials and JWT values locally with User Secrets.
- Do not commit passwords, JWT keys, access tokens, or production connection strings.
- For detailed setup and troubleshooting, see [RUNNING_THE_PROJECT.md](RUNNING_THE_PROJECT.md).

## License

This project is developed for academic purposes. Licensing and reuse permissions should be established by the project contributors.
