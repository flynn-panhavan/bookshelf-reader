# Architecture

Bookshelf is a static site made of classic browser scripts. There is no bundler. All scripts share one global scope, so **the order of the `<script>` tags in `index.html` matters**.

## Load order

| # | File | Purpose |
|---|---|---|
| 1 | `src/modules/data/catalog.js` | `CAT`, the built-in catalog |
| 1b | `src/config/app-config.js` | `ADMIN_EMAIL`, `DB_URL`, `FB_DEFAULTS`, `FB_FIELDS` |
| 2 | `src/utils/utils.js` | `$`, `esc`, `hash`, `today` |
| 3 | `src/config/constants.js` | `ST` (status labels), `TT` (view titles) |
| 4 | `src/core/state.js` | `books`, `tab`, `q`, `fmt`, `sort`, `goal`, `yr`, `save`, `pct`, `inShelf`, `addCat` |
| 5 | `src/core/file-store.js` | `fx()` for IndexedDB book files |
| 5b | `src/core/cloud.js` | `cloud`, `acct` (sign-in actions), `cfgLoad`, live sync (`cloudStart`, `pushBooks`, `onRemote`) |
| 6 | `src/modules/reader/config.js` | Reader elements, saved settings `RS`, `applyRS` |
| 7 | `src/modules/reader/sanitize.js` | `clean()` |
| 8–11 | `src/modules/reader/formats/*.js` | `loadEpub`, `loadPdf`, `loadCbz`, `loadMobi` |
| 12 | `src/modules/reader/reader.js` | `openReader`, `showCh`, `showPage`, `upd`, `persist`, `closeReader` |
| 13 | `src/modules/reader/panel.js` | `panel`, `find` |
| 14 | `src/modules/reader/controls.js` | Reader event handlers |
| 15 | `src/modules/reader/tour.js` | `tour()` sample book |
| 16–21 | `src/modules/ui/*.js` | `view`, `vLib`, `vStats`, `vRec`, `edit`, global events |
| 21b | `src/modules/ui/auth.js`, `src/modules/ui/account.js` | sign-in screens; Profile, Settings and Admin pages |
| 22 | `src/main.js` | `boot()`: connection, sign-in state, `startApp()` |

Functions are called at event time, so they may use functions from later files. Only code that runs at load time (for example `$('#rd')`) needs its dependencies loaded earlier.

## Data model

A book is a plain object stored in `localStorage` (`spine-books`):

```js
{
  id: 'b1700000000000',        // 'b' + timestamp, also the IndexedDB key for the file
  title, author, genre,
  format: 'epub',              // file extension, lower case
  pages: 0, read: 0,           // page counts (manual or from PDF)
  status: 'want' | 'reading' | 'done',
  rating: 0..5, fav: false,
  fin: '2026-03-15',           // finish date, used by Year in review
  shelves: ['Holiday reads'],  // custom shelves
  hasFile: true, file: 'name.epub',
  cover: 'data:image/jpeg;base64,...',   // small thumbnail (EPUB and MOBI)
  loc: { c: 3, f: 0.42 },      // reader position: section or page, fraction
  rp: 37,                      // reader progress, percent
  marks: [{ c, f, t }]         // bookmarks
}
```

The book file itself is stored as a `Blob` in IndexedDB (`spine-files`), under the same `id`.

## Reader flow

1. `openReader(id)` loads the file from IndexedDB and picks a loader by extension.
2. A loader fills the reader state `R`:
   - Reflowable books (EPUB, MOBI, DOCX, HTML, TXT): `R.ch` is a list of `{ t, get(noImages) }`, where `get` returns sanitised HTML. `R.toc` holds contents entries.
   - Page books (PDF, CBZ): `R.kind = 'page'`, `R.n` pages, and `R.page(i)` draws page `i`.
3. `go()` shows a section or page. `upd()` updates the footer and schedules `persist()`, which saves position, progress and status.

## Add a new book format

1. Create `src/modules/reader/formats/<name>.js` with `async function load<Name>(blob)`.
   - For reflowable text, set `R.ch` (and optionally `R.toc`, `R.paths`, `R.fp`).
   - For pages, set `R.kind = 'page'`, `R.n` and `R.page = async i => { ... }`.
2. Add the `<script>` tag in `index.html` before `src/modules/reader/reader.js`.
3. Add the extension to the `if/else` chain in `openReader()` in `src/modules/reader/reader.js`.
4. Optional: read title, author and cover on import in `src/modules/ui/events.js`.

## Theme

`soft-glass/` is a ready-made kit (warm ivory, teal accent, sidebar shell). Use its `sg-` classes and CSS variables (`--accent`, `--surface`, `--text`, `--border`) instead of hard-coded colours. `css/app.css` holds page layout only. Actions answer with `toast()` (a wrapper for `SGS.toast` in `src/utils/utils.js`), and removing a book uses the kit's `data-sg-confirm` dialog. Phones keep the sidebar as a block above the page, because the library has more nav items than a bottom tab bar holds. The reader overlay also uses `sg-` classes for its bars, buttons, panel and settings. Only the reading area keeps its own page themes (paper, sepia, dark, black) in `css/reader.css`. Inside `#rd`, the theme variables follow the chosen reading theme, so the bars always match the page.

## Accounts and sync

`boot()` loads the connection settings (`cfgLoad`: this browser's override, otherwise the config the administrator published at `appConfig`), starts Firebase and waits for the sign-in state. Signed out shows `auth.js`; signed in but unverified shows the verify screen; verified calls `startApp()`, which opens one listener on `users/<uid>`.

`onRemote` merges the database copy with local edits that are not sent yet (local wins for those books), and `pushBooks` sends only books that changed since the last copy of the database, as one multi-path update. Covers live under `covers/<id>` so a progress update never re-uploads an image. Preferences (goal, reader settings, look) go to `prefs`. `data/database.rules.json` restricts every path; the administrator is the verified email in `ADMIN_EMAIL`.
