import { and, asc, eq } from "drizzle-orm";

import type { PgliteAppDatabase } from "@/db/client";
import {
  productCategories,
  productImages,
  products,
  productVariants,
  imageAssets,
  type ProductVariant,
} from "@/db/schema";

export type PublicProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  basePrice: number;
  availabilityStatus: "AVAILABLE" | "MADE_TO_ORDER" | "OUT_OF_STOCK";
  maxQuantityPerOrder: number;
  isBestSeller: boolean;
  legacyImageUrl: string | null;
  category: { id: string; name: string; slug: string };
  variants: ProductVariant[];
};

export class ProductRepository {
  constructor(private readonly db: PgliteAppDatabase) {}

  listPublicCategories() {
    return this.db
      .select()
      .from(productCategories)
      .where(eq(productCategories.isActive, true))
      .orderBy(asc(productCategories.sortOrder), asc(productCategories.name));
  }

  async listPublicProducts(
    filters: {
      category?: string;
      bestseller?: boolean;
    } = {},
  ): Promise<PublicProduct[]> {
    const conditions = [
      eq(products.isActive, true),
      eq(productCategories.isActive, true),
    ];
    if (filters.category)
      conditions.push(eq(productCategories.slug, filters.category));
    if (filters.bestseller) conditions.push(eq(products.isBestSeller, true));

    const rows = await this.db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        description: products.description,
        basePrice: products.basePrice,
        availabilityStatus: products.availabilityStatus,
        maxQuantityPerOrder: products.maxQuantityPerOrder,
        isBestSeller: products.isBestSeller,
        legacyImageUrl: products.legacyImageUrl,
        category: {
          id: productCategories.id,
          name: productCategories.name,
          slug: productCategories.slug,
        },
      })
      .from(products)
      .innerJoin(
        productCategories,
        eq(products.categoryId, productCategories.id),
      )
      .where(and(...conditions))
      .orderBy(asc(products.createdAt), asc(products.name));

    return Promise.all(rows.map((row) => this.withActiveVariants(row)));
  }

  async getPublicProductBySlug(
    slug: string,
  ): Promise<PublicProduct | undefined> {
    const [row] = await this.db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        description: products.description,
        basePrice: products.basePrice,
        availabilityStatus: products.availabilityStatus,
        maxQuantityPerOrder: products.maxQuantityPerOrder,
        isBestSeller: products.isBestSeller,
        legacyImageUrl: products.legacyImageUrl,
        category: {
          id: productCategories.id,
          name: productCategories.name,
          slug: productCategories.slug,
        },
      })
      .from(products)
      .innerJoin(
        productCategories,
        eq(products.categoryId, productCategories.id),
      )
      .where(
        and(
          eq(products.slug, slug),
          eq(products.isActive, true),
          eq(productCategories.isActive, true),
        ),
      )
      .limit(1);
    return row ? this.withActiveVariants(row) : undefined;
  }

  listAdminProducts() {
    return this.db
      .select({ product: products, category: productCategories })
      .from(products)
      .innerJoin(
        productCategories,
        eq(products.categoryId, productCategories.id),
      )
      .orderBy(asc(products.name));
  }

  async findProductForWrite(id: string) {
    const [product] = await this.db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1);
    return product;
  }

  async getAdminProduct(id: string) {
    const product = await this.findProductForWrite(id);
    if (!product) return undefined;
    const variants = await this.db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.sortOrder));
    return { ...product, variants };
  }

  private async withActiveVariants<T extends Omit<PublicProduct, "variants">>(
    product: T,
  ): Promise<PublicProduct> {
    const variants = await this.db
      .select()
      .from(productVariants)
      .where(
        and(
          eq(productVariants.productId, product.id),
          eq(productVariants.isActive, true),
        ),
      )
      .orderBy(asc(productVariants.sortOrder), asc(productVariants.name));
    const [image] = await this.db
      .select({ id: imageAssets.id })
      .from(productImages)
      .innerJoin(imageAssets, eq(productImages.imageAssetId, imageAssets.id))
      .where(
        and(
          eq(productImages.productId, product.id),
          eq(productImages.isPrimary, true),
        ),
      )
      .limit(1);
    return {
      ...product,
      legacyImageUrl: image
        ? `/api/assets/${image.id}`
        : product.legacyImageUrl,
      variants,
    };
  }
}
