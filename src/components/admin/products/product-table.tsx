import Link from "next/link";
import { formatVnd } from "@/components/storefront/format";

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
              <td className="p-4">
                <Link
                  className="font-semibold text-[var(--pink-dark)]"
                  href={`/admin/products/${product.id}`}
                >
                  Chỉnh sửa
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
