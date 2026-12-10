-- Plateforme : candidatures de cabinets, cabinets actifs (annuaire) et demandes de service des clients.
CREATE TABLE IF NOT EXISTS firm_applications (
    id uuid NOT NULL,
    status varchar(16) NOT NULL,
    firm_name varchar(200) NOT NULL,
    bar_association varchar(200) NOT NULL,
    license_number varchar(100) NOT NULL,
    registration_number varchar(100) NOT NULL,
    founded_year integer,
    address varchar(300) NOT NULL,
    city varchar(120) NOT NULL,
    country varchar(120) NOT NULL,
    phone varchar(40) NOT NULL,
    contact_email varchar(255) NOT NULL,
    website varchar(255),
    description varchar(1500),
    practice_areas varchar(500),
    admin_first_name varchar(120) NOT NULL,
    admin_last_name varchar(120) NOT NULL,
    admin_email varchar(255) NOT NULL,
    admin_phone varchar(40) NOT NULL,
    locale varchar(8) NOT NULL,
    submitted_at timestamp(6) NOT NULL,
    reviewed_at timestamp(6),
    reviewed_by varchar(64),
    rejection_reason varchar(1000),
    law_firm_id uuid,
    PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS firm_application_documents (
    application_id uuid NOT NULL,
    file_name varchar(255) NOT NULL,
    content_type varchar(120) NOT NULL,
    content bytea NOT NULL,
    PRIMARY KEY (application_id)
);
CREATE TABLE IF NOT EXISTS firms (
    id uuid NOT NULL,
    application_id uuid NOT NULL,
    name varchar(200) NOT NULL,
    bar_association varchar(200) NOT NULL,
    address varchar(300) NOT NULL,
    city varchar(120) NOT NULL,
    country varchar(120) NOT NULL,
    phone varchar(40) NOT NULL,
    contact_email varchar(255) NOT NULL,
    website varchar(255),
    description varchar(1500),
    practice_areas varchar(500),
    status varchar(16) NOT NULL,
    created_at timestamp(6) NOT NULL,
    PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS service_requests (
    id uuid NOT NULL,
    firm_id uuid NOT NULL,
    client_user_id varchar(64) NOT NULL,
    client_first_name varchar(120) NOT NULL,
    client_last_name varchar(120) NOT NULL,
    client_email varchar(255) NOT NULL,
    client_phone varchar(40),
    subject varchar(200) NOT NULL,
    message varchar(4000) NOT NULL,
    practice_area varchar(120),
    status varchar(16) NOT NULL,
    created_at timestamp(6) NOT NULL,
    decided_at timestamp(6),
    decided_by varchar(64),
    decision_note varchar(1000),
    PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS idx_firm_applications_status ON firm_applications (status);
CREATE INDEX IF NOT EXISTS idx_firm_applications_license ON firm_applications (license_number);
CREATE INDEX IF NOT EXISTS idx_firms_status ON firms (status);
CREATE INDEX IF NOT EXISTS idx_service_requests_firm ON service_requests (firm_id, status);
CREATE INDEX IF NOT EXISTS idx_service_requests_client ON service_requests (client_user_id);
