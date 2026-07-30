export default function AdminLoading() {
  return (
    <main
      className="page-shell space-y-4 py-12"
      aria-label="Đang tải dữ liệu quản trị"
    >
      <div className="h-10 w-64 animate-pulse rounded bg-pink-100" />
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="h-16 animate-pulse rounded-xl bg-pink-50" />
      ))}
    </main>
  );
}
