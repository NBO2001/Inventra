"use client";

import { useEffect, useRef } from "react";
import type { Receipt } from "../../lib/models";
import { dateLabel } from "../../lib/format";

export default function DeleteReceiptDialog({
  receipt,
  deleting,
  error,
  onCancel,
  onConfirm,
}: {
  receipt: Receipt;
  deleting: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      dialog.close();
    };
  }, [receipt.id]);
  useEffect(() => {
    if (deleting) dialogRef.current?.focus();
    else cancelRef.current?.focus();
  }, [deleting]);
  return (
    <dialog
      ref={dialogRef}
      className="delete-dialog"
      tabIndex={-1}
      aria-labelledby="delete-title"
      aria-describedby="delete-description"
      onCancel={(event) => {
        event.preventDefault();
        if (!deleting) onCancel();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const buttons = Array.from(
          dialogRef.current?.querySelectorAll<HTMLButtonElement>(
            "button:not(:disabled)",
          ) ?? [],
        );
        if (!buttons.length) {
          event.preventDefault();
          return;
        }
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
    >
      <div className="eyebrow">CONFIRMAR EXCLUSÃO</div>
      <h2 id="delete-title">Excluir nota de {receipt.store}?</h2>
      <p id="delete-description">
        {dateLabel(receipt.issued_at)} · Nota #{receipt.id}. A exclusão remove
        esta nota do seu histórico, sua contribuição para os gastos, seus itens
        e os preços compartilhados desta nota. Esta ação não pode ser desfeita.
      </p>
      {error && (
        <p className="delete-error" role="alert">
          {error}
        </p>
      )}
      <p role="status">{deleting ? "Excluindo nota..." : ""}</p>
      <div className="delete-actions">
        <button
          ref={cancelRef}
          className="button secondary"
          disabled={deleting}
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          className="button danger"
          disabled={deleting}
          aria-busy={deleting}
          onClick={onConfirm}
        >
          {deleting ? "Excluindo nota..." : "Confirmar exclusão"}
        </button>
      </div>
    </dialog>
  );
}
