import { currency } from "../../lib/format";
import type { Dashboard } from "../../lib/models";
import Icon from "../../components/icon";

export default function SummaryCards({ dashboard }: { dashboard: Dashboard }) {
  const totalSpend = dashboard.months.reduce(
    (sum, month) => sum + Number(month.spend),
    0,
  );
  const totalTax = dashboard.months.reduce(
    (sum, month) => sum + Number(month.tax),
    0,
  );
  return (
    <div className="stat-grid">
      <div className="stat-card">
        <div className="stat-icon mint">
          <Icon name="cart" />
        </div>
        <span>Gasto registrado</span>
        <strong>{currency(totalSpend)}</strong>
        <small>
          {dashboard.receipts.length}{" "}
          {dashboard.receipts.length === 1
            ? "nota importada"
            : "notas importadas"}
        </small>
      </div>
      <div className="stat-card">
        <div className="stat-icon sand">
          <Icon name="receipt" />
        </div>
        <span>Tributos aproximados</span>
        <strong>{currency(totalTax)}</strong>
        <small>Soma dos valores informados nas notas</small>
      </div>
      <div className="stat-card">
        <div className="stat-icon lavender">
          <Icon name="tag" />
        </div>
        <span>Mercados visitados</span>
        <strong>{new Set(dashboard.receipts.map((r) => r.store)).size}</strong>
        <small>Em todo o seu histórico</small>
      </div>
    </div>
  );
}
