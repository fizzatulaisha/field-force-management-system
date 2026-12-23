# FieldFlow — Field Force Management System (Frontend)

Angular standalone frontend for FieldFlow with role-based views (Planner/Administrator dashboard and Field Staff app), JWT bearer interceptor, and IndexedDB-backed offline report queueing.

## Tech Stack
- Angular (standalone components), TypeScript, CSS / Tailwind CSS
- IndexedDB (`OfflineQueueService`, `OfflineSyncService`, `RequestIdService`)
- Backend API: ASP.NET Core (`http://localhost:5052/api` active; `https://localhost:7127/api` reference)

## Local Setup
1. Open the project folder (`fieldflow-frontend`)[cite: 3] and install dependencies:
   ```powershell
   npm install