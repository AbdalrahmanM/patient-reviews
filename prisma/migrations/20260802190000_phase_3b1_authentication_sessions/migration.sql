-- Phase 3B1 adds only server-side OIDC transaction and staff-session state.
-- All browser/provider secrets are hashed or authenticated-encrypted before persistence.

CREATE TYPE "AuthTransactionStatus" AS ENUM ('PENDING', 'CONSUMED', 'FAILED');

CREATE TABLE "auth_transaction" (
    "id" UUID NOT NULL,
    "state_hash" CHAR(64) NOT NULL,
    "nonce_hash" CHAR(64) NOT NULL,
    "pkce_verifier_ciphertext" VARCHAR(2048) NOT NULL,
    "pkce_verifier_iv" VARCHAR(64) NOT NULL,
    "pkce_verifier_auth_tag" VARCHAR(64) NOT NULL,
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
    CONSTRAINT "auth_transaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "auth_session" (
    "id" UUID NOT NULL,
    "internal_user_id" UUID NOT NULL,
    "external_identity_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "csrf_token_hash" CHAR(64) NOT NULL,
    "authentication_strength" "AuthenticationStrength" NOT NULL DEFAULT 'STANDARD',
    "locale" VARCHAR(2) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ(6) NOT NULL,
    "idle_expires_at" TIMESTAMPTZ(6) NOT NULL,
    "absolute_expires_at" TIMESTAMPTZ(6) NOT NULL,
    "rotated_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "revocation_reason_code" VARCHAR(80),
    "created_request_id" VARCHAR(128) NOT NULL,
    "created_correlation_id" VARCHAR(128) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "auth_session_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "auth_transaction" ADD CONSTRAINT "auth_transaction_expiry_check"
CHECK ("expires_at" > "created_at");

ALTER TABLE "auth_transaction" ADD CONSTRAINT "auth_transaction_locale_check"
CHECK ("locale" IN ('tr', 'ar', 'en'));

ALTER TABLE "auth_transaction" ADD CONSTRAINT "auth_transaction_return_path_check"
CHECK (left("return_path", 1) = '/' AND left("return_path", 2) <> '//' AND position(E'\\' in "return_path") = 0);

ALTER TABLE "auth_transaction" ADD CONSTRAINT "auth_transaction_lifecycle_check"
CHECK (
  ("status" = 'PENDING' AND "consumed_at" IS NULL AND "failed_at" IS NULL AND "failure_reason_code" IS NULL)
  OR ("status" = 'CONSUMED' AND "consumed_at" IS NOT NULL AND "failed_at" IS NULL AND "failure_reason_code" IS NULL)
  OR ("status" = 'FAILED' AND "consumed_at" IS NOT NULL AND "failed_at" IS NOT NULL AND "failure_reason_code" IS NOT NULL)
);

ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_expiry_check"
CHECK (
  "idle_expires_at" > "created_at"
  AND "absolute_expires_at" > "created_at"
  AND "idle_expires_at" <= "absolute_expires_at"
  AND "last_seen_at" >= "created_at"
  AND "rotated_at" >= "created_at"
);

ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_revocation_check"
CHECK (
  ("revoked_at" IS NULL AND "revocation_reason_code" IS NULL)
  OR ("revoked_at" IS NOT NULL AND "revocation_reason_code" IS NOT NULL)
);

ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_strength_check"
CHECK ("authentication_strength" IN ('STANDARD', 'MFA'));

ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_locale_check"
CHECK ("locale" IN ('tr', 'ar', 'en'));

ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_positive_version_check"
CHECK ("version" > 0);

CREATE UNIQUE INDEX "auth_transaction_state_hash_key" ON "auth_transaction"("state_hash");
CREATE INDEX "auth_transaction_status_expires_at_idx" ON "auth_transaction"("status", "expires_at");
CREATE UNIQUE INDEX "auth_session_token_hash_key" ON "auth_session"("token_hash");
CREATE INDEX "auth_session_internal_user_id_revoked_at_idle_expires_at_absolute_idx"
ON "auth_session"("internal_user_id", "revoked_at", "idle_expires_at", "absolute_expires_at");
CREATE INDEX "auth_session_external_identity_id_idx" ON "auth_session"("external_identity_id");
CREATE INDEX "auth_session_revoked_at_absolute_expires_at_idx" ON "auth_session"("revoked_at", "absolute_expires_at");

ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_internal_user_id_fkey"
FOREIGN KEY ("internal_user_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_external_identity_id_fkey"
FOREIGN KEY ("external_identity_id") REFERENCES "external_identity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
