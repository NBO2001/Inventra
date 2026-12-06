"use client";

import { useEffect, useRef, useState } from "react";
import type { Receipt } from "../../lib/models";
import { currency, dateLabel } from "../../lib/format";
import Icon from "../../components/icon";

export default function ReceiptList({
  receipts,
  onOpen,
  onDelete,
}: {
  receipts: Receipt[];
  onOpen: (id: number) => void;
  onDelete: (receipt: Receipt) => void;
}) {
  return (
    <div
      className="receipt-list"
      role="region"
      aria-label="Todas as notas importadas"
      tabIndex={0}
    >
      {receipts.map((receipt) => (
        <ReceiptRow
          key={receipt.id}
          receipt={receipt}
          onOpen={onOpen}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function ReceiptRow({
  receipt,
  onOpen,
  onDelete,
}: {
  receipt: Receipt;
  onOpen: (id: number) => void;
  onDelete: (receipt: Receipt) => void;
}) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const optionsRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLButtonElement>(null);
  const positionMenu = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMenuPosition({
      left: Math.max(8, Math.min(rect.right - 176, window.innerWidth - 184)),
      top:
        rect.bottom + 58 > window.innerHeight ? rect.top - 58 : rect.bottom + 4,
    });
  };
  useEffect(() => {
    if (!optionsOpen) return;
    itemRef.current?.focus({ preventScroll: true });
    const closeOutside = (event: PointerEvent) => {
      if (!optionsRef.current?.contains(event.target as Node))
        setOptionsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("scroll", positionMenu, true);
    window.addEventListener("resize", positionMenu);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("scroll", positionMenu, true);
      window.removeEventListener("resize", positionMenu);
    };
  }, [optionsOpen]);
  return (
    <div className="receipt-list-row">
      <button className="receipt-row" onClick={() => onOpen(receipt.id)}>
        <div className="receipt-icon">
          <Icon name="receipt" />
        </div>
        <div>
          <strong>{receipt.store}</strong>
          <small>
            {dateLabel(receipt.issued_at)} · Nota #{receipt.id} ·{" "}
            {receipt.item_count} itens
          </small>
        </div>
        <b>{currency(receipt.total)}</b>
      </button>
      <div
        className="receipt-options"
        ref={optionsRef}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setOptionsOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            setOptionsOpen(false);
            triggerRef.current?.focus();
          }
        }}
      >
        <button
          id={`receipt-options-${receipt.id}`}
          ref={triggerRef}
          className="receipt-more"
          aria-label={`Mais opções da nota #${receipt.id} de ${receipt.store}`}
          aria-expanded={optionsOpen}
          aria-controls={
            optionsOpen ? `receipt-actions-${receipt.id}` : undefined
          }
          onClick={() => {
            positionMenu();
            setOptionsOpen(!optionsOpen);
          }}
        >
          <Icon name="more" size={16} />
        </button>
        {optionsOpen && (
          <div
            className="receipt-actions"
            style={menuPosition}
            id={`receipt-actions-${receipt.id}`}
          >
            <button
              ref={itemRef}
              onClick={() => {
                setOptionsOpen(false);
                onDelete(receipt);
              }}
            >
              <Icon name="trash" size={15} />
              Excluir nota
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
