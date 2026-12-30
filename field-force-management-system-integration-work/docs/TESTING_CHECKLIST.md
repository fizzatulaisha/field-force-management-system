# FieldFlow — Final Testing Checklist

Use this checklist on the same machine and database used for the demonstration. A checked box should mean the action was actually performed, not merely inspected.

## 1. Clean setup

- [ ] Install Node.js 24.15+ and npm 11+.
- [ ] Install .NET 10 SDK and MySQL 8+.
- [ ] Create a clean `field_force_db` by running `database/field_force_schema.sql`.
- [ ] Run `database/seed_demo_data.sql`.
- [ ] Confirm the three demo users can authenticate.
- [ ] Run `npm ci`, `npm run build`, and `npm test -- --watch=false`.
- [ ] Run `dotnet restore` and `dotnet build` inside `FieldForce.API`.

## 2. Authentication and roles

- [ ] Admin login opens the office dashboard.
- [ ] Planner login opens the office dashboard.
- [ ] Field staff login opens the responsive field workspace.
- [ ] Invalid credentials return an authentication error.
- [ ] Unauthenticated API requests to protected routes return 401.
- [ ] Field staff cannot read another staff member's jobs or change another staff member's job.
- [ ] Field staff cannot call office-only staff/customer/site management endpoints.

## 3. Office workflows

- [ ] Create and edit a customer; refresh and confirm persistence.
- [ ] Create and edit a site; refresh and confirm persistence.
- [ ] Create a job against an existing site with a valid date/time window.
- [ ] Confirm the created job is visible in the job list and schedule.
- [ ] Assign an unassigned job to a field staff member.
- [ ] Confirm the status history records the assignment.
- [ ] Confirm dashboard counters match the persisted jobs.

## 4. Field workflow

- [ ] Field staff sees only their own jobs for the selected date.
- [ ] Starting a job while off duty is rejected by the UI.
- [ ] Going on duty updates the user record in MySQL.
- [ ] Allow browser location permission and confirm a location ping is stored.
- [ ] Go off duty and confirm no further pings are sent.
- [ ] Start a job and confirm the API stores `STARTED` plus a history row.
- [ ] Complete a started job with notes, at least one photo, and a signature.
- [ ] Confirm the report and `COMPLETED` status are stored.
- [ ] Fail a started job without a reason and confirm validation rejects it.
- [ ] Fail a started job with a reason and confirm `FAILED` plus history are stored.
- [ ] Confirm terminal jobs cannot be started again.

## 5. Offline report retry

- [ ] Open a started job report and submit while offline.
- [ ] Confirm the report appears in the pending IndexedDB queue.
- [ ] Restore connectivity and confirm the same idempotency key is reused.
- [ ] Confirm the report is stored once and the queue item is removed after success.
- [ ] Retry the same request key with different data and confirm the API rejects it.

## 6. UX and responsive checks

- [ ] Check every data screen's loading, empty, and failed states.
- [ ] Check successful save feedback on every create/update flow.
- [ ] Check confirmation before deactivating a staff member.
- [ ] Open field workspace on a phone-sized viewport and verify one-handed controls.
- [ ] Check photo selection and signature canvas on an actual phone.
- [ ] Compare all main screens with the approved Figma design.

## 7. Documentation and demonstration

- [ ] Open Swagger and compare request/response contracts with real API responses.
- [ ] Confirm README setup steps work on a clean machine.
- [ ] Confirm architecture and state diagrams match the code.
- [ ] Confirm contribution statement accurately lists each member's work.
- [ ] Demonstrate office planning, assignment, field completion, report, and tracking in 5–10 minutes.
