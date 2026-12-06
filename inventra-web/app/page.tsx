"use client";

import { useRef, useState } from "react";
import { currency, dateLabel } from "../lib/format";
import { useCatalog } from "../features/workspace/use-catalog";
import { usePlanning } from "../features/workspace/use-planning";
import { usePrices } from "../features/workspace/use-prices";
import { useReceiptImport } from "../features/workspace/use-receipt-import";
import { useReceipts } from "../features/workspace/use-receipts";
import Icon from "../components/icon";
import Empty from "../components/empty";
import Overview from "../features/overview/overview";
import ReceiptOverlays from "../features/receipts/receipt-overlays";
import { useReceiptFocus } from "../features/receipts/use-receipt-focus";
import QrCameraCapture from "./components/qr-camera-capture";

type Tab = "overview" | "import" | "plan" | "prices" | "settings";

export default function Home() {
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const deletePending = useRef(false);
  const receiptFocus = useReceiptFocus();
  const catalog = useCatalog(setError, setNotice, () => planningState.reset());
  const planningState = usePlanning(catalog.groupByCode, deletePending, setError);
  const prices = usePrices(tab === "prices", setError);
  const receipts = useReceipts({
    deletePending, refresh: catalog.refresh, refreshPrices: prices.refreshPrices,
    invalidatePlanning: planningState.invalidate, resetPlanning: planningState.reset,
    beforeOpen: receiptFocus.captureOpener,
    onDeleted: receiptFocus.focusMain,
    setError, setNotice,
  });
  const importer = useReceiptImport({
    share: catalog.share, refresh: catalog.refresh, openReceipt: receipts.openReceipt,
    onSaved: () => setTab("overview"), setError, setNotice,
  });
  const { dashboard, shareMode, share, setShare, loading, products, groupByCode, suggestions, saveSettings, dismissSuggestion, changeGrouping } = catalog;
  const { selectedProducts, setSelectedProducts, quantities, setQuantities, maxStores, setMaxStores, plan, setPlan, planAttempted, setPlanAttempted, planning, runPlan } = planningState;
  const { priceQuery, setPriceQuery, observations } = prices;
  const { openReceipt } = receipts;
  const { file, setFile, qrUrl, setQrUrl, accessKey, setAccessKey, preview, setPreview, busy, previewImport, saveImport } = importer;

  const nav: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Visão geral", icon: "grid" },
    { id: "import", label: "Adicionar nota", icon: "receipt" },
    { id: "plan", label: "Próxima compra", icon: "cart" },
    { id: "prices", label: "Preços da comunidade", icon: "tag" },
    { id: "settings", label: "Configurações", icon: "settings" },
  ];

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Icon name="cart" size={22}/></div><div><strong>Inventra</strong><small>COMPRAS COM CONTEXTO</small></div></div>
      <div className="side-heading">SEU ESPAÇO</div>
      <nav aria-label="Navegação principal">{nav.map((item) => <button key={item.id} className={`nav-item ${tab === item.id ? "active" : ""}`} onClick={() => { setTab(item.id); setError(""); setNotice(""); }}><Icon name={item.icon}/><span>{item.label}</span>{item.id === "import" && <Icon name="plus" size={15}/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="local-badge"><Icon name="shield" size={18}/><div><strong>Protótipo local</strong><span>Suas notas ficam neste computador.</span></div></div><div className="location">◉ &nbsp; Manaus, Amazonas</div></div>
    </aside>

    <main className="main" ref={receiptFocus.mainRef} tabIndex={-1}>
      <div className="topbar"><div className="crumb">Inventra <span>/</span> {nav.find((item) => item.id === tab)?.label}</div><div className="top-actions"><span className="today">{new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}</span><div className="avatar">IN</div></div></div>
      {error && <div className="alert error" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}
      {notice && <div className="alert success" role="status">{notice}<button onClick={() => setNotice("")}>×</button></div>}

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

      {tab === "import" && <section className="narrow"><div className="eyebrow">PASSO 01 · IMPORTAR</div><h1 className="page-title">Uma nota, muito mais clareza.</h1><p className="lead">Use o link do QR code da NFC-e ou envie a página HTML salva do portal da SEFAZ-AM. Confira os dados antes de guardar.</p><div className="panel form-panel"><h3>De onde vem sua nota?</h3><QrCameraCapture onDecoded={(url) => { setQrUrl(url); setFile(null); setPreview(null); setError(""); }}/><div className="form-grid"><label>Link do QR code <span>cole a URL da SEFAZ-AM</span><input type="url" value={qrUrl} onChange={(e) => { setQrUrl(e.target.value); setPreview(null); }} placeholder="https://sistemas.sefaz.am.gov.br/nfceweb/..." /></label><div className="or">OU</div><label className="file-drop"><Icon name="receipt" size={28}/><strong>{file ? file.name : "Escolher página HTML"}</strong><span>Arquivo salvo do portal da SEFAZ-AM · até 1 MB</span><input type="file" accept=".html,.htm,text/html" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPreview(null); }}/></label></div><label className="key-label">Chave de acesso <span>opcional: confere se a nota é a correta</span><input value={accessKey} onChange={(e) => setAccessKey(e.target.value)} inputMode="numeric" maxLength={54} placeholder="44 dígitos"/></label><p className="help">A consulta pela chave no portal pode pedir CAPTCHA. Nesse caso, abra a nota na SEFAZ-AM, salve a página HTML e envie o arquivo acima.</p><button className="button primary" disabled={busy || (!file && !qrUrl.trim())} onClick={previewImport}>{busy ? "Lendo nota..." : "Conferir nota"}<Icon name="arrow" size={17}/></button></div>
        {preview && <div className="panel preview"><div className="panel-head"><div><div className="eyebrow">PASSO 02 · CONFERIR</div><h3>{preview.store}</h3><p>{dateLabel(preview.issued_at)} · {preview.items.length} itens</p></div><div className="big-number">{currency(preview.total)}</div></div><div className="preview-items">{preview.items.map((item, index) => <div className="preview-item" key={index}><span>{item.name}<small>{item.quantity} {item.unit} × {currency(item.unit_price)}</small></span><strong>{currency(item.amount)}</strong></div>)}</div><div className="preview-total"><span>Tributos aproximados informados na nota</span><strong>{currency(preview.approx_tax)}</strong></div><div className="sharing-choice"><div><strong>Contribuir com preços para Manaus?</strong><p>Somente item, preço, mercado e data aproximada. Seus dados pessoais e a nota completa não serão publicados.</p></div><label className="toggle"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)}/><span/></label></div><button className="button primary" disabled={busy} onClick={saveImport}>{busy ? "Salvando..." : "Salvar no meu histórico"}<Icon name="check" size={17}/></button></div>}
      </section>}

      {tab === "plan" && <section><div className="eyebrow">SUA PRÓXIMA IDA AO MERCADO</div><h1 className="page-title">Monte a lista. Compare o caminho.</h1><p className="lead">Escolha seus itens e quantos supermercados você aceita visitar. Os preços são observações de compras anteriores, sujeitos a mudança.</p><label className="group-option"><input type="checkbox" checked={groupByCode} onChange={(e) => changeGrouping(e.target.checked)}/><span>Agrupar itens pelo código da nota</span></label><div className="suggestions">{suggestions.length > 0 && <><div className="eyebrow">PODE ESTAR ACABANDO</div><div className="suggestion-list">{suggestions.map((item) => <div className="suggestion" key={item.product_key}><div><strong>{item.name}</strong><small>Última compra: {dateLabel(item.last_bought)} · intervalo típico: {item.typical_days} dias</small></div><button onClick={() => { setSelectedProducts((current) => current.includes(item.product_key) ? current : [...current, item.product_key]); setPlan(null); }}>Adicionar à lista</button><button className="dismiss" onClick={() => dismissSuggestion(item.product_key)}>Dispensar</button></div>)}</div></>}</div><div className="content-grid plan-grid"><div className="panel"><div className="panel-head"><div><h3>Itens da sua lista</h3><p>Baseados nas suas notas importadas</p></div><span className="count-pill">{selectedProducts.length} selecionados</span></div>{products.length ? <div className="product-list">{products.map((product) => <div className="product-line" key={product.product_key}><label><input type="checkbox" checked={selectedProducts.includes(product.product_key)} onChange={(e) => { setSelectedProducts((current) => e.target.checked ? [...current, product.product_key] : current.filter((key) => key !== product.product_key)); setPlan(null); setPlanAttempted(false); }}/><span><strong>{product.name}</strong><small>Última compra: {dateLabel(product.last_seen)}</small></span></label><input className="qty" aria-label={`Quantidade de ${product.name}`} type="number" min="0.001" step="0.001" value={quantities[product.product_key] ?? product.quantity} onChange={(e) => setQuantities((current) => ({ ...current, [product.product_key]: e.target.value }))}/></div>)}</div> : <Empty title="Sua lista está vazia" text="Importe uma nota para escolher itens da próxima compra." action={() => setTab("import")}/>}</div><div className="plan-side"><div className="panel"><h3>Quantos mercados?</h3><p className="muted">O limite é seu. Usaremos menos se não houver economia estimada.</p><div className="store-selector">{Array.from({ length: Math.max(1, Math.min(20, dashboard.available_store_count)) }, (_, index) => index + 1).map((n) => <button key={n} className={maxStores === n ? "selected" : ""} onClick={() => { setMaxStores(n); setPlan(null); setPlanAttempted(false); }}>{n}</button>)}</div><button className="button primary wide" disabled={busy || planning || selectedProducts.length === 0} onClick={runPlan}>{busy || planning ? "Comparando..." : "Comparar opções"}<Icon name="arrow" size={17}/></button></div>{plan && <div className="panel result"><div className="eyebrow">MELHOR ESTIMATIVA DISPONÍVEL</div><h3>{currency(plan.total)}</h3>{plan.single_store_total && Object.keys(plan.stores).length > 1 && <p>Um mercado: {currency(plan.single_store_total)} · economia estimada: {currency(Number(plan.single_store_total) - Number(plan.total))}</p>}<p>{plan.coverage}/{plan.count} itens com preço observado · {Object.keys(plan.stores).length} {Object.keys(plan.stores).length === 1 ? "mercado" : "mercados"}</p>{Object.entries(plan.stores).map(([store, items]) => <div className="store-result" key={store}><strong>{store}</strong>{items.map((item, i) => <div key={i}><span>{item.name} <small>· {dateLabel(item.observed_at)}</small></span><b>{currency(item.amount)}</b></div>)}</div>)}{plan.missing.length > 0 && <div className="missing"><strong>Sem preço comparável</strong><p>{plan.missing.join(", ")}</p></div>}<small className="disclaimer">Estimativa parcial; não inclui deslocamento nem garante preço ou estoque atual.</small></div>}{!plan && <div className="tip"><Icon name="spark"/><p>{planAttempted ? "Ainda não há preços compartilhados dos últimos 30 dias para esses itens. Experimente outra lista ou aguarde novas contribuições." : "Compartilhar preços das notas ajuda a melhorar as comparações para todos."}</p></div>}</div></div></section>}

      {tab === "prices" && <section><div className="eyebrow">PREÇOS OBSERVADOS EM MANAUS</div><h1 className="page-title">Compare com contexto.</h1><p className="lead">Preços compartilhados por pessoas que aceitaram contribuir. Sempre confira a data e o tamanho da embalagem.</p><div className="search-box"><Icon name="tag"/><input aria-label="Buscar produto" value={priceQuery} onChange={(e) => setPriceQuery(e.target.value)} placeholder="Busque um produto, marca ou embalagem"/></div><div className="panel"><div className="panel-head"><div><h3>Observações recentes</h3><p>{observations.length} registros encontrados</p></div></div>{observations.length ? <div className="price-table"><div className="table-head"><span>PRODUTO</span><span>SUPERMERCADO</span><span>OBSERVADO EM</span><span>PREÇO UNIT.</span></div>{observations.map((obs, i) => <div className="table-row" key={i}><strong>{obs.name}<small>{obs.unit}</small></strong><span>{obs.store}</span><span>{dateLabel(obs.issued_at)}</span><b>{currency(obs.unit_price)}</b></div>)}</div> : <Empty title="Ainda não há preços compartilhados" text="Ao importar uma nota, você pode contribuir com preços sem publicar seus dados pessoais." action={() => setTab("import")}/>}</div></section>}

      {tab === "settings" && <section className="narrow"><div className="eyebrow">SUAS PREFERÊNCIAS</div><h1 className="page-title">Você decide o que compartilha.</h1><p className="lead">Esta escolha vale somente para notas futuras. Você pode mudar a decisão em uma nota específica depois.</p><div className="panel settings-panel"><h3>Compartilhamento de preços</h3><p>Publicamos apenas produto, preço, supermercado e data aproximada. Nunca a nota completa ou os dados do consumidor.</p>{([ ["ask", "Perguntar em cada nota", "Escolha ao importar cada nova nota."], ["always", "Compartilhar notas futuras", "Ative expressamente e confira a escolha em cada importação."], ["never", "Não compartilhar notas futuras", "Mantenha seus preços somente no histórico privado."] ] as const).map(([mode, title, description]) => <button className={`setting-option ${shareMode === mode ? "selected" : ""}`} key={mode} onClick={() => saveSettings(mode)}><span className="radio"><i/></span><span><strong>{title}</strong><small>{description}</small></span></button>)}</div><div className="privacy-note"><Icon name="shield"/><p>Você pode retirar uma contribuição abrindo a nota no seu histórico. Páginas já armazenadas por buscadores podem demorar para desaparecer.</p></div></section>}

      <ReceiptOverlays
        receipts={receipts}
        deletePending={deletePending}
        restoreOpener={receiptFocus.restoreOpener}
      />
      {loading && <div className="loading">Carregando suas compras...</div>}
    </main>
  </div>;
}
