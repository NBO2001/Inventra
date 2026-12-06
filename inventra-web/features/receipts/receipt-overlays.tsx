"use client";

import { useEffect, type RefObject } from "react";
import type { useReceiptFocus } from "./use-receipt-focus";
import type { useReceipts } from "../workspace/use-receipts";
import ReceiptDetailsDialog from "./receipt-details-dialog";
import DeleteReceiptDialog from "./delete-receipt-dialog";

type Props = {
  receipts: ReturnType<typeof useReceipts>;
  deletePending: RefObject<boolean>;
  receiptFocus: ReturnType<typeof useReceiptFocus>;
};

/** Keep overlays mounted independently of the active workspace tab. */
export default function ReceiptOverlays({
  receipts,
  deletePending,
  receiptFocus,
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
    receiptFocus.restoreOptions(id);
  };
  const closeReceipt = () => {
    if (deletePending.current) return;
    receipts.setSelectedReceipt(null);
    receipts.setReceiptDetail(null);
    receiptFocus.restoreOpener();
  };

  // React runs passive unmount cleanups (including MUI's trap) before
  // passive effect setups. Restore only after neither overlay remains.
  useEffect(() => {
    if (!selectedReceipt && !deleteTarget) receiptFocus.restoreAfterClose();
  }, [selectedReceipt, deleteTarget, receiptFocus]);

  return (
    <>
      {selectedReceipt && receiptDetail && (
        <ReceiptDetailsDialog
          detail={receiptDetail}
          onClose={closeReceipt}
          onSharingChange={receipts.updateSharing}
          sharing={receipts.sharing}
          sharingError={receipts.sharingError}
          sharingNotice={receipts.sharingNotice}
          onClearSharingError={() => receipts.setSharingError("")}
          onClearSharingNotice={() => receipts.setSharingNotice("")}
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
