const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { act, useRef, useState } = React;
const { inventraApi: api } = require('../.test-build/lib/api');
const { usePlanning } = require('../.test-build/features/workspace/use-planning');
const { useReceipts } = require('../.test-build/features/workspace/use-receipts');
const { useCatalog } = require('../.test-build/features/workspace/use-catalog');
const { useReceiptImport } = require('../.test-build/features/workspace/use-receipt-import');
const { usePrices } = require('../.test-build/features/workspace/use-prices');
let window, createRoot;

before(async () => {
  const { Window } = await import('happy-dom');
  window = new Window();
  // Keep Node's fetch/Response/FormData: no network or browser emulation is needed.
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  ({ createRoot } = require('react-dom/client'));
});
after(async () => { await window.happyDOM.close(); });

async function mountHook(t, render) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  let current;
  function Harness() { current = render(); return null; }
  await act(async () => root.render(React.createElement(Harness)));
  t.after(async () => { await act(async () => root.unmount()); container.remove(); });
  return { get current() { return current; } };
}
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const receipt = { id: 42, store: 'Mercado teste', issued_at: '2026-12-01', total: '20', approx_tax: '1', shared: 1, item_count: 1 };
const estimate = { stores: { Mercado: [] }, missing: [], total: '20', single_store_total: null, coverage: 1, count: 1 };

async function receiptWorkspace(t, overrides = {}) {
  const callbacks = {
    refresh: t.mock.fn(async () => {}), refreshPrices: t.mock.fn(async () => {}),
    beforeOpen: t.mock.fn(), onDeleted: t.mock.fn(), ...overrides,
  };
  const hook = await mountHook(t, () => {
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const guard = useRef(false);
    const planning = usePlanning(true, guard, setError);
    const receipts = useReceipts({
      ...callbacks, deletePending: guard, invalidatePlanning: planning.invalidate,
      resetPlanning: planning.reset, setError, setNotice,
    });
    return { planning, receipts, error, notice, guard };
  });
  return { hook, callbacks };
}

async function seedReceipt(hook) {
  await act(async () => {
    hook.current.planning.setSelectedProducts(['CODE:123 | UN']);
    hook.current.planning.setQuantities({ 'CODE:123 | UN': '2' });
    hook.current.planning.setPlan(estimate);
    hook.current.planning.setPlanAttempted(true);
    hook.current.receipts.setSelectedReceipt(42);
    hook.current.receipts.setReceiptDetail({ receipt, items: [] });
    hook.current.receipts.setDeleteTarget(receipt);
  });
}

test('failed deletion preserves recoverable state; retry clears it even when a derived refresh fails', async t => {
  const deletion = deferred();
  const stalePlan = deferred();
  const deleteApi = t.mock.method(api, 'deleteReceipt', () => deletion.promise);
  const planApi = t.mock.method(api, 'plan', () => stalePlan.promise);
  const { hook, callbacks } = await receiptWorkspace(t, { refresh: t.mock.fn(async () => { throw new Error('catalog offline'); }) });
  await seedReceipt(hook);
  let oldPlan, pendingDelete;
  await act(() => { oldPlan = hook.current.planning.runPlan(); });
  await act(() => { pendingDelete = hook.current.receipts.deleteReceipt(receipt); });
  assert.equal(hook.current.receipts.deleting, true);
  assert.equal(hook.current.planning.planning, false);
  assert.equal(hook.current.guard.current, true);
  await act(async () => {
    await hook.current.receipts.deleteReceipt(receipt);
    await hook.current.planning.runPlan();
  });
  assert.equal(deleteApi.mock.callCount(), 1);
  assert.equal(planApi.mock.callCount(), 1);
  await act(async () => { deletion.reject(new Error('permission denied')); await pendingDelete; });
  assert.equal(hook.current.receipts.deleting, false);
  assert.equal(hook.current.guard.current, false);
  assert.match(hook.current.receipts.deleteError, /permission denied.*Tente novamente/);
  assert.equal(hook.current.receipts.deleteTarget.id, 42);
  assert.equal(hook.current.receipts.receiptDetail.receipt.id, 42);
  assert.equal(hook.current.receipts.selectedReceipt, 42);
  assert.deepEqual(hook.current.planning.selectedProducts, ['CODE:123 | UN']);
  assert.deepEqual(hook.current.planning.quantities, { 'CODE:123 | UN': '2' });
  assert.deepEqual(hook.current.planning.plan, estimate);
  assert.equal(hook.current.planning.planAttempted, true);
  assert.equal(callbacks.refresh.mock.callCount(), 0);
  assert.equal(callbacks.onDeleted.mock.callCount(), 0);
  // Invalidation happens before DELETE, even when deletion ultimately fails.
  await act(async () => { stalePlan.reject(new Error('old comparison error')); await oldPlan; });
  assert.equal(hook.current.error, '');
  deleteApi.mock.mockImplementation(async () => {});
  await act(async () => { await hook.current.receipts.deleteReceipt(receipt); });
  assert.equal(hook.current.receipts.deleteError, '');
  assert.equal(hook.current.receipts.deleteTarget, null);
  assert.equal(hook.current.receipts.receiptDetail, null);
  assert.equal(hook.current.receipts.selectedReceipt, null);
  assert.deepEqual(hook.current.planning.selectedProducts, []);
  assert.deepEqual(hook.current.planning.quantities, {});
  assert.equal(hook.current.planning.plan, null);
  assert.equal(hook.current.planning.planAttempted, false);
  assert.equal(hook.current.receipts.deleting, false);
  assert.equal(hook.current.guard.current, false);
  assert.match(hook.current.notice, /Nota excluída/);
  assert.match(hook.current.error, /Nota excluída, mas não foi possível atualizar/);
  assert.equal(callbacks.refreshPrices.mock.callCount(), 1);
  assert.equal(callbacks.onDeleted.mock.callCount(), 1);
});

