import type { PgliteAppDatabase } from "@/db/client";
import { chatbotKnowledge } from "@/db/schema";
import { normalizeQuestion } from "@/server/chatbot/normalize";
const entries = [
  {
    intentKey: "shipping-fee",
    canonicalQuestion: "Phí giao hàng là bao nhiêu?",
    alternatives: ["Phí ship bao nhiêu", "Ship nội thành bao nhiêu"],
    keywords: ["phí ship", "giao hàng"],
    answer:
      "Twinkle Heart miễn phí khi nhận tại cửa hàng; phí nội thành và ngoại thành sẽ hiển thị chính xác ở bước thanh toán.",
    category: "Giao hàng",
    priority: 90,
  },
  {
    intentKey: "payment",
    canonicalQuestion: "Shop hỗ trợ thanh toán thế nào?",
    alternatives: ["Có COD không", "Chuyển khoản được không"],
    keywords: ["COD", "chuyển khoản"],
    answer:
      "Bạn có thể chọn COD hoặc chuyển khoản. Với chuyển khoản, vui lòng tải ảnh xác nhận ở bước thanh toán.",
    category: "Thanh toán",
    priority: 80,
  },
  {
    intentKey: "made-to-order",
    canonicalQuestion: "Shop có nhận làm theo yêu cầu không?",
    alternatives: ["Có đặt màu riêng không", "Đặt mẫu riêng"],
    keywords: ["theo yêu cầu", "màu riêng"],
    answer:
      "Một số sản phẩm nhận làm theo yêu cầu. Bạn xem trạng thái trên trang sản phẩm hoặc nhắn Instagram để trao đổi mẫu riêng nhé.",
    category: "Sản phẩm",
    priority: 70,
  },
  {
    intentKey: "pickup",
    canonicalQuestion: "Có thể nhận hàng tại cửa hàng không?",
    alternatives: ["Mình muốn đến lấy hàng"],
    keywords: ["nhận tại cửa hàng", "đến lấy"],
    answer:
      "Có nhé. Chọn “Nhận tại cửa hàng” khi thanh toán để xem địa chỉ nhận hàng hiện tại.",
    category: "Giao hàng",
    priority: 60,
  },
  {
    intentKey: "greeting",
    canonicalQuestion: "Xin chào Twinkle Heart",
    alternatives: ["hi", "hello", "xin chào", "chào shop"],
    keywords: ["xin chào", "chào shop"],
    answer:
      "Chào mừng bạn đến với Twinkle Heart! Mình có thể giúp bạn tìm hiểu về phí giao hàng, thanh toán hoặc sản phẩm làm theo yêu cầu.",
    category: "Chào hỏi",
    priority: 50,
  },
];
export async function seedChatbot(db: PgliteAppDatabase) {
  for (const entry of entries)
    await db
      .insert(chatbotKnowledge)
      .values({
        ...entry,
        normalizedQuestion: normalizeQuestion(entry.canonicalQuestion)
          .unaccented,
        normalizedAlternatives: entry.alternatives.map(
          (value) => normalizeQuestion(value).unaccented,
        ),
      })
      .onConflictDoUpdate({
        target: chatbotKnowledge.intentKey,
        set: {
          ...entry,
          normalizedQuestion: normalizeQuestion(entry.canonicalQuestion)
            .unaccented,
          normalizedAlternatives: entry.alternatives.map(
            (value) => normalizeQuestion(value).unaccented,
          ),
          isActive: true,
          updatedAt: new Date(),
        },
      });
}
