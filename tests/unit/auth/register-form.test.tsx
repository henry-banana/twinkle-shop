import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { safeReturnTo } from "@/features/auth/auth-client";
import { RegisterForm } from "@/features/auth/register-form";

afterEach(() => vi.unstubAllGlobals());

async function fillValidRegistration() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Tên hiển thị"), "Lan");
  await user.type(screen.getByLabelText("Email"), "lan@example.com");
  await user.type(screen.getByLabelText("Mật khẩu"), "long-password");
  await user.type(
    screen.getByLabelText("Xác nhận mật khẩu"),
    "long-password",
  );
  return user;
}

describe("RegisterForm", () => {
  it("shows a mismatch field error without sending a request", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const user = userEvent.setup();
    render(<RegisterForm returnTo="/account" />);

    await user.type(screen.getByLabelText("Tên hiển thị"), "Lan");
    await user.type(screen.getByLabelText("Email"), "lan@example.com");
    await user.type(screen.getByLabelText("Mật khẩu"), "long-password");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "different");
    await user.click(screen.getByRole("button", { name: "Đăng ký" }));

    expect(
      await screen.findByText("Mật khẩu xác nhận không khớp."),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("disables submission while a valid request is pending", async () => {
    let finishRequest: ((value: Response) => void) | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            finishRequest = resolve;
          }),
      ),
    );
    render(<RegisterForm returnTo="/account" />);
    const user = await fillValidRegistration();

    await user.click(screen.getByRole("button", { name: "Đăng ký" }));

    expect(
      await screen.findByRole("button", { name: "Đang đăng ký…" }),
    ).toBeDisabled();
    finishRequest?.(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: "TEST", message: "Dừng thử nghiệm." },
        }),
      ),
    );
  });

  it("preserves entered values when the server returns a field error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            error: {
              code: "EMAIL_ALREADY_EXISTS",
              message: "Email này đã được sử dụng.",
              fieldErrors: { email: ["Email này đã được sử dụng."] },
            },
          }),
          { status: 409, headers: { "content-type": "application/json" } },
        ),
      ),
    );
    render(<RegisterForm returnTo="/account" />);
    const user = await fillValidRegistration();

    await user.click(screen.getByRole("button", { name: "Đăng ký" }));

    expect(await screen.findByText("Email này đã được sử dụng.")).toBeVisible();
    await waitFor(() =>
      expect(screen.getByLabelText("Tên hiển thị")).toHaveValue("Lan"),
    );
    expect(screen.getByLabelText("Email")).toHaveValue("lan@example.com");
  });
});

describe("safeReturnTo", () => {
  it.each([
    ["/checkout", "/checkout"],
    ["/account?tab=orders", "/account?tab=orders"],
    ["https://evil.example", "/account"],
    ["//evil.example", "/account"],
    [undefined, "/account"],
  ])("maps %s to %s", (input, expected) => {
    expect(safeReturnTo(input)).toBe(expected);
  });
});
