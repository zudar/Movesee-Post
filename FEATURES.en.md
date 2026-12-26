# MoveSee Post — Feature Overview

A lightweight, Postman-style desktop API client built on Electron. Everything — collections, environments, history — is stored locally on your machine; no account, no cloud, no telemetry.

**Current build:** `dist\MoveSeePost-1.20.1-portable.exe` (single-file portable, no installation or Node.js required).



***

## 1. Requests



* **Methods:** GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS.

* **Request editor tabs:** Params, Headers, Auth, Scripts, Request Settings, Request Headers.

* **Body types:** none, `form-data` (with file upload), `x-www-form-urlencoded`, raw (JSON / Text / XML / HTML / JavaScript / GraphQL, with a formatter), and binary file.

* **Auth:** Bearer Token, Basic Auth, API Key (sent as a header or a query parameter).

* **Per-request settings:** timeout, redirect policy and HTTPS certificate verification, each able to inherit the global default.

* **Draft state:** every request lives in its own tab and is marked with an orange dot when unsaved. Closing a dirty tab asks *Save and close / Close without saving / Cancel*.

## 2. Responses



* **Summary:** status code, elapsed time, payload size.

* **Body views:** collapsible JSON tree, raw text, HTML preview, image preview.

* **Real raw headers:** the exact bytes the peer sent — status line such as `HTTP/1.1 200 OK` plus every server header — including each hop of the redirect chain, shown as plain text with no reformatting or colorization.

* **Encoding selector:** re-decode the raw bytes as Auto / UTF-8 / GB18030-GBK / Big5 / ISO-8859-1 / UTF-16LE-BE — one click fixes mojibake. *Auto* follows the server's `charset`.

* **Raw request headers:** the "Request Headers" tab shows what was actually put on the wire (request line plus auto-added `Host`, `Content-Length`, `User-Agent`, etc.), covering redirects too.

* **Save / download:** write the original response bytes to disk; the filename is inferred from `Content-Type` and the URL. Copy the body in one click, or save and download it from the response toolbar.

## 3. Collections



* **Three levels:** collection → folder → request.

* **Context menus:** rename, duplicate, delete, export — plus **Scripts…** on collections, folders and requests.

* **Search:** matches both request names and request URLs.

* **Drag & drop:** reorder collections, folders and requests; drop on a row's upper or lower edge to insert before/after, drop on a collection or folder body to move inside. Dropping an item into its own descendant is rejected.

* **Rename in place:** double-click a collection name.

## 4. Environments & variables



* **Side panel:** opens from the toolbar at 520 px by default; drag its left edge to resize, and the width is remembered.

* **Environment chips:** switch the active environment or edit any of them with one click.

* **Bulk table:** edit many variables at once, and reference them anywhere as `{{baseUrl}}` — URL, Params, Headers, Body, Auth and scripts.

* **Recursive values:** a value may reference other variables (`{{host}}:{{port}}`) with cycle protection; the resolved value is previewed live while editing.

* **Hover tooltip:** hovering a `{{var}}` reference shows **only the resolved value**, anchored above the input that contains it (below when there is no room), with the arrow pointing at the variable and following the pointer. No duplicate native `title` tooltip.

* **Autocomplete:** typing `{{` in any supported field pops up the current environment's variables (built-ins included); keep typing to filter, use ↑/↓ then Enter/Tab to insert, Esc to dismiss.

* **Value history:** the ⟲ button beside each variable keeps the last 30 changes — labelled Manual / Script / Sync — and any entry can be rolled back.

* **Sync:** the ⇄ button copies a variable and its value into other environments (overwriting same-named entries, adding missing ones).

* **Import / export:** export the current environment as JSON (`{type:"moveeesepost-env", env, variables:[{key,value,enabled}]}`). Import accepts Postman variable exports, `{key: value}` objects, `{variables:[…]}` / `{values:[…]}` wrappers, and `KEY=VALUE` text (with `export` prefixes, quotes and `#` comments), then reports how many were added and updated.

* **19 built-in system variables:** `$timestamp` `$timestampSec` `$isoTimestamp` `$date` `$time` `$datetime` `$year` `$month` `$day` `$guid` `$randomInt` `$randomInt100` `$randomFloat` `$randomBool` `$randomString` `$randomHex` `$randomEmail` `$randomPhone` `$randomName`. They live in a collapsed "System variables (built-in)" section with descriptions and live values; click a name to copy it.

## 5. Scripts



* **Three levels:** collections, folders and requests can each carry JavaScript that runs before and after the request.

* **Script API:** `request`, `response`, `env` (current environment as name→value) and `envList` are in scope. Before the request you may rewrite method, URL, headers, cookies and body; afterwards you can read the response and return results in a dialog. Postman's `pm.*` API is supported, and `pm.environment.set` writes back to the environment panel with a *Script* badge and a history entry.

* **Execution chain:** collection pre-scripts → folder pre-scripts → request pre-script → request → request post-script → folder post-scripts → collection post-scripts, with values passed forward through `prev`.

* **Opt-out:** a request can tick *Ignore collection / folder scripts & commands* to run only its own scripts.

* **Command line:** each phase can additionally run a PowerShell command (20 s timeout). Pre-request receives `{reqData}` / `{reqDataFile}` (the request JSON), post-response receives `{resData}` / `{resDataFile}` (status, headers, body, timing, size). Structure samples are shown inline, and command output appears in a banner and in a detail dialog.

