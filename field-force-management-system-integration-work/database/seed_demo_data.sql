USE field_force_db;

-- Local demonstration accounts. Change passwords before any non-local deployment.
INSERT INTO users (full_name, email, password_hash, phone, role, is_active, is_on_duty)
VALUES
('Avery Admin', 'admin@fieldflow.demo', 'AQAAAAIAAYagAAAAEIbR8KDy08UoINaShSfUbXDjby8LU0e4sfcrzsA2bNfpn0RlQNJ5d521dTfm4FZiAQ==', '03000000001', 'ADMIN', TRUE, FALSE),
('Jordan Planner', 'planner@fieldflow.demo', 'AQAAAAIAAYagAAAAEBPFTp8nVzzzolrFplJ2toEDnTcH7A/BPrK4EZpRKvZlNpSp9FSFD8t2BeOe42EQag==', '03000000002', 'PLANNER', TRUE, FALSE),
('Maya Reed', 'maya@fieldflow.demo', 'AQAAAAIAAYagAAAAENMzUwMzqPpGk2O2QDotgkeESpy08Xq1qG9IjssKaNyqzzme+llcckQcBLNF3twbJA==', '03000000003', 'FIELD_STAFF', TRUE, FALSE)
ON DUPLICATE KEY UPDATE email = VALUES(email), password_hash = VALUES(password_hash);

INSERT INTO customers (name, email, phone, address, is_active)
VALUES
('Northstar Facilities', 'ops@northstar.demo', '04200000001', 'Gulberg, Lahore', TRUE),
('Cedar Retail Group', 'support@cedar.demo', '04200000002', 'Johar Town, Lahore', TRUE)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO sites (customer_id, site_name, address, latitude, longitude, is_active)
SELECT c.customer_id, 'Northstar - Gulberg', 'Main Boulevard, Gulberg, Lahore', 31.5204, 74.3587, TRUE
FROM customers c WHERE c.email = 'ops@northstar.demo'
AND NOT EXISTS (SELECT 1 FROM sites s WHERE s.site_name = 'Northstar - Gulberg');

INSERT INTO sites (customer_id, site_name, address, latitude, longitude, is_active)
SELECT c.customer_id, 'Cedar - Johar Town', 'College Road, Johar Town, Lahore', 31.4697, 74.2728, TRUE
FROM customers c WHERE c.email = 'support@cedar.demo'
AND NOT EXISTS (SELECT 1 FROM sites s WHERE s.site_name = 'Cedar - Johar Town');


-- Demo jobs: stable lookup by title prevents duplicate rows on repeated seed runs.
INSERT INTO jobs
    (site_id, title, description, assigned_to, created_by, scheduled_start, scheduled_end, priority, status)
SELECT
    s.site_id, 'HVAC Preventive Inspection',
    'Inspect the HVAC unit, record operating condition and attach a completion report.',
    staff.user_id, planner.user_id, UTC_DATE() + INTERVAL 9 HOUR, UTC_DATE() + INTERVAL 10 HOUR,
    'HIGH', 'ASSIGNED'
FROM sites s
JOIN customers c ON c.customer_id = s.customer_id
JOIN users staff ON staff.email = 'maya@fieldflow.demo'
JOIN users planner ON planner.email = 'planner@fieldflow.demo'
WHERE s.site_name = 'Northstar - Gulberg'
AND NOT EXISTS (SELECT 1 FROM jobs j WHERE j.title = 'HVAC Preventive Inspection' AND j.scheduled_start >= UTC_DATE());

INSERT INTO job_status_history (job_id, old_status, new_status, changed_by, change_reason)
SELECT j.job_id, 'CREATED', 'ASSIGNED', planner.user_id, 'Initial demo assignment'
FROM jobs j
JOIN users planner ON planner.email = 'planner@fieldflow.demo'
WHERE j.title = 'HVAC Preventive Inspection'
AND NOT EXISTS (SELECT 1 FROM job_status_history h WHERE h.job_id = j.job_id AND h.new_status = 'ASSIGNED');
