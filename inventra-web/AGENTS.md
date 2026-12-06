<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Material UI migration

- Use the Inventra theme in `app/theme.ts` and MUI `sx` for migrated UI. MUI v9 removed shorthand system props such as `alignItems` from Stack; put them in `sx`.
- The App Router adapter enables MUI's CSS layer. `CssBaseline` owns global resets; `globals.css` only imports fonts. Keep feature styles in MUI `sx` and do not add global control resets that override outlined input sizing. Import browser checks assert a 44px minimum input height.
- Public route pages keep data fetching, metadata, and not-found handling on the server; `features/public-prices` contains their MUI presentation. Preserve native GET search and real product links so both routes work without JavaScript. `test:public-prices` starts a synthetic API on port 5000 (which must be free) and checks desktop/phone, no-JavaScript rendering, metadata, hydration and API outages. `PUBLIC_SCREENSHOTS=1` saves synthetic screenshots in `.next/`.
- Receipt menus mount confirmation only after the menu exit transition, so menu focus restoration cannot steal focus from Cancel. Dialogs use MUI's focus containment. Queue restoration in `use-receipt-focus.ts`, then flush from `receipt-overlays.tsx` in a passive effect after both overlays are gone; focusing during the close/mutation handler can race trap cleanup.
- Browser checks: build first, then run `test:receipts`, `test:workspace`, and `test:plan-deletion`. `RECEIPT_SCREENSHOTS=1 npm run test:receipts` saves synthetic-data screenshots under `.next/`. Phone receipt checks emulate touch as well as a narrow viewport.

- Receipt-sharing progress/errors/success belong inside the detail dialog in normal flow. Page-level feedback is hidden while an overlay is open, because it is outside the modal accessibility tree and must not cover dialog controls. Sharing refreshes must preserve the original opener and must not reopen closed details. Scope sharing detail/feedback/completion to the dialog session; closing or switching invalidates it so an older request cannot update another receipt or clear its pending state.