for (const outcome of ['estimate', 'empty', 'error']) {
  test(`an old ${outcome} response from before deletion cannot overwrite a newer comparison`, async t => {
    const old = deferred(), latest = deferred();
    let requests = 0;
    t.mock.method(api, 'plan', () => ++requests === 1 ? old.promise : latest.promise);
    t.mock.method(api, 'deleteReceipt', async () => {});
    const { hook } = await receiptWorkspace(t);
    await seedReceipt(hook);
    let oldRequest, latestRequest;
    await act(() => { oldRequest = hook.current.planning.runPlan(); });
    await act(async () => { await hook.current.receipts.deleteReceipt(receipt); });
    await act(async () => { hook.current.planning.setSelectedProducts(['remaining-product']); });
    await act(() => { latestRequest = hook.current.planning.runPlan(); });
    await act(async () => {
      if (outcome === 'error') old.reject(new Error('stale failure'));
      else old.resolve({ plan: outcome === 'empty' ? null : estimate });
      await oldRequest;
    });
    assert.equal(hook.current.planning.plan, null);
    assert.equal(hook.current.planning.planAttempted, false);
    assert.equal(hook.current.planning.planning, true);
    assert.equal(hook.current.error, '');
    const newer = { ...estimate, total: '9.50' };
    await act(async () => { latest.resolve({ plan: newer }); await latestRequest; });
    assert.deepEqual(hook.current.planning.plan, newer);
    assert.equal(hook.current.planning.planAttempted, true);
    assert.equal(hook.current.planning.planning, false);
  });
}

test('current plan errors allow retry and an empty result is a completed comparison', async t => {
  const planApi = t.mock.method(api, 'plan', async () => { throw new Error('comparison offline'); });
  const hook = await mountHook(t, () => {
    const [error, setError] = useState('');
    return { planning: usePlanning(false, useRef(false), setError), error };
  });
  await act(async () => { hook.current.planning.setSelectedProducts(['rice']); });
  await act(async () => { await hook.current.planning.runPlan(); });
  assert.equal(hook.current.error, 'comparison offline');
  assert.equal(hook.current.planning.planning, false);
  assert.equal(hook.current.planning.planAttempted, false);
  planApi.mock.mockImplementation(async () => ({ plan: null }));
  await act(async () => { await hook.current.planning.runPlan(); });
  assert.equal(hook.current.error, '');
  assert.equal(hook.current.planning.plan, null);
  assert.equal(hook.current.planning.planAttempted, true);
});

