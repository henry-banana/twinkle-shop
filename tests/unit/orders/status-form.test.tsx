import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OrderStatusForm } from "@/components/admin/orders/status-form";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

describe("OrderStatusForm", () => {
  beforeEach(() => {
    refresh.mockReset();
    vi.restoreAllMocks();
  });

  it("restores the confirmed status and offers retry when saving fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          error: { message: "Đơn hàng vừa được cập nhật." },
        }),
        { status: 409, headers: { "content-type": "application/json" } },
      ),
    );
    const user = userEvent.setup();
    render(<OrderStatusForm id="order-id" status="PENDING_CONFIRMATION" />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Cập nhật trạng thái" }),
      "CONFIRMED",
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Đơn hàng vừa được cập nhật.",
    );
    expect(screen.getByRole("combobox")).toHaveValue("PENDING_CONFIRMATION");
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeEnabled();
    expect(refresh).not.toHaveBeenCalled();
  });
});
