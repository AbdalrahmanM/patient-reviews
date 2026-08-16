ALTER TABLE "qr_source" ADD COLUMN "removed_at" TIMESTAMPTZ(6);

CREATE INDEX "qr_source_removed_at_status_administration_reference_idx"
  ON "qr_source"("removed_at", "status", "administration_reference");
