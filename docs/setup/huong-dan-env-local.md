# Hướng dẫn lấy từng biến môi trường để chạy local

Tài liệu này đi theo đúng thứ tự trong `.env.example`. Nếu chỉ muốn chạy thử
trên máy, bạn **không cần** Neon hoặc Google Drive: dùng PGlite và thư mục local
là đủ.

## 1. Tạo file `.env.local`

Tại thư mục gốc dự án, chạy PowerShell:

```powershell
Copy-Item .env.example .env.local
```

`.env.local` đã được Git bỏ qua. Không điền secret thật vào `.env.example` và
không gửi nội dung `.env.local` lên chat, issue hoặc commit.

## 2. Cấu hình local tối thiểu

Đây là cấu hình khuyên dùng cho lần chạy đầu:

```dotenv
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
AUTH_SECRET=THAY_BANG_CHUOI_DA_TAO_O_BUOC_DUOI

DATABASE_ADAPTER=pglite
DATABASE_URL=

STORAGE_ADAPTER=local
LOCAL_STORAGE_PATH=.local/storage
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
GOOGLE_PRODUCT_IMAGE_FOLDER_ID=
GOOGLE_PAYMENT_PROOF_FOLDER_ID=

ADMIN_SEED_EMAIL=admin-local@example.test
ADMIN_SEED_PASSWORD=doi-mat-khau-local-123
```

### Bảng giải thích từng biến

| Biến | Giá trị khi chạy local | Lấy ở đâu / dùng để làm gì |
| --- | --- | --- |
| `NODE_ENV` | `development` | Tự đặt; không cần lấy từ dịch vụ nào. |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | URL mà `npm run dev` phục vụ mặc định. Biến này được đưa ra trình duyệt nên không được chứa secret. |
| `AUTH_SECRET` | Chuỗi ngẫu nhiên tối thiểu 32 ký tự | Tạo bằng lệnh ở mục 3; dùng để bảo vệ phiên đăng nhập. |
| `DATABASE_ADAPTER` | `pglite` | Chọn database nhúng trên máy; dữ liệu nằm trong `.pglite/`. |
| `DATABASE_URL` | Để trống | Chỉ cần khi đổi adapter sang `neon`. |
| `STORAGE_ADAPTER` | `local` | Lưu ảnh thử nghiệm vào filesystem local. |
| `LOCAL_STORAGE_PATH` | `.local/storage` | Tự đặt; thư mục sẽ được ứng dụng tạo và đã được Git bỏ qua. |
| `GOOGLE_CLIENT_ID` | Để trống | Chỉ cần khi thử Google Drive; cách lấy ở mục 5. |
| `GOOGLE_CLIENT_SECRET` | Để trống | Chỉ cần khi thử Google Drive; đây là secret server-side. |
| `GOOGLE_REFRESH_TOKEN` | Để trống | Chỉ cần khi thử Google Drive; cho phép server lấy access token mới. |
| `GOOGLE_PRODUCT_IMAGE_FOLDER_ID` | Để trống | ID thư mục Drive dành riêng cho ảnh sản phẩm. |
| `GOOGLE_PAYMENT_PROOF_FOLDER_ID` | Để trống | ID thư mục Drive riêng tư dành cho ảnh thanh toán; phải khác ID ảnh sản phẩm. |
| `ADMIN_SEED_EMAIL` | Email local tùy chọn | Dùng làm tài khoản admin sau khi chạy seed. Nên dùng miền `.test`, không cần email thật. |
| `ADMIN_SEED_PASSWORD` | Mật khẩu local tối thiểu 12 ký tự | Chỉ dùng để seed/đổi mật khẩu admin local. Không tái sử dụng mật khẩu cá nhân. |

## 3. Tạo `AUTH_SECRET`

Chạy lệnh sau và chỉ sao chép kết quả vào `AUTH_SECRET` trong `.env.local`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Mỗi môi trường nên dùng một secret khác nhau. Nếu đổi secret, các phiên đăng
nhập cũ sẽ không còn hợp lệ.

## 4. Tùy chọn: lấy `DATABASE_URL` từ Neon để thử local

Bỏ qua mục này nếu đang dùng `DATABASE_ADAPTER=pglite`.

