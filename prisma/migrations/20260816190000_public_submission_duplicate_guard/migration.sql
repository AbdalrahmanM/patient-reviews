CREATE TABLE "public_submission_guard" (
  "id" UUID NOT NULL,
  "anonymous_client_hash" CHAR(64) NOT NULL,
  "qr_source_id" UUID NOT NULL,
  "response_id" UUID NOT NULL,
  "accepted_at" TIMESTAMPTZ(6) NOT NULL,
  "cooldown_expires_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "public_submission_guard_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "public_submission_guard_client_hash_check" CHECK (
    "anonymous_client_hash" ~ '^[0-9a-f]{64}$'
  ),
  CONSTRAINT "public_submission_guard_window_check" CHECK (
    "cooldown_expires_at" > "accepted_at"
  )
);

CREATE UNIQUE INDEX "public_submission_guard_response_id_key"
  ON "public_submission_guard"("response_id");
CREATE UNIQUE INDEX "public_submission_guard_anonymous_client_hash_qr_source_id_key"
  ON "public_submission_guard"("anonymous_client_hash", "qr_source_id");
CREATE INDEX "public_submission_guard_cooldown_expires_at_idx"
  ON "public_submission_guard"("cooldown_expires_at");

ALTER TABLE "public_submission_guard"
  ADD CONSTRAINT "public_submission_guard_qr_source_id_fkey"
  FOREIGN KEY ("qr_source_id") REFERENCES "qr_source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "public_submission_guard"
  ADD CONSTRAINT "public_submission_guard_response_id_fkey"
  FOREIGN KEY ("response_id") REFERENCES "survey_response"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
