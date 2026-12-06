"use client";
import { useEffect, useRef } from "react";
import type { ReceiptDetail } from "../../lib/models";
import { currency, dateLabel } from "../../lib/format";

type Props = {
  detail: ReceiptDetail;
  onClose: () => void;
  onSharingChange: (id: number, shared: boolean) => void;
};

export default function ReceiptDetailsDialog({
  detail,
  onClose,
  onSharingChange,
}: Props) {
  const modalRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    modalRef.current?.querySelector<HTMLElement>(".close")?.focus();
  }, [detail.receipt.id]);
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const controls = Array.from(
      modalRef.current?.querySelectorAll<HTMLElement>(
        "button:not(:disabled), [href], input:not(:disabled)",
      ) ?? [],
    );
    if (!controls.length) {
      event.preventDefault();
      return;
    }
    const first = controls[0],
      last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        ref={modalRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-dialog-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <button
          className="close"
          aria-label="Fechar detalhes da nota"
          onClick={onClose}
        >
          ×
        </button>
        <div className="eyebrow">NOTA FISCAL</div>
        <h2 id="receipt-dialog-title">{detail.receipt.store}</h2>
        <p>
          {dateLabel(detail.receipt.issued_at)} · Nota #{detail.receipt.id} ·{" "}
          {detail.items.length} itens
        </p>
        <div className="modal-summary">
          <div>
            <span>VALOR PAGO</span>
            <strong>{currency(detail.receipt.total)}</strong>
          </div>
          <div>
            <span>TRIBUTOS APROX.</span>
            <strong>{currency(detail.receipt.approx_tax)}</strong>
          </div>
        </div>
        <div className="modal-items">
          {detail.items.map((item, i) => (
            <div key={i}>
              <span>
                {item.name}
                <small>
                  {item.quantity} {item.unit}
                </small>
              </span>
              <strong>{currency(item.amount)}</strong>
            </div>
          ))}
        </div>
        <div className="modal-sharing">
          <div>
            <strong>Preços públicos</strong>
            <small>
              {detail.receipt.shared
                ? "Compartilhados sem seus dados pessoais"
                : "Somente no seu histórico"}
            </small>
          </div>
          <button
            className="button secondary"
            onClick={() =>
              onSharingChange(detail.receipt.id, !detail.receipt.shared)
            }
          >
            {detail.receipt.shared
              ? "Retirar contribuição"
              : "Compartilhar preços"}
          </button>
        </div>
      </div>
    </div>
  );
}
