ALTER TABLE "chatbot_knowledge" ADD COLUMN "normalized_alternatives" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint
UPDATE "chatbot_knowledge" SET "normalized_alternatives" = "alternatives";
