export default function AccountLoading() {
  return (
    <main
      className="page-shell space-y-4 py-12"
      aria-label="Đang tải tài khoản"
    >
      <div className="h-10 w-60 animate-pulse rounded bg-pink-100" />
      <div className="h-40 animate-pulse rounded-3xl bg-pink-50" />
    </main>
  );
}
