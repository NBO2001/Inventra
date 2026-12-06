// Run after npm run build and npx playwright install chromium.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require('playwright');
const path = require('node:path');

test('receipt deletion ignores every outcome of an older plan request', { timeout: 30000 }, async (t) => {
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3192'], {
    cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  server.stdout.on('data', chunk => { logs += chunk; });
  server.stderr.on('data', chunk => { logs += chunk; });
  const exited = once(server, 'exit');
  let browser;
  try {
    for (let attempt = 0; ; attempt++) {
      try { await fetch('http://127.0.0.1:3192'); break; }
      catch (error) {
        if (server.exitCode !== null || attempt >= 100) throw new Error(logs, { cause: error });
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
    browser = await chromium.launch();
    for (const outcome of ['estimate', 'empty', 'error', 'newer-request']) {
      await t.test(outcome, async () => {
        const page = await browser.newPage();
        const pendingPlans = [];
        const oldEstimate = { stores: { 'Deleted store': [] }, missing: [], total: '987.65', single_store_total: null, coverage: 1, count: 1 };
        const receipt = { id: 1, store: 'Mercado', issued_at: '2026-12-01', total: '20.00', approx_tax: '1.00', shared: 1, item_count: 1 };
        let deleted = false;
        await page.route('**/api/**', async route => {
          const endpoint = new URL(route.request().url()).pathname;
          if (endpoint === '/api/plan') {
            pendingPlans.push(route);
            return;
          }
          if (route.request().method() === 'DELETE') {
            deleted = true;
            return route.fulfill({ status: 204 });
          }
          const data = {
            '/api/dashboard': { receipts: deleted ? [] : [receipt], months: [], available_store_count: 1 },
            '/api/settings': { share_mode: 'ask' },
            // Another receipt still provides this product after deletion.
            '/api/products': { products: [{ product_key: 'CODE:123 | UN', name: 'Arroz', code: '123', unit: 'UN', quantity: '1', last_seen: '2026-12-01' }] },
            '/api/replenishment': { suggestions: [] },
            '/api/prices': { observations: [] },
          };
          return route.fulfill({ json: data[endpoint] });
        });
        const navigate = name => page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
        try {
          await page.goto('http://127.0.0.1:3192');
          await page.locator('#receipt-options-1').waitFor();
          // Register the request listener before clicking to avoid missing it.
          await navigate('Próxima compra');
          await page.getByRole('checkbox', { name: /Arroz/ }).check();
          const firstRequest = page.waitForRequest('**/api/plan');
          await page.getByRole('button', { name: 'Comparar opções' }).click();
          await firstRequest;
          await navigate('Visão geral');
          await page.locator('#receipt-options-1').click();
          await page.getByRole('menuitem', { name: 'Excluir nota', exact: true }).click();
          await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
          await page.getByRole('status').filter({ hasText: 'Nota excluída' }).waitFor();
          await navigate('Próxima compra');
          await page.getByText('0 selecionados').waitFor();
          if (outcome === 'newer-request') {
            await page.getByRole('checkbox', { name: /Arroz/ }).check();
            const secondRequest = page.waitForRequest('**/api/plan');
            await page.getByRole('button', { name: 'Comparar opções' }).click();
            await secondRequest;
          }
          const responseReceived = page.waitForResponse('**/api/plan');
          await pendingPlans[0].fulfill(outcome === 'error'
            ? { status: 500, json: { error: 'Stale plan failure' } }
            : { json: { plan: outcome === 'empty' ? null : oldEstimate } });
          await (await responseReceived).finished();
          // Let fetch continuation and React commit before checking unchanged state.
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          assert.equal(await page.locator('.result').count(), 0);
          assert.equal(await page.locator('.alert.error').count(), 0);
          assert.match(await page.locator('.tip').textContent(), /Compartilhar preços das notas ajuda/);
          if (outcome === 'newer-request') {
            assert(await page.getByRole('button', { name: 'Comparando...' }).isDisabled());
            await pendingPlans[1].fulfill({ json: { plan: { ...oldEstimate, stores: { 'Remaining store': [] }, total: '12.00' } } });
            await page.getByText('Remaining store', { exact: true }).waitFor();
            assert.equal(await page.getByText('Deleted store', { exact: true }).count(), 0);
            assert(await page.getByRole('button', { name: 'Comparar opções' }).isEnabled());
          } else {
            assert.equal(await page.getByText('0 selecionados').count(), 1);
          }
        } finally { await page.close(); }
      });
    }
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
    await exited;
  }
});
