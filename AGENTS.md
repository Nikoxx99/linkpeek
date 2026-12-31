# LinkPeek

Open source tool (MIT) that shows how a URL looks when shared in eight apps, diagnoses its meta tags and writes the corrected ones. For developers, small businesses and marketers about to publish a page. Live at https://linkpeek.nicodelatam.com, English at `/` and Spanish at `/es`.

- The page is the product: the preview wall doubles as the landing, and starts with LinkPeek's own report (`src/lib/example.ts`).
- `src/lib/net` is the security boundary. Every server request to an address typed by a visitor goes through `safeFetch`; never use `fetch` for that. A change there needs a case in `test/network.test.ts`.
- SVG and ICO never reach `sharp`. Images travel inside the report as small copies, so there is no public image proxy to abuse.
- `checks.ts`, `platforms.ts` and `tags.ts` are pure and run in the browser too. Keep Node imports out of them.
- A platform rule needs a source in `docs/platforms.md`. What could not be verified is listed there as approximate.
- Pages are not stored or logged.
- All interface text lives in `src/i18n`, in both languages with the same shape. `pnpm typecheck` catches a missing one.
- Brand: a hyperlink. Link blue `#0000ee`, visited purple on hover, and the eyes that look over the underline. The mockups keep each app's own colors, in `src/app/mockups.css`. No platform logos.
- `pnpm check` runs lint, types and tests. `pnpm brand` redraws the icons and sharing images; then update `CARD_BYTES`. `node scripts/shots.mjs <base> [url]` takes screenshots in both themes and sizes.
- Deploy: Coolify builds the Dockerfile on every push to `main`. Rate limits live in memory, so it runs as a single instance.
