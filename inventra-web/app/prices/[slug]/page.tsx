import type { Metadata } from "next";
import { getPublicProduct } from "../../../lib/public-api";
import { currency, dateLabel } from "../../../lib/format";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product) return { title: "Produto não encontrado", robots: { index: false } };
  return { title: `${product.name} — preços em Manaus | Inventra`,
    description: `Compare ${product.observation_count} preços observados para ${product.name} em supermercados de Manaus.`,
    robots: { index: product.receipt_count >= 2, follow: true } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product) notFound();
  return <div className="public-shell"><header><Link href="/" className="public-logo">◩ &nbsp; Inventra</Link><span>Manaus, Amazonas</span></header><main><Link href="/prices" className="back-link">← Todos os produtos</Link><div className="eyebrow">PREÇOS OBSERVADOS</div><h1>{product.name}</h1><p>{product.observation_count} {product.observation_count === 1 ? "observação" : "observações"} em {product.store_count} {product.store_count === 1 ? "supermercado" : "supermercados"}. Compare a mesma embalagem e confira a data.</p><div className="public-list">{product.observations.map((observation, index) => <div className="public-observation" key={index}><strong>{observation.store}</strong><span>Compra em {dateLabel(observation.issued_at)} · {product.unit}</span><b>{currency(observation.unit_price)}</b></div>)}</div><p className="public-footnote">Estes são preços pagos em compras anteriores. Não garantem o preço atual nem a disponibilidade do produto.</p></main></div>;
}
