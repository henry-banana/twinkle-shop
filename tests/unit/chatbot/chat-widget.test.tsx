import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChatWidget } from "@/components/chatbot/chat-widget";

vi.mock("next/navigation", () => ({
  usePathname: () => "/products/no-dan-len",
}));

const messagesKey = "twinkle-heart:chatbot-messages";

describe("ChatWidget", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes("/api/chatbot/query")
          ? new Response(
              JSON.stringify({ data: { answer: "Câu trả lời đã có sẵn." } }),
              { status: 200, headers: { "content-type": "application/json" } },
            )
          : new Response(null, { status: 204 }),
      ),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows thinking immediately and holds a fast answer for one second", async () => {
    render(<ChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: /Mở trợ lý/ }));
    fireEvent.change(screen.getByLabelText("Câu hỏi"), {
      target: { value: "phí ship" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));

    expect(screen.getByLabelText("Trợ lý đang suy nghĩ")).toBeVisible();
    expect(screen.queryByText("Câu trả lời đã có sẵn.")).toBeNull();

    await act(async () => vi.advanceTimersByTimeAsync(999));
    expect(screen.queryByText("Câu trả lời đã có sẵn.")).toBeNull();

    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(screen.getByText("Câu trả lời đã có sẵn.")).toBeVisible();
    expect(screen.queryByLabelText("Trợ lý đang suy nghĩ")).toBeNull();
  });

  it("renders only the twenty most recent stored messages", () => {
    sessionStorage.setItem(
      messagesKey,
      JSON.stringify(
        Array.from({ length: 25 }, (_, index) => ({
          id: `message-${index + 1}`,
          from: index % 2 ? "bot" : "user",
          text: `Tin nhắn ${index + 1}`,
        })),
      ),
    );

    render(<ChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: /Mở trợ lý/ }));

    expect(screen.queryByText("Tin nhắn 5")).toBeNull();
    expect(screen.getByText("Tin nhắn 6")).toBeVisible();
    expect(screen.getByText("Tin nhắn 25")).toBeVisible();
    expect(
      screen.getByText("Đang hiển thị 20 tin nhắn gần nhất."),
    ).toBeVisible();
  });

  it("renders server follow-up suggestions and sends the selected one with page context", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        const request = JSON.parse(String(init?.body)) as { question: string };
        const data =
          request.question === "cái này làm gì"
            ? {
                answer:
                  "Bạn muốn hỏi cách mua hàng, công dụng sản phẩm hay đặt làm riêng?",
                suggestions: ["Mua hàng như thế nào?"],
              }
            : { answer: "Bạn chọn sản phẩm rồi thêm vào giỏ." };
        return new Response(JSON.stringify({ data }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<ChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: /Mở trợ lý/ }));
    fireEvent.change(screen.getByLabelText("Câu hỏi"), {
      target: { value: "cái này làm gì" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
    await act(async () => vi.advanceTimersByTimeAsync(1_000));

    fireEvent.click(
      screen.getByRole("button", { name: "Mua hàng như thế nào?" }),
    );

    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/chatbot/query",
      expect.objectContaining({
        body: expect.stringContaining('"pagePath":"/products/no-dan-len"'),
      }),
    );
  });
});
