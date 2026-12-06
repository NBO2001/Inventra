# Workspace data ownership

`app/page.tsx` composes these hooks and owns navigation and page-level alerts.
Receipt-sharing feedback is local to the detail dialog, and receipt focus
restoration is queued until overlay teardown finishes.
The hooks run inside its client boundary; pure `lib/models.ts` and `lib/format.ts`
can also be imported by server pages.

- `useCatalog`: initial dashboard/settings/catalog/replenishment refresh, grouping,
  suggestion dismissal and the default/per-import sharing choice.
- `usePlanning`: selected product identities, quantities, store count, comparison
  results and the request version that ignores stale responses/errors/completion.
- `usePrices`: private price query, observations and explicit refresh after deletion.
- `useReceiptImport`: source inputs, preview/save progress and import failures.
- `useReceipts`: detail loading, sharing mutations and dialog-local feedback,
  delete target/progress/errors and deletion coordination. Focus callbacks
  remain in the UI; sharing refreshes do not recapture the opener or reopen
  closed details. Closing or switching invalidates the dialog session: late
  sharing results still refresh the catalog after a successful server mutation,
  but cannot update another dialog's detail, feedback or pending state.

All private endpoint paths and payloads live in `lib/api.ts`; public server reads
live in `lib/public-api.ts`. Keep their response models in `lib/models.ts` and
Portuguese display formatting in `lib/format.ts`. Public and private product
responses have different contracts, so use their separately named types.

The page passes a shared deletion guard to receipts and planning. Starting a
DELETE invalidates pending plan requests immediately; only a successful DELETE
clears the list selection, quantities and estimate. Refresh dashboard/catalog and
price observations independently so one refresh failure does not undo deletion.
Grouping resets selection only after both catalog requests succeed. Refreshing
settings also resets the import sharing choice to the saved default, as before.

Run `npm run test:focused` for API, formatting and hook regression tests. It uses
the existing TypeScript compiler to emit modules into ignored `.test-build/`,
then Node's test runner. Hook tests mount real React hooks with React DOM and
`act` in Happy DOM; only the API boundary is mocked. Deferred promises exercise
pending, failed and overlapping operations without timers or a Next.js server.
Formatting checks launch separate processes in five timezones to cover year,
month, leap-day and DST boundaries independently of the host timezone.

After `npm run build` and `npx playwright install chromium`, also run
`npm run test:plan-deletion` and `npm run test:workspace`. These browser tests use
synthetic data and intercepted API responses; none of these suites require
PostgreSQL or live SEFAZ access.

## Feature views

Home composes overview, receipt overlays, receipt import, shopping plan,
community prices and sharing settings. Each view receives typed state/actions
from these hooks; keep the hook instances mounted in Home so tab changes retain
source inputs, selections, queries and pending requests. QR photo capture lives
in the receipt-import feature and retains its own short-lived decode feedback.
Import preview and plan results are separate display components. Views do not
fetch or duplicate domain models; cross-feature refresh and deletion coordination
remain in Home and the workspace hooks.
