// Run after npm run build and npx playwright install chromium.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require('playwright');
const path = require('node:path');

test('workspace hooks preserve import, privacy, grouping, planning and deletion flows', { timeout: 60000 }, async t => {
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3193'], {
    cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  server.stdout.on('data', chunk => { logs += chunk; });
  server.stderr.on('data', chunk => { logs += chunk; });
  const exited = once(server, 'exit');
  let browser;
  try {
    for (let attempt = 0; ; attempt++) {
      try { await fetch('http://127.0.0.1:3193'); break; }
      catch (error) {
        if (server.exitCode !== null || attempt >= 100) throw new Error(logs, { cause: error });
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
    browser = await chromium.launch();
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
      await t.test(`${viewport.width}px`, async () => {
        const page = await browser.newPage({ viewport, hasTouch: viewport.width < 760 });
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const receipt = { id: 21, store: 'Mercado teste', issued_at: '2026-12-01', total: '20.00', approx_tax: '1.00', shared: 0, item_count: 1 };
        const item = { name: 'Arroz', code: '123', quantity: '1', unit: 'UN', unit_price: '20.00', amount: '20.00' };
        let imported = false, deleted = false, deleteAttempts = 0, previewAttempts = 0, qrAttempts = 0, settingAttempts = 0, mode = 'never';
        const requests = [];
        let pendingSettings, pendingPreview, pendingQr, importAttempts = 0;
        await page.route('**/api/**', async route => {
          const request = route.request();
          const url = new URL(request.url());
          const endpoint = url.pathname;
          requests.push({ endpoint, query: url.search, method: request.method(), body: request.postData() });
          if (endpoint === '/api/qr/decode') {
            qrAttempts++;
            if (qrAttempts === 1) return route.fulfill({ status: 502, body: 'API offline' });
            if (qrAttempts === 2) return route.fulfill({ status: 400, json: { error: 'QR de teste inválido', reason: 'not_found', id: 'debug-test' } });
            pendingQr = route;
            return;
          }
          if (endpoint === '/api/receipts/preview') {
            if (++previewAttempts === 1) return route.fulfill({ status: 400, json: { error: 'Arquivo inválido de teste' } });
            pendingPreview = route;
            return;
          }
          if (endpoint === '/api/receipts' && request.method() === 'POST') {
            if (++importAttempts === 1) return route.fulfill({ status: 500, json: { error: 'Falha ao salvar de teste' } });
            imported = true;
            return route.fulfill({ json: { id: receipt.id } });
          }
          if (endpoint === '/api/receipts/21/sharing') {
            receipt.shared = Number(request.postDataJSON().shared);
            return route.fulfill({ status: 204 });
          }
          if (endpoint === '/api/receipts/21' && request.method() === 'DELETE') {
            if (++deleteAttempts === 1) return route.fulfill({ status: 500, json: { error: 'Falha simulada' } });
            deleted = true;
            return route.fulfill({ status: 204 });
          }
          if (endpoint === '/api/settings' && request.method() === 'POST') {
            if (++settingAttempts === 1) return route.fulfill({ status: 500, json: { error: 'Falha de preferência de teste' } });
            if (settingAttempts === 2) { pendingSettings = route; return; }
            mode = request.postDataJSON().share_mode;
            return route.fulfill({ status: 204 });
          }
          if (endpoint === '/api/replenishment/dismiss') return route.fulfill({ status: 204 });
          if (endpoint === '/api/plan') return route.fulfill({ json: { plan: {
            stores: { 'Mercado teste': [{ name: 'Arroz', quantity: '2', amount: '40.00', observed_at: '2026-12-01' }] },
            missing: [], total: '40.00', single_store_total: null, coverage: 1, count: 1,
          } } });
          const key = url.searchParams.get('group_by_code') === '0' ? 'RAW:123' : 'CODE:123 | UN';
          const data = {
            '/api/dashboard': { receipts: imported && !deleted ? [receipt] : [], months: imported && !deleted ? [{ month: '2026-12', spend: '20', tax: '1', count: 1, tax_count: 1 }] : [], available_store_count: 20 },
            '/api/settings': { share_mode: mode },
            '/api/products': { products: imported && !deleted ? [{ product_key: key, name: 'Arroz', code: '123', unit: 'UN', quantity: '1', last_seen: '2026-12-01' }] : [] },
            '/api/replenishment': { suggestions: imported && !deleted ? [{ product_key: key, name: 'Arroz', last_bought: '2026-12-01', typical_days: 7, estimated_next: '2026-12-08' }] : [] },
            '/api/receipts/21': { receipt, items: [item] },
            '/api/prices': { observations: imported && !deleted ? [{ ...item, store: receipt.store, issued_at: receipt.issued_at }] : [] },
          };
          assert(endpoint in data, `Unexpected endpoint ${endpoint}`);
          return route.fulfill({ json: data[endpoint] });
        });
        const navigate = name => page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
        try {
          await page.goto('http://127.0.0.1:3193');
          await page.locator('.loading').waitFor({ state: 'hidden' });
          await navigate('Configurações');
          const always = page.getByRole('radio', { name: /Compartilhar notas futuras/ });
          await always.click();
          await page.getByRole('alert').filter({ hasText: 'Falha de preferência de teste' }).waitFor();
          assert(await page.getByRole('radio', { name: /Não compartilhar notas futuras/ }).isChecked());
          await page.getByRole('button', { name: 'Fechar mensagem de erro' }).click();
          await always.focus();
          await always.press('Space');
          await page.getByRole('status').filter({ hasText: 'Salvando preferência...' }).waitFor();
          const radios = page.getByRole('radiogroup', { name: 'Compartilhamento de preços' }).getByRole('radio');
          for (const radio of await radios.all()) assert(await radio.isDisabled());
          // A click on the old choice is visibly unavailable, rather than silently accepted.
          await page.getByText('Não compartilhar notas futuras', { exact: true }).scrollIntoViewIfNeeded();
          const originalChoice = await page.getByText('Não compartilhar notas futuras', { exact: true }).boundingBox();
          await page.mouse.click(originalChoice.x + originalChoice.width / 2, originalChoice.y + originalChoice.height / 2);
          assert.equal(settingAttempts, 2);
          assert(await page.getByRole('radio', { name: /Não compartilhar notas futuras/ }).isChecked());
          mode = 'always';
          await pendingSettings.fulfill({ status: 204 });
          await page.getByRole('status').filter({ hasText: 'Salvando preferência...' }).waitFor({ state: 'hidden' });
          for (const radio of await radios.all()) assert(await radio.isEnabled());
          assert(await always.isChecked());
          // Once saving ends, reversal is accepted and survives reload.
          await page.getByRole('radio', { name: /Não compartilhar notas futuras/ }).click();
          await page.getByRole('status').filter({ hasText: 'Preferência salva' }).waitFor();
          assert.equal(mode, 'never');
          await page.reload();
          await page.locator('.loading').waitFor({ state: 'hidden' });
          await navigate('Configurações');
          assert(await page.getByRole('radio', { name: /Não compartilhar notas futuras/ }).isChecked());
          await always.click();
          await page.getByRole('status').filter({ hasText: 'Preferência salva' }).waitFor();
          assert(await always.isChecked());
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
          if (process.env.WORKSPACE_SCREENSHOTS) await page.screenshot({ path: path.resolve(__dirname, `../.next/settings-${viewport.width}.png`), fullPage: true });
          await page.reload();
          await page.locator('.loading').waitFor({ state: 'hidden' });
          await navigate('Configurações');
          assert(await page.getByRole('radio', { name: /Compartilhar notas futuras/ }).isChecked());
          await navigate('Adicionar nota');
          const camera = page.locator('input[capture=environment]');
          const image = { name: 'qr-test.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('synthetic image') };
          await camera.setInputFiles(image);
          await page.getByText('Não foi possível acessar a API local.', { exact: false }).waitFor();
          await camera.setInputFiles(image);
          await page.getByText('Imagem de diagnóstico salva: debug-test').waitFor();
          const decoding = page.waitForRequest('**/api/qr/decode');
          await camera.setInputFiles(image);
          await decoding;
          await page.getByRole('status').filter({ hasText: 'Lendo QR code...' }).waitFor();
          assert(await page.getByRole('button', { name: 'Lendo QR code...' }).isDisabled());
          await pendingQr.fulfill({ json: { url: 'https://sistemas.sefaz.am.gov.br/nfceweb/teste' } });
          await page.waitForFunction(() => document.querySelector('input[type=url]').value.endsWith('/teste'));
          for (const name of ['Link do QR code', 'Chave de acesso']) {
            const input = page.getByLabel(name, { exact: true });
            assert((await input.boundingBox()).height >= 44, `${name} remains comfortably tappable`);
          }
          await page.getByLabel('Chave de acesso', { exact: true }).fill('1234 5678');
          assert.equal(await page.getByLabel('Chave de acesso', { exact: true }).getAttribute('maxlength'), '54');
          assert.equal(await camera.getAttribute('accept'), 'image/*');
          for (const name of ['Escanear QR com a câmera', 'Escolher página HTML']) {
            const button = page.getByRole('button', { name, exact: true });
            await page.waitForFunction(() => !document.querySelector('input[capture=environment]').disabled);
            const chooser = page.waitForEvent('filechooser');
            await button.press('Enter');
            const input = (await chooser).element();
            assert.equal(await input.getAttribute('type'), 'file');
            assert((await button.boundingBox()).height >= 44);
          }
          await page.locator('input[type=url]').fill('');
          assert(await page.getByRole('button', { name: 'Conferir nota' }).isEnabled());
          await page.locator('input[type=file][accept*=html]').setInputFiles(path.resolve(__dirname, '../../inventra-collector/mock-pages/page-mock.html'));
          await page.getByRole('button', { name: 'Conferir nota' }).click();
          await page.getByRole('alert').filter({ hasText: 'Arquivo inválido de teste' }).waitFor();
          const previewing = page.waitForRequest('**/api/receipts/preview');
          await page.getByRole('button', { name: 'Conferir nota' }).click();
          await previewing;
          await page.getByRole('status').filter({ hasText: 'Processando nota...' }).waitFor();
          assert(await page.getByRole('button', { name: 'Lendo nota...' }).isDisabled());
          await pendingPreview.fulfill({ json: { receipt: { ...receipt, discount: '0', items: [item] } } });
          await page.getByRole('button', { name: 'Salvar no meu histórico' }).waitFor();
          assert(await page.getByRole('switch', { name: 'Contribuir com preços para Manaus?' }).isChecked());
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
          if (process.env.IMPORT_SCREENSHOTS) await page.screenshot({ path: path.resolve(__dirname, `../.next/import-${viewport.width}.png`), fullPage: true });
          // A per-receipt privacy choice overrides the future-receipt default.
          await page.getByRole('switch', { name: 'Contribuir com preços para Manaus?' }).click();
          assert.equal(await page.getByRole('switch', { name: 'Contribuir com preços para Manaus?' }).isChecked(), false);
          await page.getByRole('button', { name: 'Salvar no meu histórico' }).click();
          await page.getByRole('alert').filter({ hasText: 'Falha ao salvar de teste' }).waitFor();
          assert.equal(await page.getByRole('switch', { name: 'Contribuir com preços para Manaus?' }).isChecked(), false);
          await page.getByRole('button', { name: 'Salvar no meu histórico' }).click();
          await page.getByRole('dialog', { name: 'Mercado teste' }).waitFor();
          const saved = requests.find(r => r.endpoint === '/api/receipts' && r.method === 'POST');
          assert.match(saved.body, /name="receipt_html"/);
          assert(saved.body.includes('1234 5678'));
          assert(saved.body.includes('page-mock.html'));
          assert.match(saved.body, /name="share"\r\n\r\nno/);
          await page.getByRole('button', { name: 'Compartilhar preços', exact: true }).click();
          await page.getByRole('button', { name: 'Retirar contribuição' }).waitFor();
          const sharingDialog = page.getByRole('dialog', { name: 'Mercado teste' });
          await sharingDialog.getByRole('status').filter({ hasText: 'Preços desta nota compartilhados.' }).waitFor();
          await sharingDialog.getByRole('button', { name: 'Fechar mensagem de sucesso' }).click();
          await page.getByRole('button', { name: 'Fechar detalhes da nota' }).click();
          assert.equal(await page.getByRole('status').filter({ hasText: 'Preços desta nota compartilhados.' }).count(), 0);
          await navigate('Próxima compra');
          await page.getByRole('button', { name: 'Dispensar' }).click();
          await page.getByRole('button', { name: 'Dispensar' }).waitFor({ state: 'hidden' });
          await page.getByRole('checkbox', { name: /Arroz/ }).check();
          // This controlled option commits only after both catalog requests finish.
          await page.getByRole('checkbox', { name: 'Agrupar itens pelo código da nota' }).click();
          await page.getByText('0 selecionados').waitFor();
          await page.getByRole('checkbox', { name: /Arroz/ }).check();
          await page.getByRole('spinbutton', { name: 'Quantidade de Arroz' }).fill('2');
          const stores = page.getByRole('group', { name: 'Limite de supermercados' });
          assert.equal(await stores.getByRole('button').count(), 20);
          await stores.getByRole('button', { name: '20', exact: true }).press('Enter');
          assert.equal(await stores.getByRole('button', { name: '20', exact: true }).getAttribute('aria-pressed'), 'true');
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
          await stores.getByRole('button', { name: '2', exact: true }).press('Enter');
          await page.getByRole('button', { name: 'Comparar opções' }).click();
          await page.locator('.result').waitFor();
          await page.waitForFunction(() => [...document.querySelectorAll('button')].some(button => button.textContent.includes('Comparar opções') && !button.disabled && getComputedStyle(button).color === 'rgb(255, 255, 255)'));
          await page.getByText('Estimativa parcial;', { exact: false }).waitFor();
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
          if (process.env.WORKSPACE_SCREENSHOTS) await page.screenshot({ path: path.resolve(__dirname, `../.next/planning-${viewport.width}.png`), fullPage: true });
          assert.deepEqual(JSON.parse(requests.find(r => r.endpoint === '/api/plan').body), {
            products: ['RAW:123'], quantities: { 'RAW:123': '2' }, max_stores: 2, group_by_code: false,
          });
          await navigate('Preços da comunidade');
          const searched = page.waitForResponse(response => response.url().includes('/api/prices?q=arroz%20%26%20feij%C3%A3o'));
          await page.getByRole('textbox', { name: 'Buscar produto' }).fill('arroz & feijão');
          await searched;
          await page.getByText('1 registros encontrados').waitFor();
          assert(await page.getByText('Observado em', { exact: false }).isVisible());
          assert(await page.getByText('Preço unit.', { exact: true }).isVisible());
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
          if (process.env.WORKSPACE_SCREENSHOTS) await page.screenshot({ path: path.resolve(__dirname, `../.next/prices-${viewport.width}.png`), fullPage: true });
          await navigate('Visão geral');
          await page.locator('#receipt-options-21').click();
          await page.getByRole('menuitem', { name: 'Excluir nota', exact: true }).click();
          await page.getByRole('button', { name: 'Cancelar' }).click();
          assert.equal(deleteAttempts, 0);
          await page.waitForFunction(() => document.activeElement?.id === 'receipt-options-21');
          await page.locator('#receipt-options-21').click();
          await page.getByRole('menuitem', { name: 'Excluir nota', exact: true }).click();
          await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
          await page.getByRole('alert').filter({ hasText: 'Falha simulada' }).waitFor();
          assert.equal(await page.locator('.receipt-row').count(), 1);
          await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
          await page.getByRole('status').filter({ hasText: 'Nota excluída' }).waitFor();
          await page.locator('#receipt-options-21').waitFor({ state: 'hidden' });
          await navigate('Próxima compra');
          await page.getByText('0 selecionados').waitFor();
          assert.equal(await page.locator('.result').count(), 0);
          await page.getByText('Sua lista está vazia').waitFor();
          await navigate('Preços da comunidade');
          await page.getByText('0 registros encontrados').waitFor();
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
          assert.deepEqual(errors, []);
        } finally { await page.close(); }
      });
    }
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
    await exited;
  }
});
