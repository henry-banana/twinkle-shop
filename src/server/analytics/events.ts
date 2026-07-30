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
  "chatbot_query_persistence_failed",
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

const emptyMetadata = z.object({});
const cartMetadata = z.object({
  variantId: z.string().uuid().nullable().optional(),
  quantity: z.number().int().min(1).max(99).optional(),
});
const metadataSchemas: Record<AnalyticsEventName, z.ZodType> = {
  page_view: emptyMetadata,
  product_view: emptyMetadata,
  add_to_cart: cartMetadata,
  remove_from_cart: cartMetadata,
  checkout_started: emptyMetadata,
  order_created: emptyMetadata,
  order_creation_failed: z.object({
    reason: z.string().trim().min(1).max(80).optional(),
  }),
  chatbot_opened: emptyMetadata,
  chatbot_question_submitted: emptyMetadata,
  chatbot_matched: z.object({
    queryId: z.string().uuid(),
    knowledgeId: z.string().uuid(),
  }),
  chatbot_fallback: z.object({ queryId: z.string().uuid() }),
  chatbot_query_persistence_failed: z.object({ queryId: z.string().uuid() }),
  instagram_clicked: z.object({
    source: z.enum(["footer", "product", "contact"]).optional(),
  }),
  registration_completed: emptyMetadata,
  login_completed: emptyMetadata,
};

export function sanitizeEventMetadata(
  eventName: AnalyticsEventName,
  metadata: unknown,
) {
  return metadataSchemas[eventName].parse(metadata ?? {});
}
