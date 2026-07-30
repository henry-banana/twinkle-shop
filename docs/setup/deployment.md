# Triển khai Twinkle Heart lên Vercel như thế nào?

Tài liệu này hướng dẫn triển khai nhánh `main` lên Vercel bằng GitHub. Ứng dụng production bắt buộc dùng Neon PostgreSQL và Google Drive. Hãy hoàn tất từng bước theo thứ tự để tránh deploy thành công nhưng lỗi khi đăng nhập, tải ảnh hoặc dùng chatbot.

## Chuẩn bị trước khi deploy

Bạn cần các tài nguyên sau:

- Repository GitHub `henry-banana/twinkle-shop`
- Một Neon database đã có pooled connection URL
- Một Google OAuth client có refresh token còn hiệu lực
- Hai Google Drive folder riêng cho ảnh sản phẩm và ảnh chuyển khoản
- Node.js 20 trở lên trên máy chạy migration
- Quyền tạo project và environment variable trên Vercel

Không commit `.env`, `.env.local`, refresh token hoặc mật khẩu admin. `.gitignore` của dự án đã loại các file này khỏi Git.

## Kiểm tra code và hạ tầng production

Chạy các lệnh sau tại thư mục `twinkle-shop`. Các quality gate phải kết thúc với exit code `0`.

```powershell
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

Đặt các biến Neon và Google Drive thật trong `.env` hoặc `.env.local`, rồi kiểm tra kết nối:

```powershell
npm run db:migrate
npm run storage:check
```

`storage:check` phải in thông báo Google Drive readiness. Kết quả `DEVELOPMENT ONLY` chỉ kiểm tra filesystem local và không đủ điều kiện deploy.

Chạy seed ở lần khởi tạo database đầu tiên:

```powershell
npm run db:seed
```

Seed có tính lặp lại, nhưng nó cập nhật lại sáu sản phẩm mẫu, category, variant và knowledge chatbot theo source code. Không chạy seed trên catalog đã được admin tùy chỉnh nếu bạn không muốn đồng bộ lại các bản ghi mẫu. Các lần deploy chỉ thay code không cần chạy seed.

## Cấu hình environment variable trên Vercel

Mở **Project Settings → Environment Variables** sau khi import repository. Cấu hình các biến sau cho **Production**. Không sao chép credential Neon hoặc Google Drive production sang **Preview** vì code chưa duyệt trên nhánh khác có thể đọc và ghi dữ liệu thật.

| Biến | Giá trị production | Bảo mật |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Domain chính, ví dụ `https://twinkle-shop.vercel.app` | Công khai |
| `AUTH_SECRET` | Chuỗi ngẫu nhiên dài ít nhất 32 ký tự | Bí mật |
| `DATABASE_ADAPTER` | `neon` | Công khai |
| `DATABASE_URL` | Pooled connection URL của Neon | Bí mật |
| `STORAGE_ADAPTER` | `google-drive` | Công khai |
| `GOOGLE_CLIENT_ID` | OAuth client ID | Bí mật |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret | Bí mật |
| `GOOGLE_REFRESH_TOKEN` | Refresh token của tài khoản sở hữu Drive | Bí mật |
| `GOOGLE_PRODUCT_IMAGE_FOLDER_ID` | ID folder ảnh sản phẩm | Bí mật |
| `GOOGLE_PAYMENT_PROOF_FOLDER_ID` | ID folder ảnh chuyển khoản | Bí mật |

Không thêm các biến sau vào production:

- `LOCAL_STORAGE_PATH`: chỉ dùng với storage local
- `ADMIN_SEED_EMAIL`: chỉ dùng trong lần seed admin từ môi trường bảo vệ
- `ADMIN_SEED_PASSWORD`: chỉ dùng trong lần seed admin từ môi trường bảo vệ

Vercel đặt `NODE_ENV=production` khi build và cung cấp biến hệ thống `VERCEL`. Bạn không cần tạo hai biến này thủ công.

Dự án hiện không tách hạ tầng Preview. Trong **Project Settings → Build and Deployment → Ignored Build Step**, chọn **Only build production**. Nếu cần Preview sau này, hãy tạo Neon branch hoặc database, hai Drive folder và OAuth credential riêng rồi gán chúng cho scope **Preview**.

Tạo `AUTH_SECRET` bằng Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Hai folder Google Drive phải có ID khác nhau. Không cấp quyền `anyone` cho folder ảnh chuyển khoản. Xem [cấu hình Google Drive](./google-drive.md) nếu `storage:check` không đạt.

## Import repository vào Vercel

Repository đã có Git remote nhưng chưa liên kết với Vercel. Cách phù hợp hiện tại là import qua Vercel Dashboard:

1. Đẩy commit đã kiểm thử lên nhánh `main` của GitHub
2. Mở Vercel Dashboard và chọn **Add New → Project**
3. Chọn repository `henry-banana/twinkle-shop`
4. Giữ **Root Directory** là repository root
5. Chọn **Framework Preset: Next.js**
6. Chọn Node.js 20.x trở lên trong **Project Settings → General**
7. Đặt **Install Command** thành `npm ci`
8. Giữ **Build Command** là `npm run build`
9. Giữ **Output Directory** theo mặc định của Next.js
10. Thêm các environment variable ở phần trên
11. Chọn **Deploy**

