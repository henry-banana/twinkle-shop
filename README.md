# Twinkle Heart

MVP bán đồ len thủ công chạy end-to-end trên Next.js 16, React 19, Drizzle và PostgreSQL. Local dùng PGlite + filesystem; production dùng Neon + Google Drive qua cùng domain services.

## Chạy local

Yêu cầu Node.js 20+.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run db:migrate
npm run db:seed
npm run dev
```

Mở `http://localhost:3000`. Muốn có tài khoản admin local, điền `ADMIN_SEED_EMAIL` và `ADMIN_SEED_PASSWORD` trong `.env.local`, rồi chạy lại `npm run db:seed`. Seed có tính idempotent.

## Chức năng

- Đăng ký/đăng nhập bằng session cookie HttpOnly và mật khẩu bcrypt.
- Catalog thật từ DB, biến thể, giỏ hàng persistent và checkout server-trusted.
- COD/chuyển khoản kèm ảnh xác nhận, duyệt/thay ảnh và lịch sử revision; đơn hàng có idempotency, snapshot giá và transition graph.
- Quản trị category, variant, gallery ảnh, sản phẩm, đơn hàng có tìm/lọc/phân trang, cấu hình, chatbot knowledge và analytics.
- Chatbot deterministic dùng `pg_trgm` + scoring từ nội dung được duyệt, có import preview/confirm, không dùng LLM.
- Local/Google Drive storage adapter; PGlite/Neon database adapter.

## Quality gate

```powershell
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm audit --omit=dev
```

Tài liệu cấu hình chi tiết nằm trong `docs/setup/`.
Xem hướng dẫn tiếng Việt theo từng biến môi trường tại
[`docs/setup/huong-dan-env-local.md`](docs/setup/huong-dan-env-local.md).
