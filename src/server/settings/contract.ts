import { z } from "zod";

export const settingsSchema = z.object({
  shop_name: z.string().trim().min(1).max(100),
  instagram_url: z.string().url().startsWith("https://"),
  pickup_address: z.string().trim().min(1).max(300),
  pickup_delivery_label: z.string().trim().min(1).max(80),
  inner_city_delivery_label: z.string().trim().min(1).max(80),
  outer_city_delivery_label: z.string().trim().min(1).max(80),
  inner_city_shipping_fee_vnd: z.number().int().min(0),
  outer_city_shipping_fee_vnd: z.number().int().min(0),
  bank_name: z.string().trim().min(1).max(100),
  bank_account_number: z.string().trim().min(1).max(50),
  bank_account_holder: z.string().trim().min(1).max(100),
  bank_transfer_instructions: z.string().trim().min(1).max(500),
  bank_transfer_qr: z.string().max(500),
  chatbot_fallback_response: z.string().trim().min(1).max(500),
  chatbot_match_threshold: z.number().min(0).max(1),
  chatbot_timeout_ms: z.number().int().min(500).max(10_000),
  maximum_image_upload_bytes: z.number().int().min(1).max(4_194_304),
});

export const settingsUpdateSchema = settingsSchema.partial().strict();
export type SiteSettings = z.infer<typeof settingsSchema>;
export type SettingsUpdate = z.input<typeof settingsUpdateSchema>;

export const defaultSettings: SiteSettings = {
  shop_name: "Twinkle Heart",
  instagram_url: "https://www.instagram.com/twinkleheart.shop",
  pickup_address: "Địa chỉ nhận hàng demo — cập nhật trong trang quản trị",
  pickup_delivery_label: "Nhận tại cửa hàng",
  inner_city_delivery_label: "Giao hàng nội thành",
  outer_city_delivery_label: "Giao hàng ngoại thành/tỉnh",
  inner_city_shipping_fee_vnd: 20_000,
  outer_city_shipping_fee_vnd: 35_000,
  bank_name: "Ngân hàng demo",
  bank_account_number: "TWINKLE-DEMO",
  bank_account_holder: "TWINKLE HEART",
  bank_transfer_instructions: "Ghi mã đơn hàng trong nội dung chuyển khoản.",
  bank_transfer_qr: "",
  chatbot_fallback_response:
    "Mình chưa tìm thấy câu trả lời phù hợp. Bạn nhắn Twinkle Heart qua Instagram nhé!",
  chatbot_match_threshold: 0.55,
  chatbot_timeout_ms: 3000,
  maximum_image_upload_bytes: 4_194_304,
};

export const publicSettingKeys = ["shop_name", "instagram_url"] as const;

export const checkoutSettingKeys = [
  "pickup_address",
  "pickup_delivery_label",
  "inner_city_delivery_label",
  "outer_city_delivery_label",
  "inner_city_shipping_fee_vnd",
  "outer_city_shipping_fee_vnd",
  "bank_name",
  "bank_account_number",
  "bank_account_holder",
  "bank_transfer_instructions",
  "bank_transfer_qr",
  "maximum_image_upload_bytes",
] as const;
