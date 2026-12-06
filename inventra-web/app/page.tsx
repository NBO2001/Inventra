"use client";

import { useRef, useState } from "react";
import { useCatalog } from "../features/workspace/use-catalog";
import { usePlanning } from "../features/workspace/use-planning";
import { usePrices } from "../features/workspace/use-prices";
import { useReceiptImport } from "../features/workspace/use-receipt-import";
import { useReceipts } from "../features/workspace/use-receipts";
import AppShell, { type Tab } from "../components/app-shell";
import Overview from "../features/overview/overview";
import ReceiptOverlays from "../features/receipts/receipt-overlays";
import { useReceiptFocus } from "../features/receipts/use-receipt-focus";
import ReceiptImport from "../features/receipt-import/receipt-import";
import ShoppingPlan from "../features/planning/planning";
import CommunityPrices from "../features/prices/prices";
import SharingSettings from "../features/settings/settings";

export default function Home() {
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const deletePending = useRef(false);
  const receiptFocus = useReceiptFocus();
  const catalog = useCatalog(setError, setNotice, () => planningState.reset());
  const planningState = usePlanning(
    catalog.groupByCode,
    deletePending,
    setError,
  );
  const prices = usePrices(tab === "prices", setError);
  const receipts = useReceipts({
    deletePending,
    refresh: catalog.refresh,
    refreshPrices: prices.refreshPrices,
    invalidatePlanning: planningState.invalidate,
    resetPlanning: planningState.reset,
    beforeOpen: receiptFocus.captureOpener,
    onDeleted: receiptFocus.focusMain,
    setError,
    setNotice,
  });
  const importer = useReceiptImport({
    share: catalog.share,
    refresh: catalog.refresh,
    openReceipt: receipts.openReceipt,
    onSaved: () => setTab("overview"),
    setError,
    setNotice,
  });
  const { dashboard, loading } = catalog;
  const { openReceipt } = receipts;

  return (
    <AppShell
      tab={tab}
      onNavigate={(next) => {
        setTab(next);
        setError("");
        setNotice("");
      }}
      mainRef={receiptFocus.mainRef}
      error={error}
      notice={notice}
      onClearError={() => setError("")}
      onClearNotice={() => setNotice("")}
      loading={loading}
      overlayOpen={Boolean(receipts.selectedReceipt || receipts.deleteTarget)}
    >
      {tab === "overview" && (
        <Overview
          dashboard={dashboard}
          onImport={() => setTab("import")}
          onOpenReceipt={openReceipt}
          onDeleteReceipt={(receipt) => {
            receipts.setDeleteError("");
            receipts.setDeleteTarget(receipt);
          }}
        />
      )}

      {tab === "import" && (
        <ReceiptImport
          importer={importer}
          share={catalog.share}
          setShare={catalog.setShare}
          clearError={() => setError("")}
        />
      )}

      {tab === "plan" && (
        <ShoppingPlan
          catalog={catalog}
          availableStoreCount={dashboard.available_store_count}
          planningState={planningState}
          busy={importer.busy}
          onImport={() => setTab("import")}
        />
      )}

      {tab === "prices" && (
        <CommunityPrices prices={prices} onImport={() => setTab("import")} />
      )}

      {tab === "settings" && (
        <SharingSettings
          shareMode={catalog.shareMode}
          savingSettings={catalog.savingSettings}
          saveSettings={catalog.saveSettings}
        />
      )}

      <ReceiptOverlays
        receipts={receipts}
        deletePending={deletePending}
        receiptFocus={receiptFocus}
      />
    </AppShell>
  );
}
