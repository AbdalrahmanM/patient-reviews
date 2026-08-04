-- CreateEnum
CREATE TYPE "SurveyCategory" AS ENUM ('DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE');

-- CreateEnum
CREATE TYPE "SurveyTemplateStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "SurveyVersionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "SurveyLocale" AS ENUM ('tr', 'ar', 'en');

-- CreateEnum
CREATE TYPE "SurveyQuestionType" AS ENUM ('RATING', 'FREE_TEXT', 'SINGLE_CHOICE');

-- CreateEnum
CREATE TYPE "ConditionalTriggerScope" AS ENUM ('ANY_RATING');

-- CreateEnum
CREATE TYPE "ConditionalOperator" AS ENUM ('LESS_THAN_OR_EQUAL');

-- CreateEnum
CREATE TYPE "ConditionalEffect" AS ENUM ('REQUIRE_FREE_TEXT');

-- CreateTable
CREATE TABLE "survey_template" (
    "id" UUID NOT NULL,
    "administration_reference" UUID NOT NULL,
    "machine_code" VARCHAR(80) NOT NULL,
    "category" "SurveyCategory" NOT NULL,
    "status" "SurveyTemplateStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "archived_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "survey_template_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_version" (
    "id" UUID NOT NULL,
    "administration_reference" UUID NOT NULL,
    "survey_template_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "status" "SurveyVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "source_version_id" UUID,
    "created_by_id" UUID NOT NULL,
    "published_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "published_at" TIMESTAMPTZ(6),
    "withdrawn_at" TIMESTAMPTZ(6),
    "content_hash" CHAR(64),
    "publication_note" VARCHAR(500),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "survey_version_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_translation" (
    "id" UUID NOT NULL,
    "survey_version_id" UUID NOT NULL,
    "locale" "SurveyLocale" NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" VARCHAR(1000),
    "introductory_text" VARCHAR(2000),
    "completion_instructions" VARCHAR(1000),
    "thank_you_message" VARCHAR(1000) NOT NULL,
    "low_rating_validation_message" VARCHAR(500) NOT NULL,

    CONSTRAINT "survey_translation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_question" (
    "id" UUID NOT NULL,
    "administration_reference" UUID NOT NULL,
    "survey_version_id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "type" "SurveyQuestionType" NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "survey_question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_translation" (
    "id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "locale" "SurveyLocale" NOT NULL,
    "text" VARCHAR(1000) NOT NULL,
    "help_text" VARCHAR(1000),

    CONSTRAINT "question_translation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rating_configuration" (
    "id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "minimum" INTEGER NOT NULL DEFAULT 1,
    "maximum" INTEGER NOT NULL DEFAULT 5,

    CONSTRAINT "rating_configuration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rating_label" (
    "id" UUID NOT NULL,
    "rating_configuration_id" UUID NOT NULL,
    "locale" "SurveyLocale" NOT NULL,
    "value" INTEGER NOT NULL,
    "label" VARCHAR(120) NOT NULL,

    CONSTRAINT "rating_label_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_option" (
    "id" UUID NOT NULL,
    "administration_reference" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "display_order" INTEGER NOT NULL,
    "is_other" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "question_option_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "option_translation" (
    "id" UUID NOT NULL,
    "option_id" UUID NOT NULL,
    "locale" "SurveyLocale" NOT NULL,
    "label" VARCHAR(200) NOT NULL,

    CONSTRAINT "option_translation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_conditional_policy" (
    "id" UUID NOT NULL,
    "survey_version_id" UUID NOT NULL,
    "trigger_scope" "ConditionalTriggerScope" NOT NULL DEFAULT 'ANY_RATING',
    "operator" "ConditionalOperator" NOT NULL DEFAULT 'LESS_THAN_OR_EQUAL',
    "threshold" INTEGER NOT NULL DEFAULT 3,
    "effect" "ConditionalEffect" NOT NULL DEFAULT 'REQUIRE_FREE_TEXT',
    "target_question_id" UUID NOT NULL,
    "minimum_words" INTEGER NOT NULL DEFAULT 4,
    "minimum_characters" INTEGER NOT NULL DEFAULT 20,
    "maximum_characters" INTEGER NOT NULL DEFAULT 1000,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "survey_conditional_policy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_publication_record" (
    "id" UUID NOT NULL,
    "survey_version_id" UUID NOT NULL,
    "action" VARCHAR(40) NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "actor_id" UUID NOT NULL,
    "occurred_at_utc" TIMESTAMPTZ(6) NOT NULL,
    "correlation_id" VARCHAR(128) NOT NULL,
    "note" VARCHAR(500),

    CONSTRAINT "survey_publication_record_pkey" PRIMARY KEY ("id")
);

-- Governed lifecycle, identifier, order, rating, and conditional-policy constraints.
ALTER TABLE "survey_template"
  ADD CONSTRAINT "survey_template_machine_code_check" CHECK ("machine_code" ~ '^[a-z][a-z0-9_]{2,79}$'),
  ADD CONSTRAINT "survey_template_archive_state_check" CHECK (
    ("status" = 'ACTIVE' AND "archived_at" IS NULL) OR
    ("status" = 'ARCHIVED' AND "archived_at" IS NOT NULL)
  ),
  ADD CONSTRAINT "survey_template_version_check" CHECK ("version" > 0);

ALTER TABLE "survey_version"
  ADD CONSTRAINT "survey_version_number_check" CHECK ("version_number" > 0),
  ADD CONSTRAINT "survey_version_concurrency_check" CHECK ("version" > 0),
  ADD CONSTRAINT "survey_version_lifecycle_check" CHECK (
    ("status" = 'DRAFT' AND "published_at" IS NULL AND "withdrawn_at" IS NULL AND "published_by_id" IS NULL AND "content_hash" IS NULL) OR
    ("status" = 'PUBLISHED' AND "published_at" IS NOT NULL AND "withdrawn_at" IS NULL AND "published_by_id" IS NOT NULL AND "content_hash" IS NOT NULL) OR
    ("status" = 'WITHDRAWN' AND "published_at" IS NOT NULL AND "withdrawn_at" IS NOT NULL AND "published_by_id" IS NOT NULL AND "content_hash" IS NOT NULL)
  );

ALTER TABLE "survey_question"
  ADD CONSTRAINT "survey_question_code_check" CHECK ("code" ~ '^[a-z][a-z0-9_]{2,79}$'),
  ADD CONSTRAINT "survey_question_order_check" CHECK ("display_order" > 0),
  ADD CONSTRAINT "survey_question_version_check" CHECK ("version" > 0);

ALTER TABLE "rating_configuration"
  ADD CONSTRAINT "rating_configuration_governed_range_check" CHECK ("minimum" = 1 AND "maximum" = 5);

ALTER TABLE "rating_label"
  ADD CONSTRAINT "rating_label_value_check" CHECK ("value" BETWEEN 1 AND 5),
  ADD CONSTRAINT "rating_label_nonempty_check" CHECK (length(btrim("label")) > 0);

ALTER TABLE "question_option"
  ADD CONSTRAINT "question_option_code_check" CHECK ("code" ~ '^[a-z][a-z0-9_]{2,79}$'),
  ADD CONSTRAINT "question_option_order_check" CHECK ("display_order" > 0);

ALTER TABLE "survey_conditional_policy"
  ADD CONSTRAINT "survey_conditional_policy_governed_check" CHECK (
    "trigger_scope" = 'ANY_RATING' AND
    "operator" = 'LESS_THAN_OR_EQUAL' AND
    "threshold" = 3 AND
    "effect" = 'REQUIRE_FREE_TEXT' AND
    "minimum_words" = 4 AND
    "minimum_characters" = 20 AND
    "maximum_characters" = 1000 AND
    "version" > 0
  );

ALTER TABLE "survey_publication_record"
  ADD CONSTRAINT "survey_publication_record_action_check" CHECK ("action" IN ('PUBLISHED', 'WITHDRAWN'));

-- CreateIndex
CREATE UNIQUE INDEX "survey_template_administration_reference_key" ON "survey_template"("administration_reference");

-- CreateIndex
CREATE UNIQUE INDEX "survey_template_machine_code_key" ON "survey_template"("machine_code");

-- CreateIndex
CREATE INDEX "survey_template_status_administration_reference_idx" ON "survey_template"("status", "administration_reference");

-- CreateIndex
CREATE INDEX "survey_template_category_administration_reference_idx" ON "survey_template"("category", "administration_reference");

-- CreateIndex
CREATE UNIQUE INDEX "survey_version_administration_reference_key" ON "survey_version"("administration_reference");

-- CreateIndex
CREATE INDEX "survey_version_survey_template_id_status_version_number_idx" ON "survey_version"("survey_template_id", "status", "version_number");

-- CreateIndex
CREATE INDEX "survey_version_status_administration_reference_idx" ON "survey_version"("status", "administration_reference");

-- CreateIndex
CREATE UNIQUE INDEX "survey_version_survey_template_id_version_number_key" ON "survey_version"("survey_template_id", "version_number");

CREATE UNIQUE INDEX "survey_version_one_draft_per_template_key"
  ON "survey_version"("survey_template_id") WHERE "status" = 'DRAFT';

CREATE UNIQUE INDEX "survey_version_one_published_per_template_key"
  ON "survey_version"("survey_template_id") WHERE "status" = 'PUBLISHED';

-- CreateIndex
CREATE INDEX "survey_translation_locale_survey_version_id_idx" ON "survey_translation"("locale", "survey_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "survey_translation_survey_version_id_locale_key" ON "survey_translation"("survey_version_id", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "survey_question_administration_reference_key" ON "survey_question"("administration_reference");

-- CreateIndex
CREATE INDEX "survey_question_survey_version_id_type_display_order_idx" ON "survey_question"("survey_version_id", "type", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "survey_question_survey_version_id_code_key" ON "survey_question"("survey_version_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "survey_question_survey_version_id_display_order_key" ON "survey_question"("survey_version_id", "display_order");

-- CreateIndex
CREATE INDEX "question_translation_locale_question_id_idx" ON "question_translation"("locale", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "question_translation_question_id_locale_key" ON "question_translation"("question_id", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "rating_configuration_question_id_key" ON "rating_configuration"("question_id");

-- CreateIndex
CREATE INDEX "rating_label_locale_rating_configuration_id_idx" ON "rating_label"("locale", "rating_configuration_id");

-- CreateIndex
CREATE UNIQUE INDEX "rating_label_rating_configuration_id_locale_value_key" ON "rating_label"("rating_configuration_id", "locale", "value");

-- CreateIndex
CREATE UNIQUE INDEX "question_option_administration_reference_key" ON "question_option"("administration_reference");

-- CreateIndex
CREATE INDEX "question_option_question_id_display_order_idx" ON "question_option"("question_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "question_option_question_id_code_key" ON "question_option"("question_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "question_option_question_id_display_order_key" ON "question_option"("question_id", "display_order");

-- CreateIndex
CREATE INDEX "option_translation_locale_option_id_idx" ON "option_translation"("locale", "option_id");

-- CreateIndex
CREATE UNIQUE INDEX "option_translation_option_id_locale_key" ON "option_translation"("option_id", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "survey_conditional_policy_survey_version_id_key" ON "survey_conditional_policy"("survey_version_id");

-- CreateIndex
CREATE INDEX "survey_conditional_policy_target_question_id_idx" ON "survey_conditional_policy"("target_question_id");

-- CreateIndex
CREATE INDEX "survey_publication_record_survey_version_id_occurred_at_utc_idx" ON "survey_publication_record"("survey_version_id", "occurred_at_utc");

-- CreateIndex
CREATE UNIQUE INDEX "survey_publication_record_survey_version_id_action_key" ON "survey_publication_record"("survey_version_id", "action");

-- AddForeignKey
ALTER TABLE "survey_template" ADD CONSTRAINT "survey_template_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_version" ADD CONSTRAINT "survey_version_survey_template_id_fkey" FOREIGN KEY ("survey_template_id") REFERENCES "survey_template"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_version" ADD CONSTRAINT "survey_version_source_version_id_fkey" FOREIGN KEY ("source_version_id") REFERENCES "survey_version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_version" ADD CONSTRAINT "survey_version_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_version" ADD CONSTRAINT "survey_version_published_by_id_fkey" FOREIGN KEY ("published_by_id") REFERENCES "internal_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_translation" ADD CONSTRAINT "survey_translation_survey_version_id_fkey" FOREIGN KEY ("survey_version_id") REFERENCES "survey_version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_question" ADD CONSTRAINT "survey_question_survey_version_id_fkey" FOREIGN KEY ("survey_version_id") REFERENCES "survey_version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_translation" ADD CONSTRAINT "question_translation_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "survey_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rating_configuration" ADD CONSTRAINT "rating_configuration_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "survey_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rating_label" ADD CONSTRAINT "rating_label_rating_configuration_id_fkey" FOREIGN KEY ("rating_configuration_id") REFERENCES "rating_configuration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_option" ADD CONSTRAINT "question_option_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "survey_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "option_translation" ADD CONSTRAINT "option_translation_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "question_option"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_conditional_policy" ADD CONSTRAINT "survey_conditional_policy_survey_version_id_fkey" FOREIGN KEY ("survey_version_id") REFERENCES "survey_version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_conditional_policy" ADD CONSTRAINT "survey_conditional_policy_target_question_id_fkey" FOREIGN KEY ("target_question_id") REFERENCES "survey_question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_publication_record" ADD CONSTRAINT "survey_publication_record_survey_version_id_fkey" FOREIGN KEY ("survey_version_id") REFERENCES "survey_version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Database-level immutability: published/withdrawn version graphs cannot be changed.
CREATE FUNCTION "assert_survey_version_content_mutable"() RETURNS trigger AS $$
DECLARE
  parent_status "SurveyVersionStatus";
BEGIN
  SELECT "status" INTO parent_status
  FROM "survey_version"
  WHERE "id" = COALESCE(NEW."survey_version_id", OLD."survey_version_id");
  IF parent_status IS DISTINCT FROM 'DRAFT' THEN
    RAISE EXCEPTION 'survey version content is immutable' USING ERRCODE = 'check_violation';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION "assert_survey_question_content_mutable"() RETURNS trigger AS $$
DECLARE
  parent_status "SurveyVersionStatus";
BEGIN
  SELECT sv."status" INTO parent_status
  FROM "survey_question" sq
  JOIN "survey_version" sv ON sv."id" = sq."survey_version_id"
  WHERE sq."id" = COALESCE(NEW."question_id", OLD."question_id");
  IF parent_status IS DISTINCT FROM 'DRAFT' THEN
    RAISE EXCEPTION 'survey question content is immutable' USING ERRCODE = 'check_violation';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION "assert_survey_option_content_mutable"() RETURNS trigger AS $$
DECLARE
  parent_status "SurveyVersionStatus";
BEGIN
  SELECT sv."status" INTO parent_status
  FROM "question_option" qo
  JOIN "survey_question" sq ON sq."id" = qo."question_id"
  JOIN "survey_version" sv ON sv."id" = sq."survey_version_id"
  WHERE qo."id" = COALESCE(NEW."option_id", OLD."option_id");
  IF parent_status IS DISTINCT FROM 'DRAFT' THEN
    RAISE EXCEPTION 'survey option content is immutable' USING ERRCODE = 'check_violation';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION "assert_rating_label_content_mutable"() RETURNS trigger AS $$
DECLARE
  parent_status "SurveyVersionStatus";
BEGIN
  SELECT sv."status" INTO parent_status
  FROM "rating_configuration" rc
  JOIN "survey_question" sq ON sq."id" = rc."question_id"
  JOIN "survey_version" sv ON sv."id" = sq."survey_version_id"
  WHERE rc."id" = COALESCE(NEW."rating_configuration_id", OLD."rating_configuration_id");
  IF parent_status IS DISTINCT FROM 'DRAFT' THEN
    RAISE EXCEPTION 'survey rating labels are immutable' USING ERRCODE = 'check_violation';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION "assert_survey_version_lifecycle_mutable"() RETURNS trigger AS $$
BEGIN
  IF OLD."status" = 'DRAFT' THEN RETURN NEW; END IF;
  IF OLD."status" = 'PUBLISHED' AND NEW."status" = 'WITHDRAWN' AND
     NEW."survey_template_id" = OLD."survey_template_id" AND
     NEW."version_number" = OLD."version_number" AND
     NEW."source_version_id" IS NOT DISTINCT FROM OLD."source_version_id" AND
     NEW."created_by_id" = OLD."created_by_id" AND
     NEW."created_at" = OLD."created_at" AND
     NEW."published_by_id" = OLD."published_by_id" AND
     NEW."published_at" = OLD."published_at" AND
     NEW."content_hash" = OLD."content_hash" AND
     NEW."publication_note" IS NOT DISTINCT FROM OLD."publication_note"
  THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'published survey version is immutable' USING ERRCODE = 'check_violation';
END;
$$ LANGUAGE plpgsql;

CREATE FUNCTION "assert_conditional_policy_target"() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "survey_question"
    WHERE "id" = NEW."target_question_id"
      AND "survey_version_id" = NEW."survey_version_id"
      AND "type" = 'FREE_TEXT'
  ) THEN
    RAISE EXCEPTION 'conditional policy target must be a free-text question in the same version' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "survey_version_lifecycle_immutable_trigger"
  BEFORE UPDATE ON "survey_version"
  FOR EACH ROW EXECUTE FUNCTION "assert_survey_version_lifecycle_mutable"();

CREATE TRIGGER "survey_translation_mutable_trigger" BEFORE INSERT OR UPDATE OR DELETE ON "survey_translation"
  FOR EACH ROW EXECUTE FUNCTION "assert_survey_version_content_mutable"();
CREATE TRIGGER "survey_question_mutable_trigger" BEFORE INSERT OR UPDATE OR DELETE ON "survey_question"
  FOR EACH ROW EXECUTE FUNCTION "assert_survey_version_content_mutable"();
CREATE TRIGGER "survey_policy_mutable_trigger" BEFORE INSERT OR UPDATE OR DELETE ON "survey_conditional_policy"
  FOR EACH ROW EXECUTE FUNCTION "assert_survey_version_content_mutable"();
CREATE TRIGGER "question_translation_mutable_trigger" BEFORE INSERT OR UPDATE OR DELETE ON "question_translation"
  FOR EACH ROW EXECUTE FUNCTION "assert_survey_question_content_mutable"();
CREATE TRIGGER "rating_configuration_mutable_trigger" BEFORE INSERT OR UPDATE OR DELETE ON "rating_configuration"
  FOR EACH ROW EXECUTE FUNCTION "assert_survey_question_content_mutable"();
CREATE TRIGGER "rating_label_mutable_trigger" BEFORE INSERT OR UPDATE OR DELETE ON "rating_label"
  FOR EACH ROW EXECUTE FUNCTION "assert_rating_label_content_mutable"();
CREATE TRIGGER "question_option_mutable_trigger" BEFORE INSERT OR UPDATE OR DELETE ON "question_option"
  FOR EACH ROW EXECUTE FUNCTION "assert_survey_question_content_mutable"();
CREATE TRIGGER "option_translation_mutable_trigger" BEFORE INSERT OR UPDATE OR DELETE ON "option_translation"
  FOR EACH ROW EXECUTE FUNCTION "assert_survey_option_content_mutable"();

CREATE TRIGGER "conditional_policy_target_trigger" BEFORE INSERT OR UPDATE ON "survey_conditional_policy"
  FOR EACH ROW EXECUTE FUNCTION "assert_conditional_policy_target"();
