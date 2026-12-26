ALTER TABLE feedback_submission
    ADD COLUMN IF NOT EXISTS respondent_name VARCHAR(150),
    ADD COLUMN IF NOT EXISTS mobile_number VARCHAR(20),
    ADD COLUMN IF NOT EXISTS questionnaire_code VARCHAR(100),
    ADD COLUMN IF NOT EXISTS submission_status VARCHAR(30) DEFAULT 'SUBMITTED';
