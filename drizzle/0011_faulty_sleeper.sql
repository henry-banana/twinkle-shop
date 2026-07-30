CREATE TYPE "public"."payment_proof_review_result" AS ENUM('ACCEPTED', 'REJECTED');--> statement-breakpoint
CREATE TABLE "order_payment_proof_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"proof_revision_id" uuid NOT NULL,
	"reviewed_by_user_id" uuid NOT NULL,
	"result" "payment_proof_review_result" NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "order_payment_proof_reviews" ADD CONSTRAINT "order_payment_proof_reviews_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_payment_proof_reviews" ADD CONSTRAINT "order_payment_proof_reviews_proof_revision_id_order_payment_proof_revisions_id_fk" FOREIGN KEY ("proof_revision_id") REFERENCES "public"."order_payment_proof_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_payment_proof_reviews" ADD CONSTRAINT "order_payment_proof_reviews_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "order_proof_reviews_revision_idx" ON "order_payment_proof_reviews" USING btree ("proof_revision_id");--> statement-breakpoint
CREATE INDEX "order_proof_reviews_order_idx" ON "order_payment_proof_reviews" USING btree ("order_id","created_at");
--> statement-breakpoint
INSERT INTO "order_payment_proof_reviews" ("order_id", "proof_revision_id", "reviewed_by_user_id", "result", "note", "created_at")
SELECT "order_id", "id", "reviewed_by_user_id",
  CASE WHEN "status" = 'ACCEPTED' THEN 'ACCEPTED'::"payment_proof_review_result" ELSE 'REJECTED'::"payment_proof_review_result" END,
  "note", COALESCE("reviewed_at", "created_at")
FROM "order_payment_proof_revisions"
WHERE "reviewed_by_user_id" IS NOT NULL AND "status" IN ('ACCEPTED', 'REJECTED');
