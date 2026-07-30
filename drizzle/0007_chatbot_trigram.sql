CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX "chatbot_knowledge_question_trgm_idx" ON "chatbot_knowledge" USING gist ("normalized_question" gist_trgm_ops);--> statement-breakpoint
CREATE INDEX "chatbot_knowledge_alternatives_trgm_idx" ON "chatbot_knowledge" USING gin (("alternatives"::text) gin_trgm_ops);
