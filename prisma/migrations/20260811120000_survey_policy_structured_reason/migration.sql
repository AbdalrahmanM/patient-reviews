ALTER TABLE "survey_conditional_policy"
ADD COLUMN "structured_reason_question_id" UUID;

CREATE INDEX "survey_conditional_policy_structured_reason_question_id_idx"
ON "survey_conditional_policy"("structured_reason_question_id");

ALTER TABLE "survey_conditional_policy"
ADD CONSTRAINT "survey_conditional_policy_structured_reason_question_id_fkey"
FOREIGN KEY ("structured_reason_question_id") REFERENCES "survey_question"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
