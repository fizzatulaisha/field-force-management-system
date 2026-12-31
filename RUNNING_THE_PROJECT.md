# Field Force Management System — Local Run Guide

This guide describes how to set up and run the integrated application from the repository root. The Angular frontend uses **FieldForce.API** on port **5052**. There is no separate backend project to start.

## 1. Prerequisites

Install:

- Node.js and npm
- .NET 10 SDK
- MySQL Server
- MySQL Workbench (recommended)

## 2. Configure MySQL

Start MySQL Server, then choose the setup path that matches your database.

### New database

1. Open and execute `database/field_force_schema.sql` in MySQL Workbench.
2. Execute `database/migrations/001_create_api_idempotency_keys.sql` once.

The first script creates the application tables. The second creates `api_idempotency_keys`, which is required for idempotent report submission.

### Existing database created from the older schema

Execute `database/migrations/002_align_existing_database_with_api.sql` exactly once. It adds the columns required by the current API and creates the idempotency table.

Do not run migration 002 on a fresh database created from the current schema. Do not run both migration 001 and migration 002 for the same fresh setup; migration 002 already creates the idempotency table.

## 3. Configure API secrets

The API reads `ConnectionStrings:DefaultConnection` and JWT settings from .NET configuration. Configure them locally with User Secrets; do not add credentials or signing keys to tracked files.

Open PowerShell at the repository root:

```powershell
cd FieldForce.API

dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Database=field_force_db;User ID=YOUR_MYSQL_USER;Password=YOUR_MYSQL_PASSWORD;"
dotnet user-secrets set "Jwt:Key" "REPLACE_WITH_A_RANDOM_SECRET_OF_AT_LEAST_32_BYTES"
dotnet user-secrets set "Jwt:Issuer" "FieldForceManagement"
dotnet user-secrets set "Jwt:Audience" "FieldForceManagement"
```

Replace the MySQL placeholders with your local credentials. Use a private random JWT signing key at least 32 bytes long. The issuer and audience configured here must match the values used when validating tokens.

## 4. Start the API

From the `FieldForce.API` directory:

```powershell
dotnet restore
dotnet run --launch-profile http
```

Expected local addresses:

- API: `http://localhost:5052`
- Swagger: `http://localhost:5052/swagger`

Swagger is enabled in the Development environment.

If the API exits, check the terminal for a MySQL connection error or missing/invalid JWT configuration.

## 5. Start Angular

Open a second PowerShell window at the repository root:

```powershell
npm install
npm start
```

Open `http://localhost:4200`. The API CORS policy is configured for this origin.

## 6. Initial data and workflow

The database does not automatically create demo accounts. Use an existing active account in the `users` table.

A typical workflow is:

1. Sign in with a valid account.
2. Create an active customer.
3. Create an active site for that customer.
4. Create a job using an existing active site.
5. Assign the job to an eligible field staff account.
6. Use the field staff workflow to update job activity and submit a report.

## 7. Troubleshooting

- **API cannot connect to MySQL:** Check that MySQL is running and the User Secrets connection string has the correct host, database, username, and password.
- **API exits due to JWT configuration:** Check that `Jwt:Key` is present and at least 32 bytes, and that issuer/audience values are configured.
- **Login returns 401:** Verify the email, password, and that the user is active. The database is not seeded with demo credentials.
- **Frontend cannot reach the API:** Confirm the API is running at `http://localhost:5052` and Angular at `http://localhost:4200`.
- **Report submission fails due to missing idempotency storage:** Confirm that the correct database setup path above was completed and that `api_idempotency_keys` exists.

When inspecting browser Developer Tools → Network, do not share passwords, JWT tokens, or database connection strings publicly.
