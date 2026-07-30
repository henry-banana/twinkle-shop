# Storage setup

## Local

Đặt `STORAGE_ADAPTER=local` và `LOCAL_STORAGE_PATH=.local/storage`. Ảnh chuyển khoản và ảnh sản phẩm được ghi dưới thư mục này. `.local/` đã được gitignore.

Ứng dụng chỉ nhận JPG, PNG và WebP; giới hạn dung lượng lấy từ setting `maximum_image_upload_bytes`. Tên file người dùng không được dùng làm đường dẫn lưu trữ.

## Google Drive

1. Tạo OAuth client trong Google Cloud và bật Google Drive API.
2. Lấy refresh token dành cho tài khoản sở hữu Drive.
3. Tạo hai folder riêng: ảnh sản phẩm và ảnh chuyển khoản.
4. Cấu hình adapter cùng năm biến `GOOGLE_*` trong `.env.example`.
5. Ứng dụng tự cấp quyền `anyone: reader` cho từng ảnh sản phẩm sau upload; không cấp quyền công khai cho folder. Folder ảnh chuyển khoản phải để riêng tư; chỉ `ADMIN` được đọc nội dung proof qua server.

Chạy `npm run storage:check` để kiểm tra adapter hiện tại. Kết quả local luôn in cảnh báo development-only để không bị nhầm với Google Drive integration thật.

Nếu upload provider thành công nhưng ghi metadata hoặc quan hệ sản phẩm thất bại, ứng dụng thử xóa file bù trừ và chỉ trả thành công sau khi quan hệ DB đã lưu.

Không commit credential hay refresh token. Khi rotate, thu hồi token cũ, cập nhật Vercel rồi redeploy.
