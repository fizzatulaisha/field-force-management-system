
CREATE DATABASE IF NOT EXISTS field_force_db;
USE field_force_db;

-- 1. USERS
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role ENUM('ADMIN', 'PLANNER', 'FIELD_STAFF') NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_on_duty BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. CUSTOMERS
CREATE TABLE customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    contact_name VARCHAR(150) NULL,
    email VARCHAR(150),
    phone VARCHAR(20),
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. SITES
CREATE TABLE sites (
    site_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    site_name VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    latitude DECIMAL(10,7),
    longitude DECIMAL(10,7),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_sites_customer
        FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id)
        ON DELETE RESTRICT,

    INDEX idx_sites_customer (customer_id)
) ENGINE=InnoDB;

-- 4. JOBS
CREATE TABLE jobs (
    job_id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    assigned_to INT NULL,
    created_by INT NOT NULL,

    scheduled_start DATETIME NOT NULL,
    scheduled_end DATETIME NOT NULL,

    priority ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT')
        NOT NULL DEFAULT 'MEDIUM',

    status ENUM(
        'CREATED',
        'ASSIGNED',
        'STARTED',
        'COMPLETED',
        'FAILED'
    ) NOT NULL DEFAULT 'CREATED',

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_jobs_site
        FOREIGN KEY (site_id)
        REFERENCES sites(site_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_jobs_assigned_user
        FOREIGN KEY (assigned_to)
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_jobs_creator
        FOREIGN KEY (created_by)
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    INDEX idx_jobs_assigned_to (assigned_to),
    INDEX idx_jobs_status (status),
    INDEX idx_jobs_schedule (scheduled_start)
) ENGINE=InnoDB;

-- 5. JOB STATUS HISTORY
-- Member 2
CREATE TABLE job_status_history (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    old_status ENUM(
        'CREATED', 'ASSIGNED', 'STARTED', 'COMPLETED', 'FAILED'
    ) NULL,
    new_status ENUM(
        'CREATED', 'ASSIGNED', 'STARTED', 'COMPLETED', 'FAILED'
    ) NOT NULL,
    changed_by INT NOT NULL,
    change_reason VARCHAR(500) NULL,
    changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_history_job
        FOREIGN KEY (job_id)
        REFERENCES jobs(job_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_history_user
        FOREIGN KEY (changed_by)
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    INDEX idx_history_job (job_id)
) ENGINE=InnoDB;

-- 6. JOB REPORTS
-- Member 2
CREATE TABLE job_reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL UNIQUE,
    submitted_by INT NOT NULL,
    notes TEXT,
    photo_url LONGTEXT NULL,
    signature_url LONGTEXT NULL,
    submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_reports_job
        FOREIGN KEY (job_id)
        REFERENCES jobs(job_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_reports_user
        FOREIGN KEY (submitted_by)
        REFERENCES users(user_id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. LOCATION PINGS
-- Member 2
CREATE TABLE location_pings (
    ping_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    job_id INT NULL,
    latitude DECIMAL(10,7) NOT NULL,
    longitude DECIMAL(10,7) NOT NULL,
    recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_pings_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_pings_job
        FOREIGN KEY (job_id)
        REFERENCES jobs(job_id)
        ON DELETE RESTRICT,

    INDEX idx_pings_user_time (user_id, recorded_at),
    INDEX idx_pings_job (job_id)
) ENGINE=InnoDB;


-- Idempotency support for safe offline report retries.
CREATE TABLE IF NOT EXISTS api_idempotency_keys (
    request_key VARCHAR(100) NOT NULL,
    request_hash CHAR(64) NOT NULL,
    report_id INT DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (request_key),
    CONSTRAINT fk_idempotency_report
        FOREIGN KEY (report_id) REFERENCES job_reports(report_id)
) ENGINE=InnoDB;