1. Đăng nhập [Neon Console](https://console.neon.tech/) và tạo project.
2. Trong Project Dashboard, bấm **Connect**.
3. Chọn **Connection string**, database/branch cần dùng và sao chép URL đầy đủ.
4. Điền:

   ```dotenv
   DATABASE_ADAPTER=neon
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   ```

5. Không xóa các tham số bảo mật do Neon thêm vào connection string.

`DATABASE_URL` chứa mật khẩu database, vì vậy chỉ lưu trong `.env.local` hoặc
secret manager. Neon xác nhận connection string hiện được lấy từ nút **Connect**
trên Project Dashboard.

## 5. Tùy chọn: lấy bộ biến Google Drive để thử local

Bỏ qua mục này nếu đang dùng `STORAGE_ADAPTER=local`.

### 5.1. Tạo OAuth client

1. Mở [Google Cloud Console](https://console.cloud.google.com/) và tạo/chọn project.
2. Vào **APIs & Services → Library**, bật **Google Drive API**.
3. Cấu hình **OAuth consent screen**. Khi app ở trạng thái Testing, thêm tài
   khoản Google sẽ sở hữu thư mục Drive vào danh sách test users.
4. Vào **Credentials → Create credentials → OAuth client ID**.
5. Chọn loại **Web application** và thêm Authorized redirect URI:

   ```text
   https://developers.google.com/oauthplayground
   ```

6. Sao chép Client ID và Client secret vào:

   ```dotenv
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```

### 5.2. Tạo refresh token bằng OAuth 2.0 Playground

1. Mở [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/).
2. Mở biểu tượng bánh răng, bật **Use your own OAuth credentials**, rồi nhập
   Client ID và Client secret vừa tạo.
3. Ở bước **Select & authorize APIs**, nhập scope:

   ```text
   https://www.googleapis.com/auth/drive
   ```

4. Bấm **Authorize APIs**, đăng nhập đúng test user và chấp thuận quyền.
5. Bấm **Exchange authorization code for tokens**.
6. Sao chép giá trị **Refresh token** vào:

   ```dotenv
   GOOGLE_REFRESH_TOKEN=...
   ```

Ứng dụng cần offline access để tự làm mới access token khi không có người dùng
đăng nhập. Scope `drive` có quyền rộng và thuộc nhóm restricted; chỉ dùng với
tài khoản/thư mục dành riêng cho ứng dụng, giữ app ở Testing khi thử nội bộ và
không phát hành công khai nếu chưa hoàn tất yêu cầu xác minh của Google.

### 5.3. Tạo hai thư mục và lấy folder ID

1. Trong Google Drive của cùng tài khoản, tạo hai thư mục riêng, ví dụ:
   - `twinkle-product-images`
   - `twinkle-payment-proofs-private`
2. Mở từng thư mục. URL có dạng:

   ```text
   https://drive.google.com/drive/folders/FOLDER_ID
   ```

3. Phần sau `/folders/` là ID cần điền:

   ```dotenv
   GOOGLE_PRODUCT_IMAGE_FOLDER_ID=ID_THU_MUC_ANH_SAN_PHAM
   GOOGLE_PAYMENT_PROOF_FOLDER_ID=ID_THU_MUC_ANH_THANH_TOAN
   ```

4. Hai ID bắt buộc khác nhau. Không bật chia sẻ công khai cho thư mục ảnh thanh
   toán.
5. Đổi adapter và kiểm tra kết nối:

   ```dotenv
   STORAGE_ADAPTER=google-drive
   ```

   ```powershell
   npm run storage:check
   ```

Lưu ý: lệnh kiểm tra chỉ đọc quyền/folder và không in credential ra terminal.

## 6. Tạo tài khoản admin local

Điền `ADMIN_SEED_EMAIL` và `ADMIN_SEED_PASSWORD`, sau đó chạy seed. Seed có tính
idempotent: chạy lại với cùng email sẽ cập nhật role và mật khẩu của tài khoản đó.

```powershell
npm run db:migrate
npm run db:seed
```

Nếu không cần trang quản trị, có thể để trống cả hai biến admin và tự đăng ký tài
khoản khách hàng trên giao diện.

## 7. Chạy thử

```powershell
npm ci
npm run db:migrate
npm run db:seed
npm run storage:check
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Khi dùng PGlite + local
storage, giao diện sẽ hiện banner development để tránh nhầm với tích hợp thật.

Kiểm tra nhanh:

1. Đăng ký/đăng nhập tài khoản khách.
2. Thêm sản phẩm vào giỏ, reload để kiểm tra giỏ vẫn còn.
3. Tạo thử đơn COD.
4. Đăng nhập admin tại `/login`, mở `/admin/products` và `/admin/orders`.
5. Nếu đã cấu hình Drive, tạo đơn chuyển khoản kèm ảnh rồi kiểm tra luồng duyệt.

## 8. Lỗi thường gặp

- `AUTH_SECRET` quá ngắn: tạo lại bằng lệnh ở mục 3.
- `Production requires Neon and Google Drive adapters`: giữ
  `NODE_ENV=development`, không đặt `VERCEL=1` khi chạy local tối giản.
- `DATABASE_URL is required for Neon`: điền connection string hoặc chuyển lại
  `DATABASE_ADAPTER=pglite`.
- `All Google Drive variables are required`: điền đủ năm biến Google hoặc chuyển
  lại `STORAGE_ADAPTER=local`.
- Hai folder ID giống nhau: tạo hai thư mục độc lập và sao chép lại ID.
- Google trả `invalid_grant`: tạo lại refresh token, chắc chắn dùng đúng OAuth
  client/test user và không thu hồi quyền của app.

## Tài liệu chính thức tham khảo

- [Neon: lấy connection string từ Connect modal](https://neon.com/docs/connect/connection-errors)
- [Google OAuth 2.0 cho web server và offline access](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Google Drive API scopes và lưu refresh token an toàn](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
