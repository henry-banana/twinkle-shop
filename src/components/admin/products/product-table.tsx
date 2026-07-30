import { formatVnd } from "@/components/storefront/format";
import { ProductActions } from "./product-actions";

type Row = Awaited<
  ReturnType<
    import("@/server/products/repository").ProductRepository["listAdminProducts"]
  >
>[number];
export function ProductTable({ rows }: { rows: Row[] }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-pink-100 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-pink-50">
          <tr>
            <th className="p-4">Sản phẩm</th>
            <th className="p-4">Danh mục</th>
            <th className="p-4">Giá</th>
            <th className="p-4">Trạng thái</th>
            <th className="p-4">Tình trạng</th>
            <th className="p-4">Cập nhật</th>
            <th className="p-4">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ product, category }) => (
            <tr key={product.id} className="border-t border-pink-50">
              <td className="p-4 font-semibold">
                {product.name}
                {product.isBestSeller && " ★"}
              </td>
              <td className="p-4">{category.name}</td>
              <td className="p-4">{formatVnd(product.basePrice)}</td>
              <td className="p-4">{product.isActive ? "Đang bán" : "Đã ẩn"}</td>
              <td className="p-4">{product.availabilityStatus}</td>
              <td className="p-4">
                {product.updatedAt.toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}
              </td>
              <td className="p-4">
                <ProductActions id={product.id} name={product.name} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
