import Icon from "../../components/icon";
import { currency, dateLabel } from "../../lib/format";
import Empty from "../../components/empty";
import type { usePrices } from "../workspace/use-prices";
type Props = {
  prices: Pick<
    ReturnType<typeof usePrices>,
    "priceQuery" | "setPriceQuery" | "observations"
  >;
  onImport: () => void;
};

export default function CommunityPrices({ prices, onImport }: Props) {
  const { priceQuery, setPriceQuery, observations } = prices;
  return (
    <section>
      <div className="eyebrow">PREÇOS OBSERVADOS EM MANAUS</div>
      <h1 className="page-title">Compare com contexto.</h1>
      <p className="lead">
        Preços compartilhados por pessoas que aceitaram contribuir. Sempre
        confira a data e o tamanho da embalagem.
      </p>
      <div className="search-box">
        <Icon name="tag" />
        <input
          aria-label="Buscar produto"
          value={priceQuery}
          onChange={(e) => setPriceQuery(e.target.value)}
          placeholder="Busque um produto, marca ou embalagem"
        />
      </div>
      <div className="panel">
        <div className="panel-head">
          <div>
            <h3>Observações recentes</h3>
            <p>{observations.length} registros encontrados</p>
          </div>
        </div>
        {observations.length ? (
          <div className="price-table">
            <div className="table-head">
              <span>PRODUTO</span>
              <span>SUPERMERCADO</span>
              <span>OBSERVADO EM</span>
              <span>PREÇO UNIT.</span>
            </div>
            {observations.map((obs, i) => (
              <div className="table-row" key={i}>
                <strong>
                  {obs.name}
                  <small>{obs.unit}</small>
                </strong>
                <span>{obs.store}</span>
                <span>{dateLabel(obs.issued_at)}</span>
                <b>{currency(obs.unit_price)}</b>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title="Ainda não há preços compartilhados"
            text="Ao importar uma nota, você pode contribuir com preços sem publicar seus dados pessoais."
            action={onImport}
          />
        )}
      </div>
    </section>
  );
}