test('grouping failure preserves the old catalog and selection; successful retry commits both reads together', async t => {
  const grouped = [{ product_key: 'CODE:123 | UN', name: 'Arroz' }];
  const suggestions = [{ product_key: 'CODE:123 | UN', name: 'Arroz' }];
  t.mock.method(api, 'dashboard', async () => ({ receipts: [receipt], months: [], available_store_count: 1 }));
  t.mock.method(api, 'settings', async () => ({ share_mode: 'never' }));
  const products = t.mock.method(api, 'products', async () => ({ products: grouped }));
  const refill = t.mock.method(api, 'replenishment', async () => ({ suggestions }));
  const hook = await mountHook(t, () => {
    const [error, setError] = useState('');
    const [selected, setSelected] = useState(['CODE:123 | UN']);
    return { catalog: useCatalog(setError, () => {}, () => setSelected([])), error, selected };
  });
  assert.equal(hook.current.catalog.loading, false);
  assert.equal(hook.current.catalog.share, false);
  const pending = deferred();
  products.mock.mockImplementation(async () => ({ products: [{ product_key: 'raw-123' }] }));
  refill.mock.mockImplementation(() => pending.promise);
  let grouping;
  await act(() => { grouping = hook.current.catalog.changeGrouping(false); });
  assert.deepEqual(hook.current.catalog.products, grouped);
  assert.equal(hook.current.catalog.groupByCode, true);
  await act(async () => { pending.reject(new Error('replenishment offline')); await grouping; });
  assert.equal(hook.current.error, 'replenishment offline');
  assert.deepEqual(hook.current.catalog.products, grouped);
  assert.deepEqual(hook.current.catalog.suggestions, suggestions);
  assert.deepEqual(hook.current.selected, ['CODE:123 | UN']);
  refill.mock.mockImplementation(async () => ({ suggestions: [] }));
  await act(async () => { await hook.current.catalog.changeGrouping(false); });
  assert.equal(hook.current.error, '');
  assert.equal(hook.current.catalog.groupByCode, false);
  assert.deepEqual(hook.current.catalog.products, [{ product_key: 'raw-123' }]);
  assert.deepEqual(hook.current.catalog.suggestions, []);
  assert.deepEqual(hook.current.selected, []);
});

test('failed sharing preference writes keep the existing privacy choice; success updates only future imports', async t => {
  t.mock.method(api, 'dashboard', async () => ({ receipts: [receipt], months: [], available_store_count: 1 }));
  t.mock.method(api, 'settings', async () => ({ share_mode: 'never' }));
  t.mock.method(api, 'products', async () => ({ products: [] }));
  t.mock.method(api, 'replenishment', async () => ({ suggestions: [] }));
  const save = t.mock.method(api, 'saveSettings', async () => { throw new Error('write failed'); });
  const hook = await mountHook(t, () => {
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    return { catalog: useCatalog(setError, setNotice, () => {}), error, notice };
  });
  await act(async () => { await hook.current.catalog.saveSettings('always'); });
  assert.equal(hook.current.error, 'write failed');
  assert.equal(hook.current.catalog.savingSettings, false);
  assert.equal(hook.current.catalog.shareMode, 'never');
  assert.equal(hook.current.catalog.share, false);
  assert.equal(hook.current.notice, '');
  let completeSave;
  save.mock.mockImplementation(() => new Promise(resolve => { completeSave = resolve; }));
  let pending;
  await act(async () => { pending = hook.current.catalog.saveSettings('always'); });
  assert.equal(hook.current.catalog.savingSettings, true);
  assert.equal(hook.current.catalog.shareMode, 'never');
  assert.equal(hook.current.error, '');
  await act(async () => { await hook.current.catalog.saveSettings('never'); });
  assert.equal(save.mock.callCount(), 2, 'pending writes cannot overlap');
  await act(async () => { completeSave(); await pending; });
  assert.equal(hook.current.catalog.savingSettings, false);
  assert.equal(hook.current.catalog.shareMode, 'always');
  assert.equal(hook.current.catalog.share, true);
  assert.equal(hook.current.catalog.dashboard.receipts[0].shared, 1);
  assert.match(hook.current.notice, /próximas notas/);
});

