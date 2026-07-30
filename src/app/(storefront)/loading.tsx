export default function StorefrontLoading() {
  return (
    <main
      className="page-shell grid animate-pulse gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Đang tải nội dung"
    >
      {[1, 2, 3].map((item) => (
        <div key={item} className="aspect-square rounded-3xl bg-pink-100" />
      ))}
    </main>
  );
}
