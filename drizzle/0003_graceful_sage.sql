CREATE TYPE "public"."chatbot_result" AS ENUM('MATCHED', 'FALLBACK');--> statement-breakpoint
CREATE TABLE "chatbot_knowledge" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"intent_key" varchar(120) NOT NULL,
	"canonical_question" text NOT NULL,
	"normalized_question" text NOT NULL,
	"alternatives" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"answer" text NOT NULL,
	"category" varchar(120) NOT NULL,
	"priority" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chatbot_queries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"user_id" uuid,
	"original_question" text NOT NULL,
	"normalized_question" text NOT NULL,
	"matched_knowledge_id" uuid,
	"score" real,
	"result" "chatbot_result" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chatbot_queries" ADD CONSTRAINT "chatbot_queries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chatbot_queries" ADD CONSTRAINT "chatbot_queries_matched_knowledge_id_chatbot_knowledge_id_fk" FOREIGN KEY ("matched_knowledge_id") REFERENCES "public"."chatbot_knowledge"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "chatbot_knowledge_intent_idx" ON "chatbot_knowledge" USING btree ("intent_key");--> statement-breakpoint
CREATE INDEX "chatbot_knowledge_active_idx" ON "chatbot_knowledge" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "chatbot_queries_result_created_idx" ON "chatbot_queries" USING btree ("result","created_at");