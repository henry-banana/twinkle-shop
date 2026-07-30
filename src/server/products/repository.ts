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
  images: Array<{
    id: string;
    url: string;
    altText: string | null;
    isPrimary: boolean;
    sortOrder: number;
  }>;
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
      page?: number;
      pageSize?: number;
    } = {},
  ): Promise<PublicProduct[]> {
    const conditions = [
      eq(products.isActive, true),
      eq(productCategories.isActive, true),
    ];
    if (filters.category)
      conditions.push(eq(productCategories.slug, filters.category));
    if (filters.bestseller) conditions.push(eq(products.isBestSeller, true));
    const pageSize = Math.min(Math.max(filters.pageSize ?? 24, 1), 24);
    const page = Math.max(filters.page ?? 1, 1);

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
      .orderBy(asc(products.createdAt), asc(products.name))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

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

  listAdminProducts(filters: { page?: number; pageSize?: number } = {}) {
    const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
    const page = Math.max(filters.page ?? 1, 1);
    return this.db
      .select({ product: products, category: productCategories })
      .from(products)
      .innerJoin(
        productCategories,
        eq(products.categoryId, productCategories.id),
      )
      .orderBy(asc(products.name))
      .limit(pageSize)
      .offset((page - 1) * pageSize);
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
    const [variants, images] = await Promise.all([
      this.db
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, id))
        .orderBy(asc(productVariants.sortOrder)),
      this.db
        .select({
          id: productImages.id,
          imageAssetId: productImages.imageAssetId,
          variantId: productImages.variantId,
          altText: productImages.altText,
          isPrimary: productImages.isPrimary,
          sortOrder: productImages.sortOrder,
        })
        .from(productImages)
        .where(eq(productImages.productId, id))
        .orderBy(asc(productImages.sortOrder)),
    ]);
    return { ...product, variants, images };
  }

  private async withActiveVariants<
    T extends Omit<PublicProduct, "variants" | "images">,
  >(product: T): Promise<PublicProduct> {
    const [variants, imageRows] = await Promise.all([
      this.db
        .select()
        .from(productVariants)
        .where(
          and(
            eq(productVariants.productId, product.id),
            eq(productVariants.isActive, true),
          ),
        )
        .orderBy(asc(productVariants.sortOrder), asc(productVariants.name)),
      this.db
        .select({
          id: productImages.id,
          assetId: imageAssets.id,
          altText: productImages.altText,
          isPrimary: productImages.isPrimary,
          sortOrder: productImages.sortOrder,
        })
        .from(productImages)
        .innerJoin(imageAssets, eq(productImages.imageAssetId, imageAssets.id))
        .where(eq(productImages.productId, product.id))
        .orderBy(asc(productImages.sortOrder)),
    ]);
    const images = imageRows
      .map((image) => ({
        id: image.id,
        url: `/api/assets/${image.assetId}`,
        altText: image.altText,
        isPrimary: image.isPrimary,
        sortOrder: image.sortOrder,
      }))
      .sort(
        (left, right) =>
          Number(right.isPrimary) - Number(left.isPrimary) ||
          left.sortOrder - right.sortOrder,
      );
    if (images.length === 0 && product.legacyImageUrl)
      images.push({
        id: `legacy-${product.id}`,
        url: product.legacyImageUrl,
        altText: product.name,
        isPrimary: true,
        sortOrder: 0,
      });
    return {
      ...product,
      legacyImageUrl: images[0]?.url ?? product.legacyImageUrl,
      variants,
      images,
    };
  }
}
