CREATE TABLE "order_payment_proof_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"asset_id" uuid NOT NULL,
	"status" "payment_proof_status" DEFAULT 'UPLOADED' NOT NULL,
	"note" text,
	"uploaded_by_user_id" uuid NOT NULL,
	"reviewed_by_user_id" uuid,
	"reviewed_at" timestamp with time zone,
	"superseded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "order_payment_proof_revisions" ADD CONSTRAINT "order_payment_proof_revisions_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_payment_proof_revisions" ADD CONSTRAINT "order_payment_proof_revisions_asset_id_image_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."image_assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_payment_proof_revisions" ADD CONSTRAINT "order_payment_proof_revisions_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_payment_proof_revisions" ADD CONSTRAINT "order_payment_proof_revisions_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
INSERT INTO "order_payment_proof_revisions" (
	"order_id",
	"asset_id",
	"status",
	"note",
	"uploaded_by_user_id",
	"created_at"
)
SELECT
	"id",
	"payment_proof_asset_id",
	"payment_proof_status",
	"payment_proof_note",
	"user_id",
	"created_at"
FROM "orders"
WHERE "payment_proof_asset_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "order_proof_revisions_asset_idx" ON "order_payment_proof_revisions" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "order_proof_revisions_order_idx" ON "order_payment_proof_revisions" USING btree ("order_id","created_at");
