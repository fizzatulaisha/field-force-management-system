# Field Force Management System — local run guide

**Verification note:** I corrected the source-level integration issues, but this execution environment does not have the .NET SDK and could not complete the Angular dependency install. So I cannot honestly label the application runtime-tested here. Follow the local run steps below and check the API/Angular terminal output before submitting.

This archive keeps the existing Angular UI and styles. The integrated application uses **FieldForce.API** (port **5052**) as its API. Do not start `backend/FieldForceManagement` on port 5297 for this frontend: that is the separate backend-core project and does not expose the complete set of routes used by the UI.

## 1. Configure MySQL

1. Start MySQL Server.
2. For a **new** database, open `database/field_force_schema.sql` in MySQL Workbench and execute it once. Do not rerun it over an existing database.
3. If you are keeping an **existing database created from the older schema**, execute `database/migrations/002_align_existing_database_with_api.sql` exactly once in MySQL Workbench. Do not run this migration after creating a fresh database from the updated schema.
4. Open `FieldForce.API/appsettings.Development.json`.
5. Replace `YOUR_MYSQL_PASSWORD` with the password for your local MySQL user. If your MySQL username is not `root`, update `User ID` too.
5. Keep this file local. It is excluded by `.gitignore` and should not be committed.

The API does not create demo accounts automatically. Log in with a user already present in the `users` table. The sample account labels shown on the login page are UI examples, not seeded credentials.

## 2. Start the API

Open PowerShell in the project root:

```powershell
cd FieldForce.API
dotnet restore
dotnet run --launch-profile http
```

The API should listen at `http://localhost:5052`; Swagger is at `http://localhost:5052/swagger`.

If the API stops immediately, check the terminal for a MySQL connection or JWT configuration error. The development JWT key is local-only and must not be used in production.

## 3. Start Angular

Open a **second** PowerShell window in the project root:

```powershell
npm install
npm start
```

Open `http://localhost:4200`.

## 4. Functional notes

- Login stores the JWT and user identity in browser storage. The client accepts both flat and nested login response shapes.
- Site creation requires at least one active customer. Create a customer first (Admin account), then create a site.
- Job creation requires an existing active site. Select the site in the job form; the selected database `siteId` is sent to the API.
- Planner accounts can read customers and users to populate the site/job forms. Only Admin accounts can create/update/deactivate customers and users.
- If login returns 401, verify the email, password, and `is_active` value in the `users` table. A 401 means the API was reached; it is not a frontend connection error.

## 5. If a feature still fails

Check that the API is running on port 5052 and Angular on port 4200. In the browser Developer Tools → Network, inspect the failed `/api/...` request and the response body. Do not share passwords, JWT tokens, or database connection strings publicly.
