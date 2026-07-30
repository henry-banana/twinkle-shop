/**
 * Test script: upload một ảnh nhỏ lên /api/admin/uploads/product-image
 * Chạy: node scripts/test-upload.mjs <session-token> <product-id>
 *
 * Lấy session token: F12 → Application → Cookies → session_token
 * Lấy product-id: F12 → Network → xem bất kỳ request /api/admin/products
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const SESSION_TOKEN = process.argv[2];
const PRODUCT_ID = process.argv[3];

if (!SESSION_TOKEN || !PRODUCT_ID) {
  console.error(`
Usage: node scripts/test-upload.mjs <session-token> <product-id>

Cách lấy giá trị:
  session-token : F12 → Application → Cookies → session_token (giá trị)
  product-id    : URL khi edit sản phẩm: /admin/products/<id>
`);
  process.exit(1);
}

// Tạo một ảnh PNG 1x1 pixel để test (không cần file thật)
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
);
const TEMP_FILE = join(import.meta.dirname, "test-image.png");
writeFileSync(TEMP_FILE, TINY_PNG);

console.log(`\n🔧 Test upload API`);
console.log(`   URL     : ${BASE_URL}/api/admin/uploads/product-image`);
console.log(`   Product : ${PRODUCT_ID}`);
console.log(`   Token   : ${SESSION_TOKEN.slice(0, 12)}...\n`);

const form = new FormData();
form.append("file", new Blob([TINY_PNG], { type: "image/png" }), "test.png");
form.append("productId", PRODUCT_ID);
form.append("sortOrder", "99");
form.append("altText", "Test upload ảnh");
form.append("isPrimary", "false");

try {
  const res = await fetch(`${BASE_URL}/api/admin/uploads/product-image`, {
    method: "POST",
    headers: { Cookie: `twinkle_session=${SESSION_TOKEN}` },
    body: form,
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }

  console.log(`📡 HTTP Status : ${res.status} ${res.statusText}`);
  console.log(`📦 Response    :`, json ?? text);

  if (res.ok) {
    console.log("\n✅ Upload thành công! API hoạt động bình thường.");
  } else {
    console.log("\n❌ Upload thất bại. Xem lỗi ở trên.");
  }
} catch (err) {
  console.error("\n💥 Fetch bị lỗi hoàn toàn (ERR_FAILED / network error):");
  console.error("  ", err.message);
  console.log("\n→ Nguyên nhân có thể:");
  console.log("  • Dev server chưa chạy (npm run dev)");
  console.log("  • Google Drive API bị lỗi kết nối");
  console.log("  • Function crash (xem terminal của next dev)");
}
