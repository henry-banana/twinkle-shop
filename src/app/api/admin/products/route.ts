import { getDatabase } from "@/db/client";
import { handleProductsCollection } from "@/server/products/http";

export async function GET(request: Request) {
  return handleProductsCollection(request, await getDatabase());
}
export async function POST(request: Request) {
  return handleProductsCollection(request, await getDatabase());
}
