USE field_force_db;

ALTER TABLE customers
    ADD COLUMN contact_name VARCHAR(150) NULL AFTER name;
