"use client";

import { useRef, useState } from "react";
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

export function useReceipts({
  deletePending,
  refresh,
  refreshPrices,
  invalidatePlanning,
  resetPlanning,
  beforeOpen,
  onDeleted,
  setError,
  setNotice,
}: ReceiptOptions) {
  const [selectedReceipt, setSelectedReceipt] = useState<number | null>(null);
  const [receiptDetail, setReceiptDetail] = useState<ReceiptDetail | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<Receipt | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [sharing, setSharing] = useState(false);
  const [sharingError, setSharingError] = useState("");
  const [sharingNotice, setSharingNotice] = useState("");
  const sharingPending = useRef(false);
  const openReceipt = async (id: number) => {
    beforeOpen();
    setError("");
    setSharingError("");
    setSharingNotice("");
    try {
      const detail = await inventraApi.receipt(id);
      setReceiptDetail(detail);
      setSelectedReceipt(id);
      setDeleteError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const updateSharing = async (id: number, shared: boolean) => {
    if (sharingPending.current) return;
    sharingPending.current = true;
    setSharing(true);
    setSharingError("");
    setSharingNotice("");
    try {
      await inventraApi.shareReceipt(id, shared);
      await refresh();
      const detail = await inventraApi.receipt(id);
      // Refresh the open detail without capturing a new opener or reopening a
      // dialog the person closed while this request was in flight.
      setReceiptDetail((current) =>
        current?.receipt.id === id ? detail : current,
      );
      setSharingNotice(
        shared
          ? "Preços desta nota compartilhados."
          : "Preços desta nota removidos da página pública.",
      );
    } catch (e) {
      setSharingError(
        `Não foi possível atualizar os preços desta nota: ${(e as Error).message} Tente novamente.`,
      );
    } finally {
      sharingPending.current = false;
      setSharing(false);
    }
  };

  const deleteReceipt = async (receipt: Receipt) => {
    if (deletePending.current) return;
    deletePending.current = true;
    invalidatePlanning();
    setDeleting(true);
    setDeleteError("");
    try {
      await inventraApi.deleteReceipt(receipt.id);
      setSelectedReceipt(null);
      setReceiptDetail(null);
      setDeleteTarget(null);
      resetPlanning();
      setNotice("Nota excluída do seu histórico.");
      onDeleted();
      const results = await Promise.allSettled([refresh(), refreshPrices()]);
      if (results.some((result) => result.status === "rejected"))
        setError(
          "Nota excluída, mas não foi possível atualizar todos os dados. Recarregue a página.",
        );
    } catch (e) {
      setDeleteError(
        `Não foi possível excluir a nota: ${(e as Error).message} Tente novamente.`,
      );
    } finally {
      deletePending.current = false;
      setDeleting(false);
    }
  };

  return {
    selectedReceipt,
    setSelectedReceipt,
    receiptDetail,
    setReceiptDetail,
    deleteTarget,
    setDeleteTarget,
    deleting,
    deleteError,
    setDeleteError,
    sharing,
    sharingError,
    setSharingError,
    sharingNotice,
    setSharingNotice,
    openReceipt,
    updateSharing,
    deleteReceipt,
  };
}
