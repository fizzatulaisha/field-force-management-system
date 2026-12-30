# FieldFlow — System Specification

## 1. Purpose

FieldFlow is a field-force scheduling and tracking application. Office users plan work at customer sites, assign each job to one field staff member for a scheduled date and time window, and monitor progress. Field staff use a responsive interface to view assignments and record outcomes.

## 2. Users and roles

| Role | Responsibilities |
|---|---|
| Administrator | Manage users and master data; access office-wide views |
| Planner | Manage customers/sites and plan or assign jobs |
| Field Staff | View own assignments, update job progress, submit reports, and share location while on duty |

Role-based access must be enforced by the API, not merely by hiding frontend controls.

## 3. Scope

### In scope
- JWT login and role-aware landing pages.
- Staff, customer, and site management.
- Job creation and assignment to one field staff member.
- Day/week schedule views and unassigned-job visibility.
- Dashboard counts for completed, in-progress, overdue, and unassigned jobs.
- Field staff daily job list and job details.
- Job status changes with an immutable status-history trail.
- Job report containing notes, at least one photo, and a customer signature image.
- Location pings while a field staff member is on duty.
- Offline report queue and idempotent retry.
- Swagger API documentation.

### Deliberately out of scope
- Skills-based staff matching.
- Route optimization and navigation.
- Billing, invoicing, payroll, and inventory.
- Automated customer notifications.
- Native iOS/Android applications.
- Real-time WebSocket streaming; the initial tracking design uses periodic location pings and polling.

## 4. Core data model

| Entity | Key fields | Purpose |
|---|---|---|
| User | user_id, full_name, email, password_hash, role, is_active, is_on_duty | Identity, access control, duty state |
| Customer | customer_id, name, contact_name, email, phone, address | Customer organization/contact |
| Site | site_id, customer_id, site_name, address, latitude, longitude | Customer work location |
| Job | job_id, site_id, title, description, assigned_to, created_by, scheduled_start, scheduled_end, priority, status | Scheduled unit of work |
| JobStatusHistory | history_id, job_id, old_status, new_status, changed_by, change_reason, changed_at | Append-only audit trail |
| JobReport | report_id, job_id, submitted_by, notes, photo_url, signature_url, submitted_at | Work evidence and outcome |
| LocationPing | ping_id, user_id, job_id, latitude, longitude, recorded_at, received_at | Staff location history |
| ApiIdempotencyKey | request_key, request_hash, report_id, created_at | Prevent duplicate report writes on retry |

### Design decisions
- A job references one site and at most one assigned field staff member.
- Customer and site are separate because one customer can have multiple service locations.
- Current job status is stored on `jobs` for efficient list/dashboard queries; every accepted transition is also appended to `job_status_history`.
- Reports are linked to a job and identify the submitting user. Photo and signature data URLs are stored in LONGTEXT fields for the local demonstration; a production deployment should use object storage.
- Location pings are append-only so the office can inspect the most recent known position and historical trail.
- `request_key` is unique so a retry of the same report cannot create a second report.

## 5. Job status state machine

![Job state diagram](diagrams/job-state.svg)

Allowed transitions:
- `CREATED → ASSIGNED`
- `ASSIGNED → STARTED`
- `STARTED → COMPLETED`
- `STARTED → FAILED` (a non-empty reason is required)

`COMPLETED` and `FAILED` are terminal states. The API must reject transitions outside this list, including attempting to start a completed job.

## 6. Architecture

![Architecture diagram](diagrams/architecture.svg)

- Presentation: Angular standalone components.
- API: ASP.NET Core controllers, JWT authentication, request validation, Swagger.
- Business layer: job status transition service and workflow logic.
- Data access: Dapper repositories behind the API layer.
- Persistence: MySQL.
- Offline reports: IndexedDB queue in the browser, retried using a stable idempotency key.

## 7. API surface

| Area | Endpoint | Purpose |
|---|---|---|
| Authentication | `POST /api/auth/login` | Obtain JWT |
| Users | `/api/users` | Manage staff accounts |
| Customers | `/api/customers` | Manage customers |
| Sites | `/api/sites` | Manage customer sites |
| Jobs | `/api/jobs` | Create/list jobs |
| Assignment | `PUT /api/jobs/{jobId}/assign` | Assign a field staff member |
| Staff jobs | `GET /api/jobs/staff/{staffId}?date=YYYY-MM-DD` | Daily field staff jobs |
| Planner jobs | `GET /api/jobs/planner` | Schedule query |
| Status | `PUT /api/jobs/{jobId}/status` | Enforce status transition |
| History | `GET /api/jobs/{jobId}/history` | Read status audit trail |
| Reports | `POST /api/reports` | Submit idempotent report (field staff only) |
| Duty | `PUT /api/users/{userId}/duty` | Start/stop field staff duty state |
| Location | `/api/location` | Submit and read location pings |
| Dashboard | `GET /api/dashboard/stats` | Summary counts |

Swagger is served by the API in the Development environment.

## 8. Reliability, security, and UX decisions

- Passwords are stored as password hashes, never plain text.
- JWT signing key and database password must be kept out of source control for deployment.
- API role checks are authoritative; frontend route visibility is not a security boundary.
- Status changes are transactional: update `jobs` and append history together.
- Report retries reuse the original `Idempotency-Key`.
- When offline, reports are kept in IndexedDB until a successful server response.
- Location should be sent only while the field staff member is on duty; browser permission is required.
- Every data screen should explicitly represent loading, empty, and error states.
- Destructive operations should ask for confirmation and successful saves should provide feedback.

## 9. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Network loss during report submission | Persist pending request locally and retry with same idempotency key |
| Duplicate report caused by retry | Unique idempotency key plus request payload hash |
| Invalid job transition | Central transition service and transactional status/history update |
| Unauthorized access | JWT validation and API role policies |
| Location permission denied | Show tracking unavailable state; do not fabricate coordinates |
| Large photo payloads | Use a dedicated file-storage service in a production extension |
| Stale map position | Show last-updated time and treat old pings as stale |
| API/database outage | Show an error state and preserve unsent reports locally |

## 10. Assumptions and known implementation boundaries

- All timestamps are stored in UTC; the UI converts them to the viewer's local timezone.
- Initial map tracking is periodic rather than continuous.
- The repository retains an older duplicate backend folder from the supplied archive; `FieldForce.API` is the active API project. Full build and end-to-end verification must be completed on the target machine before representing the implementation as fully compliant.
