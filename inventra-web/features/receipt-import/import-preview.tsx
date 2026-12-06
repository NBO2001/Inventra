import Icon from "../../components/icon";
import { currency, dateLabel } from "../../lib/format";
import type { Preview } from "../../lib/models";
type Props = {
  preview: Preview;
  share: boolean;
  setShare: (shared: boolean) => void;
  busy: boolean;
  saveImport: () => Promise<void>;
};
export default function ImportPreview({
  preview,
  share,
  setShare,
  busy,
  saveImport,
}: Props) {
  return (
    <div className="panel preview">
      <div className="panel-head">
        <div>
          <div className="eyebrow">PASSO 02 · CONFERIR</div>
          <h3>{preview.store}</h3>
          <p>
            {dateLabel(preview.issued_at)} · {preview.items.length} itens
          </p>
        </div>
        <div className="big-number">{currency(preview.total)}</div>
      </div>
      <div className="preview-items">
        {preview.items.map((item, index) => (
          <div className="preview-item" key={index}>
            <span>
              {item.name}
              <small>
                {item.quantity} {item.unit} × {currency(item.unit_price)}
              </small>
            </span>
            <strong>{currency(item.amount)}</strong>
          </div>
        ))}
      </div>
      <div className="preview-total">
        <span>Tributos aproximados informados na nota</span>
        <strong>{currency(preview.approx_tax)}</strong>
      </div>
      <div className="sharing-choice">
        <div>
          <strong>Contribuir com preços para Manaus?</strong>
          <p>
            Somente item, preço, mercado e data aproximada. Seus dados pessoais
            e a nota completa não serão publicados.
          </p>
        </div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={share}
            onChange={(e) => setShare(e.target.checked)}
          />
          <span />
        </label>
      </div>
      <button className="button primary" disabled={busy} onClick={saveImport}>
        {busy ? "Salvando..." : "Salvar no meu histórico"}
        <Icon name="check" size={17} />
      </button>
    </div>
  );
}
