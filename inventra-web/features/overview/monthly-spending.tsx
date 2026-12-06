import type { Month } from "../../lib/models";
import { currency, monthLabel } from "../../lib/format";
import Empty from "../../components/empty";

export default function MonthlySpending({
  months,
  onImport,
}: {
  months: Month[];
  onImport: () => void;
}) {
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Evolução mensal</h3>
          <p>Gasto e tributos aproximados, somando todos os mercados</p>
        </div>
      </div>
      {months.length ? (
        <div className="month-list">
          {months.map((month) => (
            <div className="month-row" key={month.month}>
              <div>
                <strong>{monthLabel(month.month)}</strong>
                <small>
                  {month.count} {month.count === 1 ? "nota" : "notas"} ·
                  tributos em {month.tax_count}/{month.count}
                </small>
              </div>
              <div className="month-values">
                <strong>{currency(month.spend)}</strong>
                <small>{currency(month.tax)} em tributos aprox.</small>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty
          title="Ainda não há compras"
          text="Adicione sua primeira nota para acompanhar seus gastos mês a mês."
          action={onImport}
        />
      )}
    </div>
  );
}
