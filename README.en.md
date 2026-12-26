# MoveSee Post

A lightweight, Postman-style desktop API client for Windows, built with Electron. Everything — collections, environments, history — stays on your machine: no account, no cloud, no telemetry.

> **For personal use only.** MoveSee Post is a personal project shared as-is. You may run and modify it for your own non-commercial use; please do not redistribute it commercially or publish it to app stores without permission. MIT licensed (see [LICENSE](LICENSE)).

## Download

Latest builds are on [Releases](https://github.com/zudar/Movesee-Post/releases/latest):

| File | What it is |
| --- | --- |
| `MoveSeePost-1.21.2-portable.exe` | Single-file portable — double-click, nothing to install |
| `MoveSeePost-1.21.2-setup.exe` | NSIS installer — choose the folder, desktop + Start menu shortcuts, no admin rights needed |

Both builds share the same data file, so you can switch between them without losing anything.

A detailed feature breakdown lives in [FEATURES.en.md](FEATURES.en.md).

## Run from source

```powershell
cd D:\Doubao\MiniPost
npm install          # skip if already installed
npm start            # dev mode
npm run dist         # portable exe → dist\
npm run dist:setup   # NSIS installer → dist\
```

Requires Node.js 18+.

## Features at a glance

- **Requests** — GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS; Params / Headers / Body / Auth / Scripts / Options / Request headers tabs. Form-data with file upload, urlencoded, raw (JSON / Text / XML / HTML / JS / GraphQL with formatter), binary. Bearer / Basic / API Key auth.
- **Responses** — status, timing, size; collapsible JSON tree, raw text, HTML and image preview; the *real* raw response headers with redirect chain; an encoding selector (Auto / UTF-8 / GB18030-GBK / Big5 / ISO-8859-1 / UTF-16) to fix mojibake; copy, save to file and download the original bytes.
- **Collections** — collection → folder → request, drag to reorder or nest, rename in place, search by name *and* URL.
- **Environments** — resizable side panel, `{{var}}` in every field, recursive values, hover shows only the resolved value, `{{` autocomplete, 30-entry value history per variable, sync a variable to other environments, import/export (Postman variables, `{key:value}`, `KEY=VALUE`), 19 built-in `$` variables.
- **Scripts** — JavaScript before/after the request at collection, folder and request level; `request` / `response` / `env` / `envList` in scope; Postman `pm.*` supported; environment changes written back and recorded. PowerShell command line per phase (`{reqData}` / `{resData}`), external Python scripts returning `request` / `query` / `env`, and pretty-printed JSON results with Raw/Beautify toggle.
- **Sharing** — pick several collections, environments and the global request settings, then generate a self-contained `moveesepost://share/…` link. No server involved: the link carries the gzipped payload, and anyone can import it by pasting it into **Import**. Name clashes get a `(shared)` suffix, and settings are applied on import.
- **History** — every send recorded with real headers, two-line rows, read-only snapshots with a clock badge, reuse instead of duplicate tabs, export to Markdown/Word API docs, cURL → doc.
- **Code generation** — cURL, Python requests, JavaScript fetch, Node axios, Go, using the headers that actually went on the wire.
- **WebSocket** — `ws://` / `wss://` auto-switch, message stream with direction/time/size, export as `.log.txt`, bundled demo server.
- **Scheduled tasks** — 5-field or 6-field (second-level) cron per request, headless background runner, task manager page (start / pause / delete / edit / run now / open).
- **Interface** — English / 简体中文 / 日本語 / Français / Deutsch (English by default, untranslated strings fall back to English); Dark / Light / Gold themes; draggable split between request and response.

## Sharing a setup with someone

1. Click **Share** in the toolbar.
2. Tick the collections, environments and (optionally) *Global request settings*.
3. **Generate link** → **Copy link**, or **Save as share file** (`.mspshare`).
4. The other person opens **Import**, pastes the link (or picks the file / drags it into the window) and clicks **Import**. Collections, folders, requests and environments land in their workspace; duplicates are renamed with a `(shared)` suffix.

## Scripts in practice

Collection, folder and request scripts all run, in this order: collection pre → folder pre → request pre → request → request post → folder post → collection post. Values passed through `prev` flow forward; a request can tick *Ignore collection / folder scripts & commands* to run only its own.

```js
// pre-request: sign and rewrite the outgoing request
request.headers['X-Sign'] = 'sig-' + Date.now();
env.set('traceId', 't-' + Math.random().toString(16).slice(2));
```

```js
// post-response: read the reply, keep a token for the next call
if (response.json && response.json.token) env.set('token', response.json.token);
```

Example external scripts (Python + JS equivalents) live in [`examples/python-scripts/`](examples/python-scripts/README.md).

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Enter` | Send request |
| `Ctrl + S` | Save to collection |
| `Ctrl + T` | New tab |
| `Ctrl + W` | Close current tab |

## Where the data lives

```
C:\Users\<you>\AppData\Roaming\MiniPost\minipost-data.json
```

Collections, environments, history and settings all sit in that one file (the folder name stayed `MiniPost` after the rename, so old data keeps working). Copy it to back up or migrate; **Settings → Open data folder** jumps straight to it.

## Project layout

```
MiniPost/
├─ main.js              main process: window, HTTP engine, IPC, storage
├─ preload.js           contextBridge
├─ renderer/
│  ├─ index.html        markup
│  ├─ styles.css        themes (dark / light / gold)
│  ├─ app.js            all UI logic
│  └─ i18n.js           translation tables (en / ja / fr / de)
├─ build/icon.png       app icon
├─ ws-demo-server.js    WebSocket demo server (port 8790)
├─ examples/            importable samples (WebSocket, Python scripts)
├─ tests/               local test server + tooling
└─ dist/                build output
```

## Licence / usage

MIT — see [LICENSE](LICENSE). Personal, non-commercial use; the software is provided as is, without warranty.


