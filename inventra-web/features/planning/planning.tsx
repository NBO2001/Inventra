import PlanResults from "./plan-results";
import Icon from "../../components/icon";
import { dateLabel } from "../../lib/format";
import Empty from "../../components/empty";
import type { useCatalog } from "../workspace/use-catalog";
import type { usePlanning } from "../workspace/use-planning";
type Props = {
  catalog: Pick<
    ReturnType<typeof useCatalog>,
    | "products"
    | "groupByCode"
    | "suggestions"
    | "changeGrouping"
    | "dismissSuggestion"
  >;
  availableStoreCount: number;
  planningState: ReturnType<typeof usePlanning>;
  busy: boolean;
  onImport: () => void;
};

export default function ShoppingPlan({
  catalog,
  availableStoreCount,
  planningState,
  busy,
  onImport,
}: Props) {
  const {
    products,
    groupByCode,
    suggestions,
    changeGrouping,
    dismissSuggestion,
  } = catalog;
  const {
    selectedProducts,
    setSelectedProducts,
    quantities,
    setQuantities,
    maxStores,
    setMaxStores,
    plan,
    setPlan,
    planAttempted,
    setPlanAttempted,
    planning,
    runPlan,
  } = planningState;
  return (
    <section>
      <div className="eyebrow">SUA PRÓXIMA IDA AO MERCADO</div>
      <h1 className="page-title">Monte a lista. Compare o caminho.</h1>
      <p className="lead">
        Escolha seus itens e quantos supermercados você aceita visitar. Os
        preços são observações de compras anteriores, sujeitos a mudança.
      </p>
      <label className="group-option">
        <input
          type="checkbox"
          checked={groupByCode}
          onChange={(e) => changeGrouping(e.target.checked)}
        />
        <span>Agrupar itens pelo código da nota</span>
      </label>
      <div className="suggestions">
        {suggestions.length > 0 && (
          <>
            <div className="eyebrow">PODE ESTAR ACABANDO</div>
            <div className="suggestion-list">
              {suggestions.map((item) => (
                <div className="suggestion" key={item.product_key}>
                  <div>
                    <strong>{item.name}</strong>
                    <small>
                      Última compra: {dateLabel(item.last_bought)} · intervalo
                      típico: {item.typical_days} dias
                    </small>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedProducts((current) =>
                        current.includes(item.product_key)
                          ? current
                          : [...current, item.product_key],
                      );
                      setPlan(null);
                    }}
                  >
                    Adicionar à lista
                  </button>
                  <button
                    className="dismiss"
                    onClick={() => dismissSuggestion(item.product_key)}
                  >
                    Dispensar
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="content-grid plan-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Itens da sua lista</h3>
              <p>Baseados nas suas notas importadas</p>
            </div>
            <span className="count-pill">
              {selectedProducts.length} selecionados
            </span>
          </div>
          {products.length ? (
            <div className="product-list">
              {products.map((product) => (
                <div className="product-line" key={product.product_key}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selectedProducts.includes(product.product_key)}
                      onChange={(e) => {
                        setSelectedProducts((current) =>
                          e.target.checked
                            ? [...current, product.product_key]
                            : current.filter(
                                (key) => key !== product.product_key,
                              ),
                        );
                        setPlan(null);
                        setPlanAttempted(false);
                      }}
                    />
                    <span>
                      <strong>{product.name}</strong>
                      <small>
                        Última compra: {dateLabel(product.last_seen)}
                      </small>
                    </span>
                  </label>
                  <input
                    className="qty"
                    aria-label={`Quantidade de ${product.name}`}
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={quantities[product.product_key] ?? product.quantity}
                    onChange={(e) =>
                      setQuantities((current) => ({
                        ...current,
                        [product.product_key]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="Sua lista está vazia"
              text="Importe uma nota para escolher itens da próxima compra."
              action={onImport}
            />
          )}
        </div>
        <div className="plan-side">
          <div className="panel">
            <h3>Quantos mercados?</h3>
            <p className="muted">
              O limite é seu. Usaremos menos se não houver economia estimada.
            </p>
            <div className="store-selector">
              {Array.from(
                { length: Math.max(1, Math.min(20, availableStoreCount)) },
                (_, index) => index + 1,
              ).map((n) => (
                <button
                  key={n}
                  className={maxStores === n ? "selected" : ""}
                  onClick={() => {
                    setMaxStores(n);
                    setPlan(null);
                    setPlanAttempted(false);
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <button
              className="button primary wide"
              disabled={busy || planning || selectedProducts.length === 0}
              onClick={runPlan}
            >
              {busy || planning ? "Comparando..." : "Comparar opções"}
              <Icon name="arrow" size={17} />
            </button>
          </div>
          {plan && <PlanResults plan={plan} />}
          {!plan && (
            <div className="tip">
              <Icon name="spark" />
              <p>
                {planAttempted
                  ? "Ainda não há preços compartilhados dos últimos 30 dias para esses itens. Experimente outra lista ou aguarde novas contribuições."
                  : "Compartilhar preços das notas ajuda a melhorar as comparações para todos."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
