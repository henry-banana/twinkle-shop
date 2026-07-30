import { and, desc, eq } from "drizzle-orm";
import type { PgliteAppDatabase } from "@/db/client";
import { orderItems, orders } from "@/db/schema";

export class OrderRepository {
  constructor(private readonly db: PgliteAppDatabase) {}
  async findByIdempotency(userId: string, idempotencyKey: string) {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.userId, userId),
          eq(orders.idempotencyKey, idempotencyKey),
        ),
      )
      .limit(1);
    return order;
  }
  listForUser(userId: string) {
    return this.db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));
  }
  listAll() {
    return this.db.select().from(orders).orderBy(desc(orders.createdAt));
  }
  async getByCode(code: string) {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.code, code))
      .limit(1);
    if (!order) return undefined;
    const items = await this.db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    return { ...order, items };
  }
}
