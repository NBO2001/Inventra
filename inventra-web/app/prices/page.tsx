import { PublicPricesView } from "../../features/public-prices/public-prices";
import type { Metadata } from "next";
import { getPublicProducts } from "../../lib/public-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Preços de supermercado em Manaus | Inventra",
  description:
    "Compare preços observados em compras de supermercado em Manaus, com data e informações do produto.",
  robots: { index: true, follow: true },
};

export default async function PublicPrices({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const products = await getPublicProducts(q);
  return <PublicPricesView query={q} products={products} />;
}
