const { test } = require('node:test');
const assert = require('node:assert/strict');
const { inventraApi: api } = require('../.test-build/lib/api');
const { getPublicProducts, getPublicProduct } = require('../.test-build/lib/public-api');

test('a bodyless DELETE success does not try to parse JSON', async t => {
  const response = new Response(null, { status: 204 });
  const parse = t.mock.method(response, 'json');
  const fetch = t.mock.method(globalThis, 'fetch', async () => response);
  assert.equal(await api.deleteReceipt(42), undefined);
  assert.equal(parse.mock.callCount(), 0);
  const [url, init] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/receipts/42');
  assert.equal(init.method, 'DELETE');
  assert.equal(init.cache, 'no-store');
});

test('errors preserve the API message, provide the localized fallback, and reject transport/invalid JSON failures', async t => {
  const fetch = t.mock.method(globalThis, 'fetch');
  fetch.mock.mockImplementation(async () => Response.json({ error: 'Nota já removida.' }, { status: 404 }));
  await assert.rejects(api.receipt(42), { message: 'Nota já removida.' });
  fetch.mock.mockImplementation(async () => Response.json({}, { status: 500 }));
  await assert.rejects(api.saveSettings('never'), { message: 'Não foi possível concluir a operação.' });
  const offline = new TypeError('Network unavailable');
  fetch.mock.mockImplementation(async () => { throw offline; });
  await assert.rejects(api.dashboard(), error => error === offline);
  fetch.mock.mockImplementation(async () => new Response('<html>upstream failure</html>', { status: 502 }));
  await assert.rejects(api.dashboard(), SyntaxError);
});

test('price searches round-trip accents and reserved characters without injecting query parameters', async t => {
  const query = 'café & leite + 1/2?marca=ação#oferta%';
  const observations = [{ name: 'Café', unit_price: '12.50' }];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const parsed = new URL(url, 'http://inventra.test');
    assert.equal(parsed.pathname, '/api/prices');
    assert.deepEqual([...parsed.searchParams], [['q', query]]);
    assert.equal(parsed.hash, '');
    assert.equal(init.cache, 'no-store');
    return Response.json({ observations });
  });
  assert.deepEqual(await api.prices(query), { observations });
  // Empty searches must remain valid and preserve the response's empty array.
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url, 'http://inventra.test').searchParams.get('q'), '');
    return Response.json({ observations: [] });
  });
  assert.deepEqual(await api.prices(''), { observations: [] });
});

test('grouping and planning retain opaque product identities, decimal quantities and explicit privacy choices', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    return Response.json(url === "/api/plan" ? { plan: null } : { products: [], suggestions: [] });
  });
  for (const grouped of [true, false]) {
    await api.products(grouped);
    await api.replenishment(grouped);
  }
  assert.deepEqual(calls.map(({ url }) => new URL(url, 'http://inventra.test').searchParams.get('group_by_code')), ['1', '1', '0', '0']);
  const key = 'CODE:12 & "34" | KG';
  const request = { products: [key], quantities: { [key]: '0.125' }, max_stores: 3, group_by_code: false };
  const original = structuredClone(request);
  assert.deepEqual(await api.plan(request), { plan: null });
  await api.shareReceipt(42, false);
  await api.saveSettings('never');
  await api.dismissSuggestion(key, false);
  assert.deepEqual(calls.slice(4).map(({ init }) => JSON.parse(init.body)), [
    original, { shared: false }, { share_mode: 'never' }, { product_key: key, group_by_code: false },
  ]);
  for (const { init } of calls.slice(4)) {
    assert.equal(init.method, 'POST');
    assert.equal(new Headers(init.headers).get('Content-Type'), 'application/json');
  }
  assert.deepEqual(request, original);
});

test('receipt uploads preserve multipart data and let fetch generate the boundary', async t => {
  const source = new FormData();
  source.append('receipt_html', new Blob(['<html>synthetic receipt</html>'], { type: 'text/html' }), 'nota.html');
  source.append('access_key', '1'.repeat(44));
  source.append('share', 'no');
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init.method, 'POST');
    assert.equal(init.body, source);
    assert.equal(new Headers(init.headers).has('Content-Type'), false);
    const parsed = await new Request('http://inventra.test' + url, init).formData();
    assert.equal(parsed.get('share'), 'no');
    assert.equal(parsed.get('access_key'), '1'.repeat(44));
    assert.equal(await parsed.get('receipt_html').text(), '<html>synthetic receipt</html>');
    return Response.json(url.endsWith('/preview') ? { receipt: { items: [] } } : { id: 42 });
  });
  assert.deepEqual(await api.preview(source), { receipt: { items: [] } });
  assert.deepEqual(await api.importReceipt(source), { id: 42 });
});

test('QR failures retain diagnostics and non-JSON responses produce the local-API message', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'QR ilegível', reason: 'not_found', id: 'report-42' }, { status: 422 }));
  assert.deepEqual(await api.decodeQr(new FormData()), { ok: false, status: 422, result: { error: 'QR ilegível', reason: 'not_found', id: 'report-42' } });
  fetch.mock.mockImplementation(async () => new Response('offline', { status: 502 }));
  await assert.rejects(api.decodeQr(new FormData()), { message: 'Não foi possível acessar a API local. Verifique se ela está em execução.' });
});

test('public server reads encode searches and degrade safely on API/transport failures', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    const parsed = new URL(url);
    assert.equal(parsed.origin, 'http://127.0.0.1:5000');
    assert.deepEqual([...parsed.searchParams], [['q', 'café & leite']]);
    return Response.json({ products: [{ slug: 'cafe' }] });
  });
  assert.deepEqual(await getPublicProducts('café & leite'), [{ slug: 'cafe' }]);
  fetch.mock.mockImplementation(async () => Response.json({}, { status: 404 }));
  assert.equal(await getPublicProduct('missing'), null);
  assert.deepEqual(await getPublicProducts('missing'), []);
  fetch.mock.mockImplementation(async () => { throw new TypeError('offline'); });
  assert.equal(await getPublicProduct('missing'), null);
  assert.deepEqual(await getPublicProducts('missing'), []);
});
