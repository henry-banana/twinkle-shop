import { z } from "zod";
export const analyticsEventNameSchema = z.enum([
  "page_view",
  "product_view",
  "add_to_cart",
  "remove_from_cart",
  "checkout_started",
  "order_created",
  "order_creation_failed",
  "chatbot_opened",
  "chatbot_question_submitted",
  "chatbot_matched",
  "chatbot_fallback",
  "instagram_clicked",
  "registration_completed",
  "login_completed",
]);
export type AnalyticsEventName = z.infer<typeof analyticsEventNameSchema>;
export const browserEventNames = new Set<AnalyticsEventName>([
  "page_view",
  "product_view",
  "add_to_cart",
  "remove_from_cart",
  "checkout_started",
  "chatbot_opened",
  "chatbot_question_submitted",
  "instagram_clicked",
]);
