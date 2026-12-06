"use client";

import { useRef, useState } from "react";
import { useCatalog } from "../features/workspace/use-catalog";
import { usePlanning } from "../features/workspace/use-planning";
import { usePrices } from "../features/workspace/use-prices";
import { useReceiptImport } from "../features/workspace/use-receipt-import";
import { useReceipts } from "../features/workspace/use-receipts";
import Icon from "../components/icon";
import Overview from "../features/overview/overview";
import ReceiptOverlays from "../features/receipts/receipt-overlays";
import { useReceiptFocus } from "../features/receipts/use-receipt-focus";
import ReceiptImport from "../features/receipt-import/receipt-import";
import ShoppingPlan from "../features/planning/planning";
import CommunityPrices from "../features/prices/prices";
import SharingSettings from "../features/settings/settings";

type Tab = "overview" | "import" | "plan" | "prices" | "settings";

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

  const nav: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Visão geral", icon: "grid" },
    { id: "import", label: "Adicionar nota", icon: "receipt" },
    { id: "plan", label: "Próxima compra", icon: "cart" },
    { id: "prices", label: "Preços da comunidade", icon: "tag" },
    { id: "settings", label: "Configurações", icon: "settings" },
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Icon name="cart" size={22} />
          </div>
          <div>
            <strong>Inventra</strong>
            <small>COMPRAS COM CONTEXTO</small>
          </div>
        </div>
        <div className="side-heading">SEU ESPAÇO</div>
        <nav aria-label="Navegação principal">
          {nav.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${tab === item.id ? "active" : ""}`}
              onClick={() => {
                setTab(item.id);
                setError("");
                setNotice("");
              }}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.id === "import" && <Icon name="plus" size={15} />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-badge">
            <Icon name="shield" size={18} />
            <div>
              <strong>Protótipo local</strong>
              <span>Suas notas ficam neste computador.</span>
            </div>
          </div>
          <div className="location">◉ &nbsp; Manaus, Amazonas</div>
        </div>
      </aside>

      <main className="main" ref={receiptFocus.mainRef} tabIndex={-1}>
        <div className="topbar">
          <div className="crumb">
            Inventra <span>/</span> {nav.find((item) => item.id === tab)?.label}
          </div>
          <div className="top-actions">
            <span className="today">
              {new Date().toLocaleDateString("pt-BR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
            <div className="avatar">IN</div>
          </div>
        </div>
        {error && (
          <div className="alert error" role="alert">
            {error}
            <button onClick={() => setError("")}>×</button>
          </div>
        )}
        {notice && (
          <div className="alert success" role="status">
            {notice}
            <button onClick={() => setNotice("")}>×</button>
          </div>
        )}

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
            saveSettings={catalog.saveSettings}
          />
        )}

        <ReceiptOverlays
          receipts={receipts}
          deletePending={deletePending}
          restoreOpener={receiptFocus.restoreOpener}
        />
        {loading && <div className="loading">Carregando suas compras...</div>}
      </main>
    </div>
  );
}
