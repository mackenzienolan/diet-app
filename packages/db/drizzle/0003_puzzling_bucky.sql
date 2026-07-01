CREATE TABLE "food_import_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_type" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"inserted_count" integer DEFAULT 0 NOT NULL,
	"updated_count" integer DEFAULT 0 NOT NULL,
	"skipped_count" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
DROP INDEX "food_items_barcode_source_unique_idx";--> statement-breakpoint
ALTER TABLE "food_items" ADD COLUMN "source_type" text;--> statement-breakpoint
ALTER TABLE "food_items" ADD COLUMN "source_external_id" text;--> statement-breakpoint
ALTER TABLE "food_items" ADD COLUMN "search_name_normalized" text;--> statement-breakpoint
CREATE INDEX "food_import_batches_source_type_idx" ON "food_import_batches" USING btree ("source_type");--> statement-breakpoint
CREATE INDEX "food_items_barcode_idx" ON "food_items" USING btree ("barcode");--> statement-breakpoint
CREATE INDEX "food_items_search_name_normalized_idx" ON "food_items" USING btree ("search_name_normalized");--> statement-breakpoint
CREATE UNIQUE INDEX "food_items_barcode_public_unique_idx" ON "food_items" USING btree ("barcode") WHERE barcode IS NOT NULL AND user_id IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "food_items_barcode_user_unique_idx" ON "food_items" USING btree ("barcode","user_id") WHERE barcode IS NOT NULL AND user_id IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "food_items_source_external_unique_idx" ON "food_items" USING btree ("source_type","source_external_id") WHERE source_external_id IS NOT NULL AND user_id IS NULL;--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX "food_items_search_name_trgm_idx" ON "food_items" USING gin ("search_name_normalized" gin_trgm_ops);--> statement-breakpoint
ALTER TABLE "food_items" ADD COLUMN "search_vector" tsvector GENERATED ALWAYS AS (
  to_tsvector('english', coalesce("name", '') || ' ' || coalesce("brand", '') || ' ' || coalesce("search_name_normalized", ''))
) STORED;--> statement-breakpoint
CREATE INDEX "food_items_search_vector_idx" ON "food_items" USING gin ("search_vector");