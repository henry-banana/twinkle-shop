import { AuthFormShell } from "@/features/auth/auth-form-shell";
import { RegisterForm } from "@/features/auth/register-form";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  return (
    <AuthFormShell
      title="Tạo tài khoản"
      intro="Đăng ký nhanh để lưu đơn hàng và tiếp tục thanh toán."
      alternateLabel="Đã có tài khoản? Đăng nhập"
      alternateHref={`/login${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`}
    >
      <RegisterForm returnTo={returnTo} />
    </AuthFormShell>
  );
}
