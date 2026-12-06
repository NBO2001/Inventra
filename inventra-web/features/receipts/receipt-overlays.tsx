"use client";

import type { RefObject } from "react";
import type { useReceipts } from "../workspace/use-receipts";
import ReceiptDetailsDialog from "./receipt-details-dialog";
import DeleteReceiptDialog from "./delete-receipt-dialog";

type Props = {
  receipts: ReturnType<typeof useReceipts>;
  deletePending: RefObject<boolean>;
  restoreOpener: () => void;
};

/** Keep overlays mounted independently of the active workspace tab. */
export default function ReceiptOverlays({
  receipts,
  deletePending,
  restoreOpener,
}: Props) {
  const {
    selectedReceipt,
    receiptDetail,
    deleteTarget,
    deleting,
    deleteError,
  } = receipts;
  const cancelDelete = () => {
    if (deletePending.current) return;
    const id = deleteTarget?.id;
    receipts.setDeleteTarget(null);
    receipts.setDeleteError("");
    requestAnimationFrame(() =>
      document.getElementById(`receipt-options-${id}`)?.focus(),
    );
  };
  const closeReceipt = () => {
    if (deletePending.current) return;
    receipts.setSelectedReceipt(null);
    receipts.setReceiptDetail(null);
    restoreOpener();
  };

  return (
    <>
      {selectedReceipt && receiptDetail && (
        <ReceiptDetailsDialog
          detail={receiptDetail}
          onClose={closeReceipt}
          onSharingChange={receipts.updateSharing}
        />
      )}
      {deleteTarget && (
        <DeleteReceiptDialog
          receipt={deleteTarget}
          deleting={deleting}
          error={deleteError}
          onCancel={cancelDelete}
          onConfirm={() => receipts.deleteReceipt(deleteTarget)}
        />
      )}
    </>
  );
}
