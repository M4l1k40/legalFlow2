ALTER TABLE documents
    ADD COLUMN IF NOT EXISTS uploaded_by_client_id uuid;

CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by_client_id
    ON documents (uploaded_by_client_id);
