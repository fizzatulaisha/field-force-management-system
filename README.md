# Field Force Management - Member 1 backend

## Stack
ASP.NET Core Web API, Dapper, MySQL, JWT, Swagger.

## Packages
From `backend/FieldForceManagement`:
```powershell
dotnet add package Dapper --version 2.1.100
dotnet add package MySqlConnector --version 2.6.2
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer --version 10.0.16
dotnet add package Swashbuckle.AspNetCore
```

## Configuration (do not commit secrets)
```powershell
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Database=field_force_db;User ID=ffms_user;Password=YOUR_PASSWORD;"
dotnet user-secrets set "Jwt:Key" "REPLACE_WITH_A_RANDOM_SECRET_AT_LEAST_32_BYTES_LONG"
dotnet user-secrets set "Jwt:Issuer" "FieldForceManagement"
dotnet user-secrets set "Jwt:Audience" "FieldForceManagementUsers"
```
Use a newly generated random key, not the placeholder.

## Database
Review `sql/schema.sql` with the team before running it. Do not run against a database containing existing tables without checking for schema differences. The jobs table is shared with Member 2.

## Run
```powershell
dotnet restore
dotnet build
dotnet run --urls "http://localhost:5297"
```
Swagger: `http://localhost:5297/swagger`

## Routes
- POST `/api/auth/login` (public)
- `/api/users` (ADMIN)
- `/api/customers` (ADMIN, PLANNER)
- `/api/sites` (ADMIN, PLANNER)
- `/api/jobs` (ADMIN, PLANNER)

Send login token as `Authorization: Bearer <token>`.

## First admin
Do not leave public user registration enabled. Create the first admin through a controlled bootstrap process or an existing trusted admin account. After that, all user CRUD routes are ADMIN-only.
