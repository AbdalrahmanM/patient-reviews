-- CreateEnum
CREATE TYPE "InternalUserStatus" AS ENUM ('ACTIVE', 'DISABLED');

-- CreateEnum
CREATE TYPE "ExternalIdentityProvider" AS ENUM ('MICROSOFT_ENTRA');

-- CreateEnum
CREATE TYPE "ExternalIdentityStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "CatalogStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "ScopeType" AS ENUM ('GLOBAL', 'ORGANIZATION', 'DEPARTMENT', 'UNIT', 'FLOOR', 'LOCATION', 'QR_SOURCE', 'OBJECT');

-- CreateEnum
CREATE TYPE "EligibilityStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "DataClassification" AS ENUM ('INTERNAL', 'CONFIDENTIAL', 'RESTRICTED_SENSITIVE');

-- CreateEnum
CREATE TYPE "AuditActorType" AS ENUM ('PUBLIC', 'STAFF', 'SYSTEM', 'WORKER', 'INTEGRATION');

-- CreateEnum
CREATE TYPE "AuditOutcome" AS ENUM ('SUCCESS', 'DENIED', 'FAILED');

-- CreateEnum
CREATE TYPE "AuthenticationStrength" AS ENUM ('STANDARD', 'MFA', 'STEP_UP_VERIFIED');

-- CreateEnum
CREATE TYPE "AuditSourceChannel" AS ENUM ('PATIENT_WEB', 'STAFF_WEB', 'API', 'WORKER', 'INTEGRATION');

-- CreateEnum
CREATE TYPE "AuditOutboxState" AS ENUM ('PENDING', 'CLAIMED', 'DELIVERED', 'TERMINAL_FAILURE');