* **External Python scripts:** stdout may return JSON with `request {url, method, headers, cookies, body}`, `query` and `env`, so an outside process can rewrite the outgoing request, add query parameters or update environment variables (see `examples\python-scripts\`).

* **Results viewer:** script output is pretty-printed — strings that parse as JSON are indented automatically — with a **Raw JSON / Beautify** toggle and a Copy button per block, plus Copy all.

* **Tabbed editors:** the request's Scripts page and the collection / folder / request script dialog separate *script* from *Command line* into their own tabs, so the JS editor and the PowerShell editor never share one screen.

## 6. History



* **Automatic recording:** every send stores the request, the response and the real raw headers (up to 50 KB per record), and survives a restart.

* **Two-line rows:** the name (or URL, ellipsized) on the first line, then time · status · duration · size; badges such as ⏰ Scheduled wrap as a block instead of breaking into single characters.

* **Read-only snapshots:** opening a history entry yields an immutable snapshot with a clock icon before the method, disabled Send/Save, and no save prompt on close. The same record reuses its existing tab instead of opening duplicates.

* **Editing flow:** an ordinary tab stays editable after sending. To continue from a snapshot, use *Copy to an editable tab* or *Resend once*.

* **Context menu:** Open (snapshot) / Resend once / Copy to an editable tab / Save to collection / Rename / View result / Export document / Delete.

* **Delete:** hovering a row reveals ✕; deleting also closes its tab.

## 7. Documents & code



* **Doc export:** turn history into a Markdown or Word (.docx) API document — deduplicated by method + URL, with a parameter table, headers, request body and response example. Each entry also carries the **interface name** (the record's name), a **response field table** (objects expand field name / type / value, with nested objects and arrays indented by level) and a **cURL sample** built from the real request headers. Output follows the layout of a public API reference: title = interface name, method + URL line, overview table, parameters, request body, cURL, response fields, response example. Filenames prefer the record name, otherwise the last one or two URL path segments (`/api/v1/orders/8899` → `orders-8899.docx`), and the file opens in the system default app when done.

* **cURL → document:** paste one or many cURL commands (backslash continuations supported, split on lines starting with `curl`); the dialog shows how many were detected and parsed, then generates a Markdown or Word document, skipping commands it cannot parse.

* **Code generation:** cURL (single line, paste-ready), Python requests, JavaScript fetch, Node axios and Go — using the actual raw request headers, falling back to the current editor state before the first send.

## 8. Mock data

Every Params row and form field has a dice button that injects a fresh random value each send: names, phone numbers, emails, ID cards, addresses, companies, cities, countries, bank cards, IPs, UUIDs, dates, timestamps, integers, decimals, booleans, colors, URLs, images, words, sentences, paragraphs, MD5 — or a custom template such as `user_{int:1000-9999}_{date}`.

## 9. WebSocket



* **Automatic mode switch:** a `ws://` or `wss://` URL switches the tab to WebSocket (or pick WS from the method list).

* **Session:** connect, disconnect, send messages, and watch a message stream labelled with direction, time and size.

* **Pre-request scripts and handshake headers** apply as in HTTP.

* **Export:** copy, save or download the stream as a timestamped `.log.txt`.

* **Demo server:** a local WebSocket demo service ships with importable sample requests.

## 10. Scheduled tasks



* **Cron per request:** in Request Settings, enable a 5-field (minute hour day month weekday) or 6-field (second-first) expression. Changes are written back immediately — no Save needed — with a live description, next run time and last result.

* **Background runner:** a per-second scheduler fires due requests headlessly (pre-scripts → request → post-scripts) and records history with a ⏰ Scheduled badge.

* **Task manager:** the toolbar's *Scheduled tasks* page lists every task (running / paused) and lets you start, pause, delete, edit the expression, run now or open the request; new tasks can be added from any collection request with an expression.

## 11. Sharing

- **Pick what to share:** one dialog with a checkbox next to every collection, request, environment and variable — share whole collections or just a handful of requests inside one (folder structure kept), and only the variables you need. Parent checkboxes show checked / indeterminate / clear. Global request settings are optional.
- **Self-contained link:** *Generate link* produces `moveesepost://share/z…` — a gzip-compressed, base64url-encoded payload of the selected data. No server, no upload, no account; the link itself is the data.
- **Or a file:** *Save as share file* writes the same payload to a `.mspshare` file for chat tools that mangle long text.
- **Import side:** paste the link into **Import** (or pick / drag the file) and the collections, folders, requests and environments land in the workspace. Name clashes get a `(shared)` suffix, and shared request settings are applied.
- **Caveat:** environment values travel in plain form inside the link — share production secrets deliberately.
## 12. Import / export



* **Import:** paste cURL, Postman Collection v2.1, or a MoveSee Post export — from the file picker or by dragging a file onto the window.

* **Export:** Postman v2.1 compatible, one collection or all of them.

## 13. Interface



* **Multilingual:** English / 简体中文 / 日本語 / Français / Deutsch, switchable from the toolbar or Settings. English is the default; untranslated strings fall back to English, not Chinese. The switch applies instantly and is remembered — covering default names pre-filled in dialogs, dialog titles and buttons, context menus, the scheduled-task page, form hints, the encoding dropdown, placeholders and the history banner.

* **Themes:** Dark / Light / Gold, persisted. Selected tabs, chips and active rows are drawn from theme variables, so contrast holds in all three.

* **Tabs:** a persistent ＋ creates a new request; every tab can be closed, including the last one, which reveals a "No request open" empty state. Right-click for Close / Close others / Close to the right / Close to the left / Rename.

* **Split view:** a permanent divider with a grab handle (highlighted in orange on hover) separates the request and response panes; drag to rebalance. A raw JSON body editor grows with the pane instead of needing a manual resize.

* **Shortcuts:** Ctrl+S saves, Ctrl+Enter sends, and more in the README.

## 14. Data & privacy



* **Local JSON store:** `%APPDATA%\MiniPost\minipost-data.json`.

* **No network calls** other than the requests you send yourself.

* **Portable build:** a single `.exe` with the runtime bundled.


