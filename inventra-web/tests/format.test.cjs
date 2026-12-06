const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { currency } = require('../.test-build/lib/format');

test('Brazilian money distinguishes absent values, zero, decimals, refunds and rounding', () => {
  assert.equal(currency(null), '—');
  assert.equal(currency(undefined), '—');
  assert.equal(currency(0), 'R$\u00a00,00');
  assert.equal(currency('1234.56'), 'R$\u00a01.234,56');
  assert.equal(currency('-0.01'), '-R$\u00a00,01');
  assert.equal(currency('2.345'), 'R$\u00a02,35');
});

for (const timezone of ['UTC', 'America/Manaus', 'America/Los_Angeles', 'America/Sao_Paulo', 'Pacific/Kiritimati']) {
  test(`receipt/calendar dates retain their Portuguese day and month at boundaries (${timezone})`, () => {
    // Each process starts in its own timezone, independent of the developer/CI host.
    const labels = JSON.parse(execFileSync(process.execPath, ['-e', `
      const { dateLabel, monthLabel } = require('./.test-build/lib/format');
      console.log(JSON.stringify({
        dates: ['2026-12-31', '2027-01-01', '2024-02-29', '2024-03-01', '2018-11-04'].map(dateLabel),
        months: ['2026-12', '2027-01', '2024-02'].map(monthLabel),
      }));
    `], { cwd: require('node:path').resolve(__dirname, '..'), env: { ...process.env, TZ: timezone }, encoding: 'utf8' }));
    assert.deepEqual(labels, {
      dates: ['31/12/2026', '01/01/2027', '29/02/2024', '01/03/2024', '04/11/2018'],
      months: ['dezembro de 2026', 'janeiro de 2027', 'fevereiro de 2024'],
    });
  });
}
