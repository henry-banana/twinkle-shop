import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  or,
  type SQL,
} from "drizzle-orm";
import type { PgliteAppDatabase } from "@/db/client";
import {
  orderItems,
  orderPaymentProofRevisions,
  orders,
  orderStatusHistory,
  users,
} from "@/db/schema";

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
      .orderBy(desc(orders.createdAt))
      .limit(100);
  }
  async listAll(filters?: {
    q?: string;
    status?: (typeof orders.$inferSelect)["status"];
    paymentMethod?: (typeof orders.$inferSelect)["paymentMethod"];
    page?: number;
    pageSize?: number;
  }) {
    const conditions: SQL[] = [];
    if (filters?.q) {
      const needle = `%${filters.q}%`;
      conditions.push(
        or(
          ilike(orders.code, needle),
          ilike(orders.recipientName, needle),
          ilike(orders.phone, needle),
          ilike(users.email, needle),
        )!,
      );
    }
    if (filters?.status) conditions.push(eq(orders.status, filters.status));
    if (filters?.paymentMethod)
      conditions.push(eq(orders.paymentMethod, filters.paymentMethod));
    const predicate = conditions.length ? and(...conditions) : undefined;
    const pageSize = Math.min(Math.max(filters?.pageSize ?? 20, 1), 100);
    const page = Math.max(filters?.page ?? 1, 1);
    const [items, [totalRow]] = await Promise.all([
      this.db
        .select({ ...getTableColumns(orders), customerEmail: users.email })
        .from(orders)
        .innerJoin(users, eq(orders.userId, users.id))
        .where(predicate)
        .orderBy(desc(orders.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db
        .select({ total: count() })
        .from(orders)
        .innerJoin(users, eq(orders.userId, users.id))
        .where(predicate),
    ]);
    return { items, total: totalRow.total, page, pageSize };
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
  async getByCodeForUser(code: string, userId: string) {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.code, code), eq(orders.userId, userId)))
      .limit(1);
    if (!order) return undefined;
    const items = await this.db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    return { ...order, items };
  }
  async getById(id: string) {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);
    if (!order) return undefined;
    const [items, history, proofRevisions] = await Promise.all([
      this.db.select().from(orderItems).where(eq(orderItems.orderId, id)),
      this.db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, id))
        .orderBy(desc(orderStatusHistory.createdAt)),
      this.db
        .select()
        .from(orderPaymentProofRevisions)
        .where(eq(orderPaymentProofRevisions.orderId, id))
        .orderBy(desc(orderPaymentProofRevisions.createdAt)),
    ]);
    return { ...order, items, history, proofRevisions };
  }
}
