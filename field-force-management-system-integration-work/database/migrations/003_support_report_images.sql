USE field_force_db;

-- Data URLs captured by the responsive field app can exceed 1,000 characters.
ALTER TABLE job_reports
    MODIFY photo_url LONGTEXT NULL,
    MODIFY signature_url LONGTEXT NULL;
