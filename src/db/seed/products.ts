import { eq } from "drizzle-orm";

import type { PgliteAppDatabase } from "@/db/client";
import { productCategories, products, productVariants } from "@/db/schema";

const categories = [
  { name: "Phụ kiện", slug: "phu-kien", sortOrder: 1 },
  { name: "Hoa len", slug: "hoa-len", sortOrder: 2 },
  { name: "Thú bông", slug: "thu-bong", sortOrder: 3 },
  { name: "Đồ trang trí", slug: "do-trang-tri", sortOrder: 4 },
] as const;

const catalog = [
  {
    name: "Nơ đan len",
    slug: "no-dan-len",
    category: "phu-kien",
    basePrice: 35_000,
    description:
      "Nơ móc len thủ công xinh xắn, phụ kiện điểm nhấn lý tưởng cho balo và túi xách.",
    image:
      "https://i.ibb.co/jY5pstN/z8012777113529-8caa49fdbe863bac6c9215a9983617e6.jpg",
    isBestSeller: true,
    variants: [
      "Hồng Dâu Tây",
      "Đỏ Rượu Vang",
      "Tím Khói Thơ Mộng",
      "Xanh Mint Dịu Mát",
      "Xanh Baby Trong Trẻo",
    ],
  },
  {
    name: "Bó Hoa Anh Đào Mộng Mơ",
    slug: "bo-hoa-anh-dao-mong-mo",
    category: "hoa-len",
    basePrice: 300_000,
    description:
      "Bó hoa anh đào đan len dịu dàng, lưu giữ nét đẹp mùa xuân không bao giờ tàn. Món quà hoàn hảo để dành tặng người thương.",
    image:
      "https://i.ibb.co/qMtw2ty5/z8029622008070-907d0241e0d7e76c88ba447dbd0d0c41.jpg",
    isBestSeller: true,
    variants: ["Mặc định"],
  },
  {
    name: "Mũ Len Xinh Yêu Ấm Áp",
    slug: "mu-len-xinh-yeu-am-ap",
    category: "phu-kien",
    basePrice: 130_000,
    description:
      "Mũ len thủ công mềm mại, giữ ấm cực tốt và tạo điểm nhấn cho outfit của bạn thêm phần ngọt ngào, đáng yêu.",
    image:
      "https://i.ibb.co/Lhcq2Hmc/z8056464003479-4ac83f957588f23c4d906615ca3b6cde.jpg",
    isBestSeller: false,
    variants: ["Mặc định"],
  },
  {
    name: "Bé Gà Con Béo Ú",
    slug: "be-ga-con-beo-u",
    category: "thu-bong",
    basePrice: 55_000,
    description:
      "Chú gà con bằng len vàng ươm tròn xoe, món đồ decor để bàn cực kỳ đáng yêu và ngộ nghĩnh giúp xua tan mệt mỏi.",
    image:
      "https://i.ibb.co/2YPLpTdP/z8024985723774-13353bbca5dc2a6d519905b51d87e6f0.jpg",
    isBestSeller: false,
    variants: ["Mặc định"],
  },
  {
    name: "Chậu Tulip Chữa Lành",
    slug: "chau-tulip-chua-lanh",
    category: "do-trang-tri",
    basePrice: 90_000,
    description:
      "Chậu hoa tulip đan tay tỉ mỉ. Item trang trí hoàn hảo giúp góc làm việc của bạn thêm rực rỡ và mang lại cảm giác bình yên.",
    image:
      "https://i.ibb.co/HfW7V1Mc/z8029622012752-9f6e291b4975f4bc847f8d19002d9466.jpg",
    isBestSeller: false,
    variants: ["Mặc định"],
  },
  {
    name: "Móc Khóa Hoa Hướng Dương",
    slug: "moc-khoa-hoa-huong-duong",
    category: "phu-kien",
    basePrice: 45_000,
    description:
      "Móc khóa len đan tay tỉ mỉ nhỏ xinh. Điểm nhấn hoàn hảo cho chiếc balo hay chùm chìa khóa của bạn.",
    image:
      "https://i.ibb.co/1GykBRKm/z8013506362537-60c5be6c5b73d065ba7354c737900276.jpg",
    isBestSeller: false,
    variants: ["Mặc định"],
  },
] as const;

export async function seedProducts(db: PgliteAppDatabase) {
  const categoryIds = new Map<string, string>();
  for (const category of categories) {
    const [row] = await db
      .insert(productCategories)
      .values(category)
      .onConflictDoUpdate({
        target: productCategories.slug,
        set: {
          name: category.name,
          sortOrder: category.sortOrder,
          isActive: true,
          updatedAt: new Date(),
        },
      })
      .returning();
    categoryIds.set(category.slug, row.id);
  }

  for (const item of catalog) {
    const [product] = await db
      .insert(products)
      .values({
        categoryId: categoryIds.get(item.category)!,
        name: item.name,
        slug: item.slug,
        description: item.description,
        basePrice: item.basePrice,
        isBestSeller: item.isBestSeller,
        legacyImageUrl: item.image,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          categoryId: categoryIds.get(item.category)!,
          name: item.name,
          description: item.description,
          basePrice: item.basePrice,
          isBestSeller: item.isBestSeller,
          legacyImageUrl: item.image,
          isActive: true,
          updatedAt: new Date(),
        },
      })
      .returning();

    const existingVariants = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, product.id));
    await db
      .update(productVariants)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(productVariants.productId, product.id));
    for (const [sortOrder, name] of item.variants.entries()) {
      const existing = existingVariants.find(
        (variant) => variant.name === name,
      );
      if (existing) {
        await db
          .update(productVariants)
          .set({ isActive: true, sortOrder, updatedAt: new Date() })
          .where(eq(productVariants.id, existing.id));
      } else {
        await db.insert(productVariants).values({
          productId: product.id,
          name,
          sortOrder,
          isActive: true,
        });
      }
    }
  }
}