Nếu Vercel cấp domain khác giá trị `NEXT_PUBLIC_APP_URL`, cập nhật biến này theo domain thật rồi redeploy. Environment variable mới chỉ có hiệu lực với deployment được tạo sau khi cập nhật. Xem [tài liệu environment variable của Vercel](https://vercel.com/docs/environment-variables) để kiểm tra scope Production và Preview.

Vercel sẽ tạo production deployment khi có commit mới trên nhánh `main`. Các nhánh khác tạo preview deployment. Xem [quy trình deploy Git repository của Vercel](https://vercel.com/docs/git) nếu bạn đổi production branch.

## Tạo tài khoản admin đầu tiên

Không tạo admin bằng giao diện đăng ký vì tài khoản mới có role khách hàng. Tạo admin từ máy bảo vệ có cấu hình Neon production:

```powershell
$env:ADMIN_SEED_EMAIL="admin_email@example.com"
$env:ADMIN_SEED_PASSWORD="admin_password_at_least_12_chars"
npm run db:seed
Remove-Item Env:ADMIN_SEED_EMAIL
Remove-Item Env:ADMIN_SEED_PASSWORD
```

Lệnh seed sẽ tạo admin mới hoặc cập nhật mật khẩu của email đã có. Không lưu hai giá trị này vào Git, PowerShell profile hoặc Vercel.

## Kiểm tra deployment sau khi lên mạng

Mở domain production và kiểm tra theo thứ tự:

1. Trang chủ, cửa hàng, FAQ và liên hệ hiển thị đúng trên điện thoại và desktop
2. Đăng ký một tài khoản khách và đăng nhập lại
3. Thêm sản phẩm có variant vào giỏ
4. Đặt một đơn COD và mở lại đơn trong **Tài khoản**
5. Đặt một đơn chuyển khoản kèm ảnh xác nhận
6. Đăng nhập admin, mở ảnh xác nhận và đổi trạng thái đơn
7. Upload một ảnh sản phẩm rồi kiểm tra URL `/api/assets/{asset_id}`
8. Hỏi chatbot `mua hàng`, `ship`, `thanh toán` và `cái này làm gì`
9. Xác nhận `ship` và `thanh toán` hiện các lựa chọn thay vì câu fallback chung
10. Kiểm tra analytics admin và xác nhận khách thường không mở được API admin

## Deploy các bản cập nhật tiếp theo

Mỗi lần phát hành, chạy quality gate và migration trước khi đẩy `main`:

```powershell
git pull --ff-only origin main
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run db:migrate
git push origin main
```

Chỉ chạy `npm run db:seed` khi commit thay đổi dữ liệu seed và bạn chấp nhận cập nhật lại catalog mẫu. Không dùng `drizzle-kit push` với production. Hãy tạo migration mới và áp dụng theo thứ tự trong `drizzle/`.

Khi đổi secret hoặc folder ID, cập nhật biến trên Vercel rồi redeploy. Thu hồi refresh token cũ sau khi bản mới đã vượt qua `storage:check` và kiểm tra upload.

## Xử lý lỗi deployment

### Production requires Neon and Google Drive adapters

Kiểm tra `DATABASE_ADAPTER=neon` và `STORAGE_ADAPTER=google-drive`. Production cố ý không fallback sang PGlite hoặc filesystem local.

### DATABASE_URL is required for Neon

Kiểm tra `DATABASE_URL` đã được gán cho đúng Vercel environment. Dùng pooled URL của Neon và chạy lại `npm run db:migrate` từ máy bảo vệ.

### All Google Drive variables are required

Kiểm tra đủ năm biến `GOOGLE_*`. Sau khi sửa biến, tạo deployment mới vì deployment cũ không nhận giá trị mới.

### invalid_grant hoặc refresh token hết hiệu lực

Tạo refresh token mới bằng đúng OAuth client và tài khoản sở hữu Drive. Cập nhật `GOOGLE_REFRESH_TOKEN`, chạy `npm run storage:check`, redeploy rồi thu hồi token cũ.

### Payment-proof folder has a public permission

Mở quyền chia sẻ của folder ảnh chuyển khoản và xóa quyền truy cập công khai. Folder này chỉ được đọc qua API có kiểm tra role `ADMIN`.

### Build đạt nhưng website lỗi sau khi mở

Mở **Vercel → Project → Logs** và tìm lỗi validation environment, Neon hoặc Google Drive. Không đổi adapter production sang `pglite` hoặc `local` để bỏ qua lỗi.

## Rollback an toàn

Nếu lỗi nằm trong code, tạo commit đảo ngược rồi đẩy lại `main`:

```powershell
git revert commit_sha_to_revert
git push origin main
```

Không rollback database bằng cách xóa migration đã chạy. Tạo một migration tiến về phía trước để sửa schema hoặc dữ liệu, kiểm thử trên bản sao rồi áp dụng vào Neon production.
