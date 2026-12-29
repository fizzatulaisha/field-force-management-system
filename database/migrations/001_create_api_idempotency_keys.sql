
USE field_force_db;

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