-- CreateTable
CREATE TABLE "internal_user" (
    "id" UUID NOT NULL,
    "status" "InternalUserStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "disabled_at" TIMESTAMPTZ(6),
    "disabled_reason_code" VARCHAR(80),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "internal_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "external_identity" (
    "id" UUID NOT NULL,
    "internal_user_id" UUID NOT NULL,
    "provider" "ExternalIdentityProvider" NOT NULL,
    "tenant_id" UUID NOT NULL,
    "external_subject_id" UUID NOT NULL,
    "status" "ExternalIdentityStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_observed_at" TIMESTAMPTZ(6),
    "deactivated_at" TIMESTAMPTZ(6),

    CONSTRAINT "external_identity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role" (
    "id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_system" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permission" (
    "id" UUID NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "description" VARCHAR(240) NOT NULL,
    "data_class" "DataClassification" NOT NULL,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_system" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permission" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "granted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permission_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "user_assignment" (
    "id" UUID NOT NULL,
    "internal_user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "expires_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "revoked_by_id" UUID,
    "revocation_reason_code" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" UUID NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "user_assignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_scope" (
    "id" UUID NOT NULL,
    "assignment_id" UUID NOT NULL,
    "scope_type" "ScopeType" NOT NULL,
    "scope_reference_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assignment_scope_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_permission" (
    "id" UUID NOT NULL,
    "assignment_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "reason_code" VARCHAR(80) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" UUID NOT NULL,

    CONSTRAINT "assignment_permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "explicit_deny" (
    "id" UUID NOT NULL,
    "internal_user_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "scope_type" "ScopeType" NOT NULL,
    "scope_reference_id" UUID,
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "expires_at" TIMESTAMPTZ(6),
    "reason_code" VARCHAR(80) NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "revoked_by_id" UUID,
    "revocation_reason_code" VARCHAR(80),

    CONSTRAINT "explicit_deny_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctor_data_eligibility" (
    "id" UUID NOT NULL,
    "internal_user_id" UUID NOT NULL,
    "status" "EligibilityStatus" NOT NULL DEFAULT 'ACTIVE',
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "expires_at" TIMESTAMPTZ(6),
    "reason_code" VARCHAR(80) NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "revoked_by_id" UUID,
    "revocation_reason_code" VARCHAR(80),

    CONSTRAINT "doctor_data_eligibility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_event" (
    "id" UUID NOT NULL,
    "schema_version" INTEGER NOT NULL,
    "occurred_at_utc" TIMESTAMPTZ(6) NOT NULL,
    "actor_type" "AuditActorType" NOT NULL,
    "actor_id" UUID,
    "action" VARCHAR(120) NOT NULL,
    "target_type" VARCHAR(80) NOT NULL,
    "target_id" UUID,
    "scope_type" "ScopeType",
    "scope_id" UUID,
    "outcome" "AuditOutcome" NOT NULL,
    "reason_code" VARCHAR(80),
    "correlation_id" VARCHAR(128) NOT NULL,
    "request_id" VARCHAR(128) NOT NULL,
    "authentication_strength" "AuthenticationStrength",
    "source_channel" "AuditSourceChannel" NOT NULL,
    "safe_metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_outbox_event" (
    "id" UUID NOT NULL,
    "audit_event_id" UUID NOT NULL,
    "destination_contract" VARCHAR(100) NOT NULL,
    "state" "AuditOutboxState" NOT NULL DEFAULT 'PENDING',
    "available_at" TIMESTAMPTZ(6) NOT NULL,
    "claimed_at" TIMESTAMPTZ(6),
    "terminal_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_outbox_event_pkey" PRIMARY KEY ("id")
);

-- Phase 3A integrity checks reviewed against the approved half-open interval,
-- logical revocation, typed-scope, and append-only audit requirements.
ALTER TABLE "internal_user" ADD CONSTRAINT "internal_user_status_consistency_check"
CHECK (
  ("status" = 'ACTIVE' AND "disabled_at" IS NULL AND "disabled_reason_code" IS NULL)
  OR
  ("status" = 'DISABLED' AND "disabled_at" IS NOT NULL AND "disabled_reason_code" IS NOT NULL)
);

ALTER TABLE "external_identity" ADD CONSTRAINT "external_identity_status_consistency_check"
CHECK (
  ("status" = 'ACTIVE' AND "deactivated_at" IS NULL)
  OR
  ("status" = 'INACTIVE' AND "deactivated_at" IS NOT NULL)
);

ALTER TABLE "user_assignment" ADD CONSTRAINT "user_assignment_effective_interval_check"
CHECK ("expires_at" IS NULL OR "expires_at" > "effective_from");

ALTER TABLE "user_assignment" ADD CONSTRAINT "user_assignment_status_consistency_check"
CHECK (
  ("status" = 'ACTIVE' AND "revoked_at" IS NULL AND "revoked_by_id" IS NULL AND "revocation_reason_code" IS NULL)
  OR
  ("status" = 'EXPIRED' AND "expires_at" IS NOT NULL AND "revoked_at" IS NULL AND "revoked_by_id" IS NULL AND "revocation_reason_code" IS NULL)
  OR
  ("status" = 'REVOKED' AND "revoked_at" IS NOT NULL AND "revoked_by_id" IS NOT NULL AND "revocation_reason_code" IS NOT NULL)
);

ALTER TABLE "user_assignment" ADD CONSTRAINT "user_assignment_positive_version_check"
CHECK ("version" > 0);

ALTER TABLE "assignment_scope" ADD CONSTRAINT "assignment_scope_reference_check"
CHECK (
  ("scope_type" = 'GLOBAL' AND "scope_reference_id" IS NULL)
  OR
  ("scope_type" <> 'GLOBAL' AND "scope_reference_id" IS NOT NULL)
);

ALTER TABLE "explicit_deny" ADD CONSTRAINT "explicit_deny_effective_interval_check"
CHECK ("expires_at" IS NULL OR "expires_at" > "effective_from");

ALTER TABLE "explicit_deny" ADD CONSTRAINT "explicit_deny_scope_reference_check"
CHECK (
  ("scope_type" = 'GLOBAL' AND "scope_reference_id" IS NULL)
  OR
  ("scope_type" <> 'GLOBAL' AND "scope_reference_id" IS NOT NULL)
);

ALTER TABLE "explicit_deny" ADD CONSTRAINT "explicit_deny_revocation_consistency_check"
CHECK (
  ("revoked_at" IS NULL AND "revoked_by_id" IS NULL AND "revocation_reason_code" IS NULL)
  OR
  ("revoked_at" IS NOT NULL AND "revoked_by_id" IS NOT NULL AND "revocation_reason_code" IS NOT NULL)
);

ALTER TABLE "doctor_data_eligibility" ADD CONSTRAINT "doctor_eligibility_effective_interval_check"
CHECK ("expires_at" IS NULL OR "expires_at" > "effective_from");

ALTER TABLE "doctor_data_eligibility" ADD CONSTRAINT "doctor_eligibility_status_consistency_check"
CHECK (
  ("status" = 'ACTIVE' AND "revoked_at" IS NULL AND "revoked_by_id" IS NULL AND "revocation_reason_code" IS NULL)
  OR
  ("status" = 'EXPIRED' AND "expires_at" IS NOT NULL AND "revoked_at" IS NULL AND "revoked_by_id" IS NULL AND "revocation_reason_code" IS NULL)
  OR
  ("status" = 'REVOKED' AND "revoked_at" IS NOT NULL AND "revoked_by_id" IS NOT NULL AND "revocation_reason_code" IS NOT NULL)
);

ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_schema_version_check"
CHECK ("schema_version" > 0);

ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_scope_consistency_check"
CHECK (
  ("scope_type" IS NULL AND "scope_id" IS NULL)
  OR
  ("scope_type" = 'GLOBAL' AND "scope_id" IS NULL)
  OR
  ("scope_type" IS NOT NULL AND "scope_type" <> 'GLOBAL' AND "scope_id" IS NOT NULL)
);

ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_safe_metadata_object_check"
CHECK (jsonb_typeof("safe_metadata") = 'object');

ALTER TABLE "audit_outbox_event" ADD CONSTRAINT "audit_outbox_state_consistency_check"
CHECK (
  ("state" = 'PENDING' AND "claimed_at" IS NULL AND "terminal_at" IS NULL)
  OR
  ("state" = 'CLAIMED' AND "claimed_at" IS NOT NULL AND "terminal_at" IS NULL)
  OR
  ("state" IN ('DELIVERED', 'TERMINAL_FAILURE') AND "terminal_at" IS NOT NULL)
);

CREATE OR REPLACE FUNCTION prevent_audit_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_event rows are append-only';
END;
$$;

CREATE TRIGGER "audit_event_append_only"
BEFORE UPDATE OR DELETE ON "audit_event"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_event_mutation();

-- CreateIndex
CREATE INDEX "internal_user_status_idx" ON "internal_user"("status");

-- CreateIndex
CREATE INDEX "external_identity_internal_user_id_status_idx" ON "external_identity"("internal_user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "external_identity_provider_tenant_id_external_subject_id_key" ON "external_identity"("provider", "tenant_id", "external_subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_code_key" ON "role"("code");

-- CreateIndex
CREATE INDEX "role_status_idx" ON "role"("status");

-- CreateIndex
CREATE UNIQUE INDEX "permission_code_key" ON "permission"("code");

-- CreateIndex
CREATE INDEX "permission_status_idx" ON "permission"("status");

-- CreateIndex
CREATE INDEX "role_permission_permission_id_idx" ON "role_permission"("permission_id");

-- CreateIndex
CREATE INDEX "user_assignment_internal_user_id_status_effective_from_expi_idx" ON "user_assignment"("internal_user_id", "status", "effective_from", "expires_at");

-- CreateIndex
CREATE INDEX "user_assignment_role_id_status_idx" ON "user_assignment"("role_id", "status");

-- CreateIndex
CREATE INDEX "assignment_scope_scope_type_scope_reference_id_assignment_i_idx" ON "assignment_scope"("scope_type", "scope_reference_id", "assignment_id");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_scope_assignment_id_scope_type_scope_reference_i_key" ON "assignment_scope"("assignment_id", "scope_type", "scope_reference_id");

-- PostgreSQL treats NULLs as distinct in ordinary unique indexes. This partial
-- index guarantees at most one GLOBAL scope row per assignment.
CREATE UNIQUE INDEX "assignment_scope_one_global_per_assignment_key"
ON "assignment_scope"("assignment_id") WHERE "scope_type" = 'GLOBAL';

-- CreateIndex
CREATE INDEX "assignment_permission_permission_id_assignment_id_idx" ON "assignment_permission"("permission_id", "assignment_id");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_permission_assignment_id_permission_id_key" ON "assignment_permission"("assignment_id", "permission_id");

-- CreateIndex
CREATE INDEX "explicit_deny_internal_user_id_permission_id_effective_from_idx" ON "explicit_deny"("internal_user_id", "permission_id", "effective_from", "expires_at", "revoked_at");

-- CreateIndex
CREATE INDEX "explicit_deny_scope_type_scope_reference_id_idx" ON "explicit_deny"("scope_type", "scope_reference_id");

-- CreateIndex
CREATE INDEX "doctor_data_eligibility_internal_user_id_status_effective_f_idx" ON "doctor_data_eligibility"("internal_user_id", "status", "effective_from", "expires_at");

-- CreateIndex
CREATE INDEX "audit_event_actor_id_action_occurred_at_utc_idx" ON "audit_event"("actor_id", "action", "occurred_at_utc");

-- CreateIndex
CREATE INDEX "audit_event_target_type_target_id_occurred_at_utc_idx" ON "audit_event"("target_type", "target_id", "occurred_at_utc");

-- CreateIndex
CREATE INDEX "audit_event_correlation_id_idx" ON "audit_event"("correlation_id");

-- CreateIndex
CREATE UNIQUE INDEX "audit_outbox_event_audit_event_id_key" ON "audit_outbox_event"("audit_event_id");

-- CreateIndex
CREATE INDEX "audit_outbox_event_state_available_at_idx" ON "audit_outbox_event"("state", "available_at");

-- AddForeignKey
ALTER TABLE "external_identity" ADD CONSTRAINT "external_identity_internal_user_id_fkey" FOREIGN KEY ("internal_user_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_assignment" ADD CONSTRAINT "user_assignment_internal_user_id_fkey" FOREIGN KEY ("internal_user_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_assignment" ADD CONSTRAINT "user_assignment_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_assignment" ADD CONSTRAINT "user_assignment_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_assignment" ADD CONSTRAINT "user_assignment_revoked_by_id_fkey" FOREIGN KEY ("revoked_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_scope" ADD CONSTRAINT "assignment_scope_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "user_assignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_permission" ADD CONSTRAINT "assignment_permission_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "user_assignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_permission" ADD CONSTRAINT "assignment_permission_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_permission" ADD CONSTRAINT "assignment_permission_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "explicit_deny" ADD CONSTRAINT "explicit_deny_internal_user_id_fkey" FOREIGN KEY ("internal_user_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "explicit_deny" ADD CONSTRAINT "explicit_deny_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "explicit_deny" ADD CONSTRAINT "explicit_deny_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "explicit_deny" ADD CONSTRAINT "explicit_deny_revoked_by_id_fkey" FOREIGN KEY ("revoked_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_data_eligibility" ADD CONSTRAINT "doctor_data_eligibility_internal_user_id_fkey" FOREIGN KEY ("internal_user_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_data_eligibility" ADD CONSTRAINT "doctor_data_eligibility_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_data_eligibility" ADD CONSTRAINT "doctor_data_eligibility_revoked_by_id_fkey" FOREIGN KEY ("revoked_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_outbox_event" ADD CONSTRAINT "audit_outbox_event_audit_event_id_fkey" FOREIGN KEY ("audit_event_id") REFERENCES "audit_event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
