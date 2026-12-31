# Field Force Management System

A full-stack **Field Force Management System** designed to help organizations manage field operations, assign jobs, coordinate teams, and monitor work activities through a centralized web application.

The system uses **Angular** for the frontend and **ASP.NET Core Web API** for backend services, with **MySQL** as the database.

## Key Features

- **Authentication & Authorization** — Secure login using JWT authentication and role-based access.
- **Dashboard** — Centralized view of field operations and relevant activity information.
- **Customer Management** — Manage customer records and information.
- **Site Management** — Create and manage customer sites.
- **Job Management** — Create, assign, schedule, update, and track jobs.
- **Field Operations** — Support field staff workflows and job-related activities.
- **Reports** — Submit and manage field reports, including offline report queueing.
- **Location Tracking** — Support location updates for field operations.
- **API Documentation** — Explore backend endpoints through Swagger.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular, TypeScript, HTML, CSS |
| Backend | ASP.NET Core Web API, C# |
| Database | MySQL |
| Data Access | Dapper |
| Authentication | JWT |
| API Documentation | Swagger |
| Offline Support | IndexedDB |

## Project Structure

    Field-Force-Management-System/
    │
    ├── FieldForce.API/
    │   ├── Controllers/
    │   ├── Models/
    │   ├── Repositories/
    │   ├── Services/
    │   └── appsettings.json
    │
    ├── backend/
    │   └── FieldForceManagement/
    │
    ├── database/
    │   └── field_force_schema.sql
    │
    ├── src/
    │   └── app/
    │       ├── dashboard/
    │       ├── jobs/
    │       ├── field-app/
    │       └── services/
    │
    ├── public/
    ├── RUNNING_THE_PROJECT.md
    ├── package.json
    └── README.md

## Getting Started

### Prerequisites

Install the following before running the project:

- Node.js and npm
- Angular CLI
- .NET SDK
- MySQL Server
- MySQL Workbench (recommended)

### 1. Clone the Repository

    git clone https://github.com/fizzatulaisha/field-force-management-system.git
    cd field-force-management-system

### 2. Configure the Database

1. Start MySQL Server.
2. Open `database/field_force_schema.sql` in MySQL Workbench.
3. Execute the schema only if the database and its tables do not already exist.
4. Configure your local database connection in:

    FieldForce.API/appsettings.Development.json

Replace the database username and password with your local MySQL credentials.

**Important:** Keep database credentials and other secrets private. Do not commit them to GitHub.

### 3. Run the Backend

Open a terminal in the project root:

    cd FieldForce.API
    dotnet restore
    dotnet run --launch-profile http

The API runs at:

    http://localhost:5052

Swagger documentation:

    http://localhost:5052/swagger

### 4. Run the Frontend

Open a second terminal in the project root:

    npm install
    npm start

Open the application in your browser:

    http://localhost:4200

## Application Workflow

1. Authenticate using an existing active user account.
2. Access the dashboard according to the user's assigned role.
3. Manage customers and sites.
4. Create and schedule jobs using existing sites.
5. Assign jobs to field staff.
6. Manage field activities and submit reports.
7. Review operational information through the application.

**Note:** The database does not automatically seed demo accounts. Use an existing active account from the `users` table.

## Important Setup Notes

- Create at least one active customer before creating a site.
- A valid active site is required for job creation.
- The integrated frontend uses `FieldForce.API` on port `5052`.
- The separate `backend/FieldForceManagement` project is not the API used by the integrated frontend.
- Keep local configuration files, passwords, and JWT secrets out of version control.

## Project Documentation

For detailed local setup instructions and troubleshooting, see:

`RUNNING_THE_PROJECT.md`

## License

This project is developed for academic purposes. Licensing and reuse permissions should be established by the project contributors.