test('failed import retains the preview/source for retry; success waits for refresh before navigation and detail opening', async t => {
  const preview = { store: receipt.store, items: [], total: '20' };
  t.mock.method(api, 'preview', async () => ({ receipt: preview }));
  const save = t.mock.method(api, 'importReceipt', async form => {
    assert.equal(form.get('share'), 'no');
    assert.equal(form.get('qr_url'), 'https://sistemas.sefaz.am.gov.br/nfceweb/teste');
    assert.equal(form.get('access_key'), '1'.repeat(44));
    throw new Error('save offline');
  });
  const refreshed = deferred();
  const order = [];
  const hook = await mountHook(t, () => {
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    return { importer: useReceiptImport({
      share: false, setError, setNotice,
      refresh: () => refreshed.promise,
      onSaved: () => order.push('overview'),
      openReceipt: async id => order.push(id),
    }), error, notice };
  });
  await act(async () => {
    hook.current.importer.setQrUrl('  https://sistemas.sefaz.am.gov.br/nfceweb/teste  ');
    hook.current.importer.setAccessKey('  ' + '1'.repeat(44) + '  ');
  });
  await act(async () => { await hook.current.importer.previewImport(); });
  await act(async () => { await hook.current.importer.saveImport(); });
  assert.equal(hook.current.error, 'save offline');
  assert.deepEqual(hook.current.importer.preview, preview);
  assert.match(hook.current.importer.qrUrl, /teste/);
  assert.equal(hook.current.importer.busy, false);
  assert.deepEqual(order, []);
  save.mock.mockImplementation(async () => ({ id: 42 }));
  let saving;
  await act(() => { saving = hook.current.importer.saveImport(); });
  assert.equal(hook.current.importer.busy, true);
  assert.deepEqual(hook.current.importer.preview, preview);
  assert.deepEqual(order, []);
  await act(async () => { refreshed.resolve(); await saving; });
  assert.equal(hook.current.importer.busy, false);
  assert.equal(hook.current.importer.preview, null);
  assert.equal(hook.current.importer.qrUrl, '');
  assert.equal(hook.current.importer.accessKey, '');
  assert.equal(hook.current.error, '');
  assert.match(hook.current.notice, /Nota adicionada/);
  assert.deepEqual(order, ['overview', 42]);
});

test('initial refresh failure exposes an error and ends loading without publishing partial catalog data', async t => {
  t.mock.method(api, 'dashboard', async () => ({ receipts: [receipt], months: [], available_store_count: 1 }));
  t.mock.method(api, 'settings', async () => ({ share_mode: 'always' }));
  t.mock.method(api, 'products', async () => { throw new Error('catalog offline'); });
  t.mock.method(api, 'replenishment', async () => ({ suggestions: [] }));
  const hook = await mountHook(t, () => {
    const [error, setError] = useState('');
    return { catalog: useCatalog(setError, () => {}, () => {}), error };
  });
  assert.equal(hook.current.catalog.loading, false);
  assert.equal(hook.current.error, 'catalog offline');
  assert.deepEqual(hook.current.catalog.dashboard.receipts, []);
  assert.equal(hook.current.catalog.shareMode, 'ask');
  assert.equal(hook.current.catalog.share, false);
});

test('private prices load on activation, retain observations on failure, and refresh explicitly after leaving the screen', async t => {
  const observed = [{ name: 'Café', store: 'Mercado teste', unit_price: '12.50' }];
  const prices = t.mock.method(api, 'prices', async () => ({ observations: observed }));
  const hook = await mountHook(t, () => {
    const [active, setActive] = useState(false);
    const [error, setError] = useState('');
    return { prices: usePrices(active, setError), setActive, error };
  });
  await act(async () => { hook.current.prices.setPriceQuery('café & leite'); });
  assert.equal(prices.mock.callCount(), 0);
  await act(async () => { hook.current.setActive(true); });
  assert.equal(prices.mock.calls[0].arguments[0], 'café & leite');
  assert.deepEqual(hook.current.prices.observations, observed);
  prices.mock.mockImplementation(async () => { throw new Error('price search offline'); });
  await act(async () => { hook.current.prices.setPriceQuery('arroz'); });
  assert.equal(hook.current.error, 'price search offline');
  assert.deepEqual(hook.current.prices.observations, observed);
  await act(async () => { hook.current.setActive(false); });
  prices.mock.mockImplementation(async () => ({ observations: [] }));
  await act(async () => { await hook.current.prices.refreshPrices(); });
  assert.deepEqual(hook.current.prices.observations, []);
});

