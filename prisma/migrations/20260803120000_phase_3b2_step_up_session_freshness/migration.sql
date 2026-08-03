-- Phase 3B2 adds server-bound step-up, session freshness, and opaque session references.
-- Existing sessions retain their absolute expiry and baseline strength.

CREATE TYPE "StepUpPurpose" AS ENUM (
  'PHONE_DECRYPT',
  'SECURITY_ADMINISTRATION',
  'SESSION_REVOCATION',
  'SENSITIVE_EXPORT',
  'OTHER_APPROVED_SENSITIVE_ACTION'
);

ALTER TABLE "internal_user"
  ADD COLUMN "authorization_version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "security_stamp" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "sessions_valid_after" TIMESTAMPTZ(6) NOT NULL DEFAULT '1970-01-01 00:00:00+00';

ALTER TABLE "auth_session"
  ADD COLUMN "baseline_authentication_strength" "AuthenticationStrength",
  ADD COLUMN "step_up_verified_at" TIMESTAMPTZ(6),
  ADD COLUMN "step_up_expires_at" TIMESTAMPTZ(6),
  ADD COLUMN "step_up_purpose" "StepUpPurpose",
  ADD COLUMN "session_reference" UUID,
  ADD COLUMN "security_stamp_at_issue" INTEGER,
  ADD COLUMN "authorization_version_at_issue" INTEGER;

UPDATE "auth_session" session
SET "baseline_authentication_strength" = session."authentication_strength",
    "session_reference" = gen_random_uuid(),
    "security_stamp_at_issue" = users."security_stamp",
    "authorization_version_at_issue" = users."authorization_version"
FROM "internal_user" users
WHERE users."id" = session."internal_user_id";

ALTER TABLE "auth_session"
  ALTER COLUMN "baseline_authentication_strength" SET DEFAULT 'STANDARD',
  ALTER COLUMN "baseline_authentication_strength" SET NOT NULL,
  ALTER COLUMN "session_reference" SET NOT NULL,
  ALTER COLUMN "security_stamp_at_issue" SET NOT NULL,
  ALTER COLUMN "authorization_version_at_issue" SET NOT NULL;

ALTER TABLE "auth_session" DROP CONSTRAINT "auth_session_strength_check";
ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_strength_check"
CHECK (
  "baseline_authentication_strength" IN ('STANDARD', 'MFA')
  AND "authentication_strength" IN ('STANDARD', 'MFA', 'STEP_UP_VERIFIED')
);
ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_elevation_check"
CHECK (
  ("authentication_strength" <> 'STEP_UP_VERIFIED'
    AND "step_up_verified_at" IS NULL AND "step_up_expires_at" IS NULL AND "step_up_purpose" IS NULL)
  OR
  ("authentication_strength" = 'STEP_UP_VERIFIED'
    AND "step_up_verified_at" IS NOT NULL AND "step_up_expires_at" IS NOT NULL
    AND "step_up_purpose" IS NOT NULL
    AND "step_up_verified_at" >= "created_at"
    AND "step_up_expires_at" > "step_up_verified_at"
    AND "step_up_expires_at" <= "absolute_expires_at")
);
ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_freshness_version_check"
CHECK ("security_stamp_at_issue" > 0 AND "authorization_version_at_issue" > 0);
ALTER TABLE "internal_user" ADD CONSTRAINT "internal_user_freshness_version_check"
CHECK ("security_stamp" > 0 AND "authorization_version" > 0);

CREATE UNIQUE INDEX "auth_session_session_reference_key" ON "auth_session"("session_reference");
CREATE INDEX "auth_session_internal_user_freshness_idx"
ON "auth_session"("internal_user_id", "security_stamp_at_issue", "authorization_version_at_issue");
CREATE INDEX "auth_session_step_up_expires_at_idx" ON "auth_session"("step_up_expires_at");

CREATE TABLE "step_up_transaction" (
  "id" UUID NOT NULL,
  "state_hash" CHAR(64) NOT NULL,
  "nonce_hash" CHAR(64) NOT NULL,
  "pkce_verifier_ciphertext" VARCHAR(2048) NOT NULL,
  "pkce_verifier_iv" VARCHAR(64) NOT NULL,
  "pkce_verifier_auth_tag" VARCHAR(64) NOT NULL,
  "session_id" UUID NOT NULL,
  "internal_user_id" UUID NOT NULL,
  "external_identity_id" UUID NOT NULL,
  "purpose" "StepUpPurpose" NOT NULL,
  "required_strength" "AuthenticationStrength" NOT NULL DEFAULT 'STEP_UP_VERIFIED',
  "return_path" VARCHAR(512) NOT NULL,
  "locale" VARCHAR(2) NOT NULL,
  "status" "AuthTransactionStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "consumed_at" TIMESTAMPTZ(6),
  "failed_at" TIMESTAMPTZ(6),
  "failure_reason_code" VARCHAR(80),
  "correlation_id" VARCHAR(128) NOT NULL,
  "request_id" VARCHAR(128) NOT NULL,
  CONSTRAINT "step_up_transaction_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "step_up_transaction_expiry_check" CHECK ("expires_at" > "created_at"),
  CONSTRAINT "step_up_transaction_locale_check" CHECK ("locale" IN ('tr', 'ar', 'en')),
  CONSTRAINT "step_up_transaction_strength_check" CHECK ("required_strength" = 'STEP_UP_VERIFIED'),
  CONSTRAINT "step_up_transaction_return_path_check" CHECK (
    left("return_path", 1) = '/' AND left("return_path", 2) <> '//'
    AND position(E'\\' in "return_path") = 0
  ),
  CONSTRAINT "step_up_transaction_lifecycle_check" CHECK (
    ("status" = 'PENDING' AND "consumed_at" IS NULL AND "failed_at" IS NULL AND "failure_reason_code" IS NULL)
    OR ("status" = 'CONSUMED' AND "consumed_at" IS NOT NULL AND "failed_at" IS NULL AND "failure_reason_code" IS NULL)
    OR ("status" = 'FAILED' AND "consumed_at" IS NOT NULL AND "failed_at" IS NOT NULL AND "failure_reason_code" IS NOT NULL)
  )
);

CREATE UNIQUE INDEX "step_up_transaction_state_hash_key" ON "step_up_transaction"("state_hash");
CREATE INDEX "step_up_transaction_status_expires_at_idx" ON "step_up_transaction"("status", "expires_at");
CREATE INDEX "step_up_transaction_session_id_status_idx" ON "step_up_transaction"("session_id", "status");

ALTER TABLE "step_up_transaction" ADD CONSTRAINT "step_up_transaction_session_id_fkey"
FOREIGN KEY ("session_id") REFERENCES "auth_session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "step_up_transaction" ADD CONSTRAINT "step_up_transaction_internal_user_id_fkey"
FOREIGN KEY ("internal_user_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "step_up_transaction" ADD CONSTRAINT "step_up_transaction_external_identity_id_fkey"
FOREIGN KEY ("external_identity_id") REFERENCES "external_identity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
