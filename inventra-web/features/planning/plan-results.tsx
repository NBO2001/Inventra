import { currency, dateLabel } from "../../lib/format";
import type { Plan } from "../../lib/models";

export default function PlanResults({ plan }: { plan: NonNullable<Plan> }) {
  return (
    <div className="panel result">
      <div className="eyebrow">MELHOR ESTIMATIVA DISPONÍVEL</div>
      <h3>{currency(plan.total)}</h3>
      {plan.single_store_total && Object.keys(plan.stores).length > 1 && (
        <p>
          Um mercado: {currency(plan.single_store_total)} · economia estimada:{" "}
          {currency(Number(plan.single_store_total) - Number(plan.total))}
        </p>
      )}
      <p>
        {plan.coverage}/{plan.count} itens com preço observado ·{" "}
        {Object.keys(plan.stores).length}{" "}
        {Object.keys(plan.stores).length === 1 ? "mercado" : "mercados"}
      </p>
      {Object.entries(plan.stores).map(([store, items]) => (
        <div className="store-result" key={store}>
          <strong>{store}</strong>
          {items.map((item, i) => (
            <div key={i}>
              <span>
                {item.name} <small>· {dateLabel(item.observed_at)}</small>
              </span>
              <b>{currency(item.amount)}</b>
            </div>
          ))}
        </div>
      ))}
      {plan.missing.length > 0 && (
        <div className="missing">
          <strong>Sem preço comparável</strong>
          <p>{plan.missing.join(", ")}</p>
        </div>
      )}
      <small className="disclaimer">
        Estimativa parcial; não inclui deslocamento nem garante preço ou estoque
        atual.
      </small>
    </div>
  );
}
