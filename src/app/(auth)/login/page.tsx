import { AuthFormShell } from "@/features/auth/auth-form-shell";
import { LoginForm } from "@/features/auth/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  return (
    <AuthFormShell
      title="Chào mừng trở lại"
      intro="Đăng nhập để tiếp tục giỏ hàng và xem lịch sử đơn."
      alternateLabel="Chưa có tài khoản? Đăng ký"
      alternateHref={`/register${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`}
    >
      <LoginForm returnTo={returnTo} />
    </AuthFormShell>
  );
}
