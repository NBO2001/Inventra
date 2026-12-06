import type { Metadata } from "next";
import { getPublicProduct } from "../../../lib/public-api";
import { PublicProductView } from "../../../features/public-prices/public-prices";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product)
    return { title: "Produto não encontrado", robots: { index: false } };
  return {
    title: `${product.name} — preços em Manaus | Inventra`,
    description: `Compare ${product.observation_count} preços observados para ${product.name} em supermercados de Manaus.`,
    robots: { index: product.receipt_count >= 2, follow: true },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product) notFound();
  return <PublicProductView product={product} />;
}
