-- Migration Script: Convert questionnaire_language table into questionnaire.languages JSON column
-- Target Database: MySQL 8+

-- 1. Add languages JSON column to questionnaire table if it does not already exist
ALTER TABLE questionnaire
    ADD COLUMN IF NOT EXISTS languages JSON NULL;

-- 2. Migrate existing questionnaire_language records into questionnaire.languages JSON array
UPDATE questionnaire q
SET q.languages = (
    SELECT JSON_ARRAYAGG(
        JSON_OBJECT(
            'languageCode', LOWER(TRIM(ql.language_code)),
            'languageName', ql.language_name,
            'defaultLanguage', IF(ql.is_default = 1, TRUE, FALSE),
            'instructions', ql.instructions,
            'welcomeMessage', ql.welcome_message,
            'submitSuccessMessage', ql.submit_success_message
        )
    )
    FROM questionnaire_language ql
    WHERE ql.questionnaire_id = q.id
)
WHERE EXISTS (
    SELECT 1
    FROM questionnaire_language ql
    WHERE ql.questionnaire_id = q.id
);

-- Initialize empty JSON array for questionnaires without any configured languages
UPDATE questionnaire
SET languages = JSON_ARRAY()
WHERE languages IS NULL;

-- 3. Verify migrated records (run manually or via migration check)
-- Expected: 0 rows returned (every questionnaire with rows in questionnaire_language has matching count in JSON)
SELECT q.id AS questionnaire_id,
       COUNT(ql.id) AS old_count,
       JSON_LENGTH(q.languages) AS new_count
FROM questionnaire q
LEFT JOIN questionnaire_language ql ON ql.questionnaire_id = q.id
GROUP BY q.id, q.languages
HAVING old_count <> new_count;

-- 4. Drop the obsolete questionnaire_language table after successful verification
DROP TABLE IF EXISTS questionnaire_language;
