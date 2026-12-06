// Run after npm run build and npx playwright install chromium.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require('playwright');
const path = require('node:path');

test('receipt components retain long-list access, focus, cancellation and progress', { timeout: 60000 }, async t => {
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3194'], {
    cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '', browser;
  server.stdout.on('data', chunk => { logs += chunk; });
  server.stderr.on('data', chunk => { logs += chunk; });
  const exited = once(server, 'exit');
  try {
    for (let attempt = 0; ; attempt++) {
      try { await fetch('http://127.0.0.1:3194'); break; }
      catch (error) {
        if (server.exitCode !== null || attempt >= 100) throw new Error(logs, { cause: error });
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
    browser = await chromium.launch();
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 320, height: 640 }]) {
      await t.test(`${viewport.width}px`, async () => {
        const page = await browser.newPage({ viewport, hasTouch: viewport.width < 760 });
        page.setDefaultTimeout(10000);
        let rows = Array.from({ length: 18 }, (_, i) => ({
          id: 18 - i, store: `Mercado ${18 - i}`, issued_at: '2026-12-01', total: '20', approx_tax: '1', shared: 1, item_count: 1,
        }));
        let pendingDelete, deleteAttempts = 0, sharingAttempts = 0;
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/api/**', async route => {
          const endpoint = new URL(route.request().url()).pathname;
          if (endpoint === '/api/receipts/1/sharing') {
            if (++sharingAttempts === 1) return route.fulfill({ status: 500, json: { error: 'Falha simulada ao retirar a contribuição. Verifique a conexão com a API local e tente novamente.' } });
            rows.at(-1).shared = Number(route.request().postDataJSON().shared);
            return route.fulfill({ status: 204 });
          }
          if (route.request().method() === 'DELETE') {
            deleteAttempts++;
            pendingDelete = route;
            return;
          }
          const data = {
            '/api/dashboard': { receipts: rows, months: [{ month: '2026-12', spend: String(rows.length * 20), tax: String(rows.length), count: rows.length, tax_count: rows.length }], available_store_count: rows.length },
            '/api/settings': { share_mode: 'ask' },
            '/api/products': { products: [] },
            '/api/replenishment': { suggestions: [] },
            '/api/prices': { observations: [] },
            '/api/receipts/1': { receipt: rows.at(-1), items: Array.from({ length: 15 }, (_, i) => ({ name: `Arroz ${i + 1}`, quantity: '1', unit: 'UN', unit_price: '20', amount: '20' })) },
          };
          assert(endpoint in data, `Unexpected endpoint ${endpoint}`);
          return route.fulfill({ json: data[endpoint] });
        });
        try {
          await page.goto('http://127.0.0.1:3194');
          const activate = locator => viewport.width < 760 ? locator.tap() : locator.click();
          const settleTransitions = () => page.evaluate(() => Promise.all(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {}))));
          const list = page.getByRole('region', { name: 'Todas as notas importadas', includeHidden: true });
          await list.locator('.receipt-row').last().waitFor();
          assert.equal(await list.locator('.receipt-row').count(), 18);
          assert.equal(await page.locator('button button').count(), 0);
          if (process.env.RECEIPT_SCREENSHOTS) {
            await settleTransitions();
            await page.screenshot({ path: `.next/overview-${viewport.width}.png`, fullPage: true });
          }
          await list.evaluate(el => { el.scrollTop = el.scrollHeight; });
          const row = list.locator('.receipt-row').last();
          await row.click();
          const detail = page.getByRole('dialog', { name: 'Mercado 1', exact: true });
          await detail.waitFor();
          await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Fechar detalhes da nota');
          await page.keyboard.press('Shift+Tab');
          assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Retirar contribuição');
          await page.keyboard.press('Tab');
          assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Fechar detalhes da nota');
          // Long details on a narrow phone must expose sharing feedback in
          // the dialog's accessibility tree and reserve space beside retry.
          const withdraw = detail.getByRole('button', { name: 'Retirar contribuição', exact: true });
          await withdraw.click();
          const sharingError = detail.getByRole('alert').filter({ hasText: 'Falha simulada ao retirar' });
          await sharingError.waitFor();
          assert.equal(await page.getByRole('alert').count(), 1);
          await withdraw.scrollIntoViewIfNeeded();
          assert(await withdraw.evaluate(button => {
            const rect = button.getBoundingClientRect();
            const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
            return hit === button || button.contains(hit);
          }));
          if (process.env.RECEIPT_SCREENSHOTS) {
            await sharingError.scrollIntoViewIfNeeded();
            await settleTransitions();
            await page.screenshot({ path: `.next/receipt-sharing-error-${viewport.width}.png` });
          }
          const dismissError = detail.getByRole('button', { name: 'Fechar mensagem de erro' });
          await dismissError.focus();
          await page.keyboard.press('Enter');
          await sharingError.waitFor({ state: 'hidden' });
          assert(await withdraw.evaluate(button => button === document.activeElement));
          await page.keyboard.press('Enter');
          const sharingSuccess = detail.getByRole('status').filter({ hasText: 'Preços desta nota removidos da página pública.' });
          await sharingSuccess.waitFor();
          const share = detail.getByRole('button', { name: 'Compartilhar preços', exact: true });
          assert(await share.isEnabled());
          const dismissSuccess = detail.getByRole('button', { name: 'Fechar mensagem de sucesso' });
          await dismissSuccess.focus();
          await page.keyboard.press('Enter');
          await sharingSuccess.waitFor({ state: 'hidden' });
          assert(await share.evaluate(button => button === document.activeElement));
          assert.equal(sharingAttempts, 2);
          await page.keyboard.press('Escape');
          await detail.waitFor({ state: 'hidden' });
          await page.waitForFunction(() => document.activeElement?.classList.contains('receipt-row'));

          const trigger = page.locator('#receipt-options-1');
          await activate(trigger);
          const action = page.getByRole('menuitem', { name: 'Excluir nota', exact: true });
          await action.waitFor();
          await action.focus();
          await page.keyboard.press('ArrowDown');
          assert.equal(await action.evaluate(el => el === document.activeElement), true);
          if (viewport.width < 760) {
            const triggerSize = await trigger.boundingBox();
            assert(triggerSize.width >= 44 && triggerSize.height >= 44);
          }
          if (process.env.RECEIPT_SCREENSHOTS) {
            await settleTransitions();
            await page.screenshot({ path: `.next/receipt-menu-${viewport.width}.png` });
          }
          const bounds = await action.boundingBox();
          assert(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= viewport.width && bounds.y + bounds.height <= viewport.height);
          await page.keyboard.press('Escape');
          await page.waitForFunction(() => document.activeElement?.id === 'receipt-options-1');
          await activate(trigger);
          await activate(action);
          const dialog = page.getByRole('dialog', { name: 'Excluir nota de Mercado 1?' });
          await dialog.waitFor();
          if (process.env.RECEIPT_SCREENSHOTS) {
            await settleTransitions();
            await page.screenshot({ path: `.next/receipt-dialog-${viewport.width}.png` });
          }
          await dialog.getByText(/histórico, sua contribuição para os gastos, seus itens e os preços compartilhados/).waitFor();
          assert.equal(await list.locator('.receipt-row').count(), 18);
          assert.equal(await page.locator('.modal-backdrop').count(), 0);
          await page.waitForFunction(() => document.activeElement?.textContent === 'Cancelar');
          await page.keyboard.press('Shift+Tab');
          assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Confirmar exclusão');
          await page.keyboard.press('Tab');
          assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Cancelar');
          await page.keyboard.press('Escape');
          await dialog.waitFor({ state: 'hidden' });
          await page.waitForFunction(() => document.activeElement?.id === 'receipt-options-1');
          assert.equal(deleteAttempts, 0);
          await trigger.focus();
          await page.keyboard.press('Enter');
          await action.waitFor();
          await page.keyboard.press('Tab');
          await action.waitFor({ state: 'hidden' });
          await page.waitForFunction(() => document.activeElement?.id === 'receipt-options-1');
          await activate(trigger);
          await action.waitFor();
          await page.locator('.MuiMenu-root .MuiBackdrop-root').click({ position: { x: 2, y: 2 } });
          await action.waitFor({ state: 'hidden' });
          await activate(trigger);
          await activate(action);
          const firstDelete = page.waitForRequest(r => r.method() === 'DELETE');
          await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
          await firstDelete;
          await page.waitForFunction(() => document.querySelector('[aria-labelledby=delete-title]')?.textContent.includes('Excluindo nota...'));
          assert(await page.getByRole('button', { name: 'Cancelar' }).isDisabled());
          await page.keyboard.press('Escape');
          assert(await dialog.isVisible());
          assert.equal(deleteAttempts, 1);
          await pendingDelete.fulfill({ status: 500, json: { error: 'Falha simulada' } });
          await dialog.getByRole('alert').waitFor();
          assert.equal(await list.locator('.receipt-row').count(), 18);
          await page.waitForFunction(() => document.activeElement?.textContent === 'Cancelar');
          const requested = page.waitForRequest(r => r.method() === 'DELETE');
          await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
          await requested;
          rows = rows.filter(r => r.id !== 1);
          await page.evaluate(() => {
            window.deletionFocus = [];
            document.addEventListener('focusin', event => window.deletionFocus.push({
              tag: event.target.tagName,
              dialogCount: document.querySelectorAll('[role=dialog]').length,
              hidden: Boolean(event.target.closest('[aria-hidden=true]')),
            }));
          });
          await pendingDelete.fulfill({ status: 204 });
          await page.getByRole('status').filter({ hasText: 'Nota excluída' }).waitFor();
          await trigger.waitFor({ state: 'hidden' });
          await page.waitForFunction(() => document.activeElement?.tagName === 'MAIN');
          // Check ordering, not just a momentary MAIN focus before a retiring
          // trap recaptures it. Include a full MUI transition interval.
          await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 350)));
          assert.equal(await page.evaluate(() => document.activeElement.tagName), 'MAIN');
          assert.deepEqual(await page.evaluate(() => window.deletionFocus), [{ tag: 'MAIN', dialogCount: 0, hidden: false }]);
          assert.equal(await list.locator('.receipt-row').count(), 17);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          assert.deepEqual(errors, []);
        } finally { await page.close(); }
      });
    }
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 320, height: 640 }]) {
      for (const outcome of ['success', 'failure']) {
        await t.test(`sharing ${outcome} from A after B opens (${viewport.width}px)`, async () => {
          const page = await browser.newPage({ viewport, hasTouch: viewport.width < 760 });
          page.setDefaultTimeout(10000);
          const rows = [42, 43].map(id => ({ id, store: `Mercado ${id}`, issued_at: '2026-12-01', total: '20', approx_tax: '1', shared: 1, item_count: 1 }));
          const pending = new Map();
          await page.route('**/api/**', async route => {
            const endpoint = new URL(route.request().url()).pathname;
            const sharingId = endpoint.match(/^\/api\/receipts\/(42|43)\/sharing$/)?.[1];
            if (sharingId) { pending.set(Number(sharingId), route); return; }
            const detailId = endpoint.match(/^\/api\/receipts\/(42|43)$/)?.[1];
            if (detailId) return route.fulfill({ json: { receipt: rows.find(row => row.id === Number(detailId)), items: [] } });
            const data = {
              '/api/dashboard': { receipts: rows, months: [], available_store_count: 2 },
              '/api/settings': { share_mode: 'ask' }, '/api/products': { products: [] },
              '/api/replenishment': { suggestions: [] }, '/api/prices': { observations: [] },
            };
            assert(endpoint in data, `Unexpected endpoint ${endpoint}`);
            return route.fulfill({ json: data[endpoint] });
          });
          try {
            await page.goto('http://127.0.0.1:3194');
            await page.getByRole('button', { name: /Mercado 42.*Nota #42/ }).click();
            const first = page.waitForRequest('**/receipts/42/sharing');
            await page.getByRole('button', { name: 'Retirar contribuição' }).click();
            await first;
            await page.getByRole('button', { name: 'Fechar detalhes da nota' }).click();
            await page.getByRole('button', { name: /Mercado 43.*Nota #43/ }).click();
            const otherDialog = page.getByRole('dialog', { name: 'Mercado 43', exact: true });
            const otherAction = otherDialog.getByRole('button', { name: 'Retirar contribuição' });
            assert(await otherAction.isEnabled());
            // A's completion must not clear B's newer pending mutation either.
            const second = page.waitForRequest('**/receipts/43/sharing');
            await otherAction.click();
            await second;
            const firstResponse = page.waitForResponse('**/receipts/42/sharing');
            const refreshed = outcome === 'success' ? page.waitForResponse('**/api/dashboard') : null;
            if (outcome === 'success') rows[0].shared = 0;
            await pending.get(42).fulfill(outcome === 'success' ? { status: 204 } : { status: 500, json: { error: 'A withdrawal failed' } });
            await (await firstResponse).finished();
            if (refreshed) await (await refreshed).finished();
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            await otherDialog.getByText('Compartilhados sem seus dados pessoais').waitFor();
            assert.equal(await otherDialog.getByRole('alert').count(), 0);
            assert.equal(await otherDialog.getByText('Preços desta nota removidos da página pública.').count(), 0);
            assert(await otherDialog.getByRole('button', { name: 'Atualizando preços...' }).isDisabled());
            rows[1].shared = 0;
            await pending.get(43).fulfill({ status: 204 });
            await otherDialog.getByRole('status').filter({ hasText: 'Preços desta nota removidos da página pública.' }).waitFor();
            assert(await otherDialog.getByRole('button', { name: 'Compartilhar preços' }).isEnabled());
            await otherDialog.getByText('Somente no seu histórico').waitFor();
          } finally { await page.close(); }
        });
      }
    }
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
    await exited;
  }
});