test('receipt sharing keeps feedback local, retains the opener, and supports failure/retry', async t => {
  const failure = deferred();
  const sharingApi = t.mock.method(api, 'shareReceipt', () => failure.promise);
  const read = t.mock.method(api, 'receipt', async () => ({ receipt, items: [] }));
  const { hook, callbacks } = await receiptWorkspace(t);
  await act(async () => { await hook.current.receipts.openReceipt(42); });
  let pending;
  await act(() => { pending = hook.current.receipts.updateSharing(42, false); });
  assert.equal(hook.current.receipts.sharing, true);
  await act(async () => { await hook.current.receipts.updateSharing(42, false); });
  assert.equal(sharingApi.mock.callCount(), 1);
  await act(async () => { failure.reject(new Error('withdrawal offline')); await pending; });
  assert.match(hook.current.receipts.sharingError, /withdrawal offline.*Tente novamente/);
  assert.equal(hook.current.receipts.sharing, false);
  assert.equal(hook.current.receipts.receiptDetail.receipt.shared, 1);
  assert.equal(hook.current.error, '');
  assert.equal(hook.current.notice, '');
  sharingApi.mock.mockImplementation(async () => {});
  read.mock.mockImplementation(async () => ({ receipt: { ...receipt, shared: 0 }, items: [] }));
  await act(async () => { await hook.current.receipts.updateSharing(42, false); });
  assert.equal(hook.current.receipts.receiptDetail.receipt.shared, 0);
  assert.equal(hook.current.receipts.sharingError, '');
  assert.match(hook.current.receipts.sharingNotice, /removidos da página pública/);
  assert.equal(callbacks.beforeOpen.mock.callCount(), 1);
  assert.equal(hook.current.notice, '');
});

test('a sharing response does not reopen details closed while the mutation was pending', async t => {
  const pending = deferred();
  t.mock.method(api, 'shareReceipt', () => pending.promise);
  t.mock.method(api, 'receipt', async () => ({ receipt, items: [] }));
  const { hook } = await receiptWorkspace(t);
  await act(async () => { await hook.current.receipts.openReceipt(42); });
  let request;
  await act(() => { request = hook.current.receipts.updateSharing(42, false); });
  await act(async () => {
    hook.current.receipts.setSelectedReceipt(null);
    hook.current.receipts.setReceiptDetail(null);
  });
  await act(async () => { pending.resolve(); await request; });
  assert.equal(hook.current.receipts.selectedReceipt, null);
  assert.equal(hook.current.receipts.receiptDetail, null);
});

for (const outcome of ['success', 'failure']) {
  test(`a delayed sharing ${outcome} for A cannot change B's detail, feedback or pending request`, async t => {
    const first = deferred(), second = deferred();
    const otherReceipt = { ...receipt, id: 43, store: 'Mercado B' };
    let otherShared = 1;
    t.mock.method(api, 'shareReceipt', id => id === 42 ? first.promise : second.promise);
    t.mock.method(api, 'receipt', async id => ({
      receipt: id === 42 ? receipt : { ...otherReceipt, shared: otherShared }, items: [],
    }));
    const { hook } = await receiptWorkspace(t);
    await act(async () => { await hook.current.receipts.openReceipt(42); });
    let firstRequest, secondRequest;
    await act(() => { firstRequest = hook.current.receipts.updateSharing(42, false); });
    await act(async () => {
      hook.current.receipts.setSelectedReceipt(null);
      hook.current.receipts.setReceiptDetail(null);
    });
    await act(async () => { await hook.current.receipts.openReceipt(43); });
    assert.equal(hook.current.receipts.sharing, false);
    assert.equal(hook.current.receipts.sharingError, '');
    assert.equal(hook.current.receipts.sharingNotice, '');
    await act(() => { secondRequest = hook.current.receipts.updateSharing(43, false); });
    assert.equal(hook.current.receipts.sharing, true);
    await act(async () => {
      if (outcome === 'success') first.resolve();
      else first.reject(new Error('A withdrawal failed'));
      await firstRequest;
    });
    assert.equal(hook.current.receipts.selectedReceipt, 43);
    assert.equal(hook.current.receipts.receiptDetail.receipt.id, 43);
    assert.equal(hook.current.receipts.receiptDetail.receipt.shared, 1);
    assert.equal(hook.current.receipts.sharingError, '');
    assert.equal(hook.current.receipts.sharingNotice, '');
    assert.equal(hook.current.receipts.sharing, true);
    await act(async () => { otherShared = 0; second.resolve(); await secondRequest; });
    assert.equal(hook.current.receipts.sharing, false);
    assert.equal(hook.current.receipts.receiptDetail.receipt.shared, 0);
    assert.match(hook.current.receipts.sharingNotice, /removidos da página pública/);
    assert.equal(hook.current.error, '');
  });
}
