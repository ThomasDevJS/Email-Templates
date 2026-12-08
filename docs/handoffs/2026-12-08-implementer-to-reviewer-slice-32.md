# Slice 32 (D42): inserted templates use Gmail's line spacing

Implementer to reviewer, 2026-12-08. Branch `slice/32-gmail-line-spacing` from `origin/claude/gracious-franklin-3n8zbq` (04d5a55). Not pushed, not merged.

## Done

- `src/shared/placeholders/render.ts`: `gmailRows(html)` = `keepBlankRows(html)` then `<p ...>` to `<div ...>` and `</p>` to `</div>` (regex `<(\/?)p( [^>]*)?>`). Attributes are kept as written. A blank row becomes `<div><br></div>`; a row emptied by a field becomes `<div></div>` and closes, as before (692fd3b rule).
- `src/addon/flows.ts:434` `rendered` uses `gmailRows` in place of `keepBlankRows`. The stored template is not changed.
- `src/web/styles.css`: `.preview-body p` and `.editor p` get `margin: 0` (were `0 0 14px`).
- `src/web/views/history.ts`: the history preview runs `keepBlankRows` before `withChips`. Without it, an empty `<p>` has no height once the margin is 0.

## Every caller covered

- `renderBody(` has 2 callers in src: `rendered` (flows.ts) and `previewAsMe` (preview.ts).
- `rendered` has 4 callers: `insertFlow` (flows.ts:417, popup row Insert), `promptInsertFlow` (flows.ts:507, popup details Insert), `composeFlow` (panel.ts:266, side panel row actions), `promptComposeFlow` (panel.ts:304, side panel details actions). All 4 now write `<div>` rows.
- `previewAsMe` keeps `<p>` with `keepBlankRows`. With margin 0 it draws the same rows as the email.
- Other places that draw template HTML: the editor (`.editor p`), "Preview as me" and the history preview (both `.preview-body`). No other `p {` rule styles template text (`.empty p`, `.banner p`, `.dialog p`, `.toast p`, `.rcpt-lines p` are app text).
- An empty paragraph in the editor keeps one line: ProseMirror draws a `<br class="ProseMirror-trailingBreak">` in every empty text block.

## Verified

- New `test/unit/shared/gmailRows.test.ts`, 13 tests: 10 cases (one row; rows with a blank row; attributes; inline, links, `<br>`; `<p>` in `li`, `td`, `blockquote`; headings and empty heading, img, hr; `pre`, `param`, `picture` untouched; div rows untouched; escaped `&lt;/p&gt;` text; no paragraph), 6 hostile inputs through `sanitizeHtml` (`<p title="</p><script>">`, `<p style="...</p><img onerror>">`, `<P>`, `pre`/`param`/`picture`, `<p onclick>`, `<a title="</p><p x>">`), `<P>` left alone, and every old body (more than 80) changes only in p tags and blank row `<br>`.
- Add-on: `flows.test.ts` blank rows test now expects `<div>Hi</div><div><br></div><div style="text-align: center"><br></div><div></div><div>Bye</div>`; new `panel.test.ts` test "Gmail line spacing (D42)" (side panel New email). 60 existing expected outputs in addon, flows, panel and recipientFlows tests changed from `<p>` to `<div>`. Only expected outputs changed; template inputs stay `<p>`.
- Web: `logic.test.ts` Preview as me keeps `<p><br></p>`; `styles.test.ts` checks `margin: 0;` on both rules.
- Old bodies digests: 0 changed. They are digests of `renderBody` on the stored HTML; `renderBody` is unchanged.

## Commands (clean `npm ci`)

- `npm run lint`: clean. `npm run typecheck`: clean. `npm run format:check`: "All matched files use Prettier code style!"
- `npm run test:coverage`: 77 files, 2,147 tests passed; lines 97.96 %, branches 90.94 %.
- `npm run build -- --env dev`: Code.js 388.0 KB of 800, index.html 393.3 KB of 400.
- `npm run scopes:check`: "Scope check passed: 11 scopes, all approved." The task said 10; the base has 11 and this slice touches no scope.

## What only Gmail can show (part P in `docs/ops/test-round-1.md`)

- Gmail keeps the `<div>` rows on insert (`MUTABLE_HTML` and `createDraft` may rewrite HTML).
- `<div><br></div>` shows as one empty line, as a typed blank line does.
- Recipients in Outlook and Apple Mail see tight rows (not tested).

## Left for later

- No app-level test draws a history version with a blank row; the change there is one call to the tested `keepBlankRows`.
- D42 is not in PLAN.md yet; the orchestrator records it.
- Headings keep the browser margin in the editor and in the email.

## Risks

- index.html has 6.7 KB left of 400 KB.
- Authors who relied on the 14 px gap between paragraphs now see tight rows in old templates. This is the asked-for result; part P step 4 records it.

## Files touched

src/shared/placeholders/render.ts, src/addon/flows.ts, src/web/styles.css, src/web/views/history.ts, test/unit/shared/gmailRows.test.ts (new), test/unit/addon/{addon,flows,panel,recipientFlows}.test.ts, test/unit/web/{logic,styles}.test.ts, docs/guide/editor-guide.md, docs/ops/test-round-1.md.
