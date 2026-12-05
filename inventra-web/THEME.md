# Inventra theme conventions

`app/theme.ts` defines the typed MUI theme. Use palette keys (`primary.main`,
`text.secondary`, `background.paper`, `divider`) in `sx` instead of repeating
brand colors. The green palette, DM Sans body font and Manrope headings mirror
`app/globals.css`; its Google Fonts import continues to load both families.
Spacing uses an 8px unit (`sx={{ p: 2 }}` means 16px), controls start with a 9px
radius, and `sm`/`md` breakpoints start at 760px/1100px. Existing CSS uses inclusive
max-width queries at these thresholds; check the boundary when migrating a screen.

The root layout stays a Server Component so metadata and public price fetching
remain on the server. It wraps children in the installed
`@mui/material-nextjs/v16-appRouter` cache provider, which flushes Emotion styles
into the document head during streaming. The small client provider owns the
theme object; pass Server Component children through it rather than importing
server pages into the provider. Next.js 16 and React 19 are within the installed
adapter's peer ranges.

MUI styles use `@layer mui` so existing unlayered CSS keeps precedence during
migration. There is deliberately no `CssBaseline` or global MUI reset in this
foundation: existing screens retain their markup, fonts, sizing and focus rules.
Remove legacy selectors only alongside the corresponding screen migration.
If a future Server Component passes Next.js Link as a MUI `component` prop,
use a client wrapper for Link to respect Next.js 16's function prop boundary.

Integration reference: https://mui.com/material-ui/integrations/nextjs/
