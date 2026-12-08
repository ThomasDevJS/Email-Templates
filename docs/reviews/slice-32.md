# Review: slice 32 (D42), inserted templates use Gmail's line spacing

Verdict: PASS

Branch slice/32-gmail-line-spacing, reviewed at c2be6f8, base 04d5a55 (merge base with origin/claude/gracious-franklin-3n8zbq). 15 files, +287 -74: render.ts, flows.ts, styles.css, history.ts, 7 test files (1 new), editor guide, test round part P, handoff, implementer memory.

## Commands (worktree, after `npm ci`)

| Command | Result |
| --- | --- |
| `npm ci` | 0 |
| `npm run lint` | 0 |
| `npm run typecheck` | 0 |
| `npm run test:coverage` | 0; 77 files, 2147 of 2147 tests passed; statements 97.04, branches 90.92, functions 96.57, lines 97.96 |
| `npm run build -- --env dev` | 0; Code.js 388.0 KB of 800, index.html 393.3 KB of 400 |
| `npm run scopes:check` | 0; "Scope check passed: 11 scopes, all approved." |
| `npm run format:check` | 0; "All matched files use Prettier code style!" |
| `npm run lighthouse` | 0; accessibility 100 on 16 pages (12 light, 4 dark) |

## Probes

1. `gmailRows` (render.ts:180). 31 inputs, each run raw and after `sanitizeHtml` (62 runs). The output was parsed with parse5 and compared with the parse of `keepBlankRows(input)` where `p` is renamed to `div`. Inputs: `>`, `</p>`, `<p>` and `<p onclick>` inside single and double quoted values, `<pre>`, `<param>`, `<picture>`, `<svg><path>`, `<P>`, `<p/>`, `<p >`, `<p\t x>`, `<p\n>`, `p` in `li`, `td`, `blockquote`, `&lt;p&gt;` text, a comment, unclosed `<p>`, `<p>a<p>b`, `<p><div>`, `<p onmouseover>`, 3 blank rows, spaces only.
   - Sanitized: 31 of 31 the same tree. No tag, attribute or `on*` handler gained (handler count 0 in, 0 out).
   - Raw: 24 of 31 the same. 7 differ, all non-canonical: `<P>` and `<p/>` left alone, `<p\tx=1>` and `<p\n>` keep the open tag but lose `</p>`, a comment's inner `<p>` renamed, `<a title="</p><p x>">` value rewritten, `<p>a<p>b` and `<p><div>` nest. No raw input gained a handler (1 in, 1 out where present).
   - The function relies on the sanitizer's shape: lower-case names, ` name="..."` attributes, `<` and `>` escaped in values (escape.ts:2-4, sanitize.ts:121-128). The serializer writes `p` only as `<p>` or `<p name="...">` and `</p>`; the regex covers both. The add-on body always passes through it: `readableBody` (server/handlers/body.ts:169) re-sanitizes every stored body, and sidebar.ts:259 uses it for apply.
2. Blank rows, through `renderBody(gmailRows(...))`. `<p></p>` gives `<div><br></div>`. A row with only `{{ask:Note}}` gives `<div></div>` (flows.test.ts:1227). `<p>   </p>` gives `<div>   </div>`. 3 blank rows give 3 `<div><br></div>`. Same rules as 692fd3b: `keepBlankRows` runs first and is unchanged, so no case changed.
3. Callers. `rendered` (flows.ts:429) is the one email path, with 4 callers: `insertFlow` flows.ts:417 (popup row Insert), `promptInsertFlow` flows.ts:507 (popup details Insert), `composeFlow` panel.ts:266 and `promptComposeFlow` panel.ts:304. Both panel flows end in `draftOf` (panel.ts:222), which serves New email, Reply and Reply all. Tests pin `<div>` output for all 5 (flows, panel.test.ts:306 and :332 for Reply all). The signature joins as `parts.html + "<br><div ... gmail_signature>"` (panel.ts:231); the panel test expects `<div>Hi</div>${SIGN}`, one blank line before the signature as in Gmail compose. `previewAsMe` (preview.ts:70) keeps `<p>`; it draws in the web app only.
4. Web (puppeteer, dev harness). Editor T-QUOTE: every `p` has margin 0, height 24 px. End of row 1, Enter twice: the empty `p` is 24 px tall (ProseMirror trailing break), a click on it puts the caret there and typing "X" fills it. "Preview as me" shows the blank row as `<p><br></p>`, 20 px. History, after a save on the same page: 2 blank rows, 24 px each. Without `keepBlankRows` an injected `<p></p>` in `.preview-body` is 0 px, so the history.ts change is needed. `ul` and `blockquote` keep 15 px margins, tables keep 4/18 px (editor) and 14 px (preview). The diff touches only `.editor p` and `.preview-body p`; the other `p` rules (`.empty`, `.banner`, `.dialog`, `.toast`, `.rcpt-lines`) style app text.
5. Stored data. 0 changed lines in src/server, appsscript.json, test/fixtures and test/unit/shared/oldBodies.test.ts. All 68 removed lines in the 4 add-on test files (not a sample of 15) map line by line to added lines under `<p` to `<div` and `</p>` to `</div>`; the other added lines are Prettier reflow of 4 expectations and the new D42 panel test. Template inputs stay `<p>`.
6. Scopes. Base and head list the same 11: gmail.addons.execute, gmail.addons.current.action.compose, gmail.addons.current.message.metadata, gmail.settings.basic, script.external_request, drive.file, script.projects.readonly, userinfo.email, groups, admin.directory.user.readonly, script.scriptapp. The 11th, gmail.settings.basic, came with 1e8b2ea (signature, owner decision 2026-11-17, spec line 806 and 813). This slice changes no scope.
7. Docs. Editor guide lines 49-50 match the probe: Enter twice gives one empty line in the editor, the preview and the email. Part P has 4 steps, each with "Expect:", and a 4-line Record table.
8. Secret scan of added lines: 0 keys, tokens or secrets. Addresses: only example.com. No new network call or URL outside example.com.

## Must fix

None.

## Minors

1. render.ts:180 relies on canonical input and has no check of its own. Callers today only pass re-sanitized bodies. A future caller with raw HTML would get unbalanced tags for `<p\t...>`.
2. A row of only spaces is one line tall in the editor and 0 px in the email (`<div>   </div>`). Same as before D42 (692fd3b rule).
3. index.html has 6.7 KB left of 400 KB.
4. D42 is not in docs/spec.md or PLAN.md yet (orchestrator).
5. Headings use the app's own margins in the editor and preview and browser defaults in Gmail. Unchanged by this slice.

## What only Gmail can show (part P)

- Whether `MUTABLE_HTML` insert and `createDraft` keep `<div>` rows as written.
- Whether `<div><br></div>` shows as one empty line, as a typed blank line does.
- Recipients in Outlook and Apple Mail (not in part P).
