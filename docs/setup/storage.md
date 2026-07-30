# Storage setup

## Local

Đặt `STORAGE_ADAPTER=local` và `LOCAL_STORAGE_PATH=.local/storage`. Ảnh chuyển khoản và ảnh sản phẩm được ghi dưới thư mục này. `.local/` đã được gitignore.

Ứng dụng chỉ nhận JPG, PNG và WebP; giới hạn dung lượng lấy từ setting `maximum_image_upload_bytes`. Tên file người dùng không được dùng làm đường dẫn lưu trữ.

## Google Drive

1. Tạo OAuth client trong Google Cloud và bật Google Drive API.
2. Lấy refresh token dành cho tài khoản sở hữu Drive.
3. Tạo hai folder riêng: ảnh sản phẩm và ảnh chuyển khoản.
4. Cấu hình adapter cùng năm biến `GOOGLE_*` trong `.env.example`.
5. Chỉ chia sẻ folder ảnh sản phẩm nếu cần công khai. Folder ảnh chuyển khoản phải để riêng tư; ứng dụng kiểm tra owner/admin trước khi đọc.

Không commit credential hay refresh token. Khi rotate, thu hồi token cũ, cập nhật Vercel rồi redeploy.
