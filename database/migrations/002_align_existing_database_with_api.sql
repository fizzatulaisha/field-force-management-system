USE field_force_db;

-- Apply once to an existing database created from the earlier schema.
-- If you created a fresh database from the updated field_force_schema.sql,
-- do not run this migration because these columns already exist.

ALTER TABLE job_status_history
    ADD COLUMN change_reason VARCHAR(500) NULL;

ALTER TABLE job_reports
    ADD COLUMN photo_url VARCHAR(1000) NULL,
    ADD COLUMN signature_url VARCHAR(1000) NULL;

ALTER TABLE location_pings
    ADD COLUMN received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE IF NOT EXISTS api_idempotency_keys (
    request_key VARCHAR(100) NOT NULL,
    request_hash CHAR(64) NOT NULL,
    report_id INT DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (request_key),
    CONSTRAINT fk_idempotency_report
        FOREIGN KEY (report_id)
        REFERENCES job_reports(report_id)
);
