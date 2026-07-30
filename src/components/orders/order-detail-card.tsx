import { formatVnd } from "@/components/storefront/format";

const deliveryLabels = {
  PICKUP: "Nhận tại cửa hàng",
  INNER_CITY: "Giao nội thành",
  OUTER_CITY: "Giao ngoại thành",
} as const;

const proofLabels = {
  NOT_REQUIRED: "Không yêu cầu",
  UPLOADED: "Đã tải lên",
  ACCEPTED: "Đã chấp nhận",
  REJECTED: "Bị từ chối",
} as const;

type OrderDetail = {
  code: string;
  status: string;
  createdAt: Date;
  recipientName: string;
  phone: string;
  address: string | null;
  deliveryMethod: keyof typeof deliveryLabels;
  paymentMethod: string;
  paymentProofStatus: keyof typeof proofLabels;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: Array<{
    id: string;
    productName: string;
    variantName: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
};

export function OrderDetailCard({ order }: { order: OrderDetail }) {
  return (
    <div className="rounded-3xl border border-pink-100 bg-white p-6">
      <dl className="grid gap-2 sm:grid-cols-2">
        <div>
          <dt className="font-semibold">Ngày tạo</dt>
          <dd>
            {order.createdAt.toLocaleString("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Cách nhận hàng</dt>
          <dd>{deliveryLabels[order.deliveryMethod]}</dd>
        </div>
        <div>
          <dt className="font-semibold">Người nhận</dt>
          <dd>
            {order.recipientName} · {order.phone}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Thanh toán</dt>
          <dd>
            {order.paymentMethod} · {proofLabels[order.paymentProofStatus]}
          </dd>
        </div>
      </dl>
      {order.address && <p className="mt-3">{order.address}</p>}
      <div className="mt-5 space-y-3 border-t border-pink-100 pt-5">
        {order.items.map((item) => (
          <div key={item.id} className="flex justify-between gap-4">
            <span>
              {item.productName}
              {item.variantName && ` · ${item.variantName}`} × {item.quantity}
              <small className="block text-stone-500">
                Đơn giá {formatVnd(item.unitPrice)}
              </small>
            </span>
            <b>{formatVnd(item.lineTotal)}</b>
          </div>
        ))}
      </div>
      <dl className="mt-5 space-y-2 border-t border-pink-100 pt-5">
        <div className="flex justify-between">
          <dt>Tạm tính</dt>
          <dd>{formatVnd(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Phí giao</dt>
          <dd>{formatVnd(order.deliveryFee)}</dd>
        </div>
        <div className="flex justify-between text-xl font-bold">
          <dt>Tổng</dt>
          <dd>{formatVnd(order.total)}</dd>
        </div>
      </dl>
    </div>
  );
}
