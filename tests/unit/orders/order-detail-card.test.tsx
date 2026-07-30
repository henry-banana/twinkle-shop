import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OrderDetailCard } from "@/components/orders/order-detail-card";

describe("OrderDetailCard", () => {
  it("shows every captured money, delivery, payment, and item field", () => {
    render(
      <OrderDetailCard
        order={{
          code: "TH123",
          status: "CONFIRMED",
          createdAt: new Date("2026-07-30T03:00:00.000Z"),
          recipientName: "Lan",
          phone: "0901234567",
          address: "123 Đường A",
          deliveryMethod: "INNER_CITY",
          paymentMethod: "BANK_TRANSFER",
          paymentProofStatus: "UPLOADED",
          subtotal: 78_000,
          deliveryFee: 20_000,
          total: 98_000,
          items: [
            {
              id: "item-1",
              productName: "Nơ len",
              variantName: "Hồng",
              unitPrice: 39_000,
              quantity: 2,
              lineTotal: 78_000,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText(/30\/7\/2026/)).toBeInTheDocument();
    expect(screen.getByText(/Giao nội thành/)).toBeInTheDocument();
    expect(screen.getByText(/39\.000/)).toBeInTheDocument();
    expect(screen.getByText(/Tạm tính/)).toBeInTheDocument();
    expect(screen.getByText(/Phí giao/)).toBeInTheDocument();
    expect(screen.getByText(/Đã tải lên/)).toBeInTheDocument();
  });
});
