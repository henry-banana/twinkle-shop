export function formatVnd(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

export const availabilityLabel = {
  AVAILABLE: "Có sẵn",
  MADE_TO_ORDER: "Nhận làm theo yêu cầu",
  OUT_OF_STOCK: "Tạm hết hàng",
} as const;
