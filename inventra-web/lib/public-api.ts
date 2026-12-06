import type { PublicProduct, PublicProductDetail } from "./models";

// Public pages run on the server and reach the local API directly.
const baseUrl = "http://127.0.0.1:5000/api/public/products";

export async function getPublicProducts(query: string): Promise<PublicProduct[]> {
  try {
    const response = await fetch(`${baseUrl}?q=${encodeURIComponent(query)}`, { cache: "no-store" });
    return response.ok ? (await response.json()).products : [];
  } catch { return []; }
}

export async function getPublicProduct(slug: string): Promise<PublicProductDetail | null> {
  try {
    const response = await fetch(`${baseUrl}/${slug}`, { cache: "no-store" });
    return response.ok ? (await response.json()).product : null;
  } catch { return null; }
}
