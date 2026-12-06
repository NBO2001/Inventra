"use client";

import { useState } from "react";
import { inventraApi } from "../../lib/api";
import type { Receipt, ReceiptDetail } from "../../lib/models";

type ReceiptOptions = {
  deletePending: { current: boolean };
  refresh: () => Promise<void>;
  refreshPrices: () => Promise<void>;
  invalidatePlanning: () => void;
  resetPlanning: () => void;
  beforeOpen: () => void;
  onDeleted: () => void;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
};

export function useReceipts({ deletePending, refresh, refreshPrices, invalidatePlanning, resetPlanning, beforeOpen, onDeleted, setError, setNotice }: ReceiptOptions) {
  const [selectedReceipt, setSelectedReceipt] = useState<number | null>(null);
  const [receiptDetail, setReceiptDetail] = useState<ReceiptDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Receipt | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const openReceipt = async (id: number) => {
    beforeOpen();
    setError("");
    try {
      const detail = await inventraApi.receipt(id);
      setReceiptDetail(detail);
      setSelectedReceipt(id);
      setDeleteError("");
    } catch (e) { setError((e as Error).message); }
  };

  const updateSharing = async (id: number, shared: boolean) => {
    try {
      await inventraApi.shareReceipt(id, shared);
      await refresh(); await openReceipt(id);
      setNotice(shared ? "Preços desta nota compartilhados." : "Preços desta nota removidos da página pública.");
    } catch (e) { setError((e as Error).message); }
  };

  const deleteReceipt = async (receipt: Receipt) => {
    if (deletePending.current) return;
    deletePending.current = true;
    invalidatePlanning();
    setDeleting(true); setDeleteError("");
    try {
      await inventraApi.deleteReceipt(receipt.id);
      setSelectedReceipt(null);
      setReceiptDetail(null);
      setDeleteTarget(null);
      resetPlanning();
      setNotice("Nota excluída do seu histórico.");
      onDeleted();
      const results = await Promise.allSettled([refresh(), refreshPrices()]);
      if (results.some((result) => result.status === "rejected")) setError("Nota excluída, mas não foi possível atualizar todos os dados. Recarregue a página.");
    } catch (e) { setDeleteError(`Não foi possível excluir a nota: ${(e as Error).message} Tente novamente.`); }
    finally { deletePending.current = false; setDeleting(false); }
  };

  return { selectedReceipt, setSelectedReceipt, receiptDetail, setReceiptDetail, deleteTarget, setDeleteTarget, deleting, deleteError, setDeleteError, openReceipt, updateSharing, deleteReceipt };
}
