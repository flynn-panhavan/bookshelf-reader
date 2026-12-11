# Bookshelf

A personal ebook reader and reading list that runs entirely in the browser. Import your books, read them, organise them on shelves, track progress, and see a year-in-review.

Sign in with an email account and your list, progress and bookmarks sync in real time through Firebase (Authentication and Realtime Database). No build step. Book files stay in the browser where you imported them.

## Features

- **Reader** with contents, search inside the book, bookmarks, a position slider, and saved position for every book.
- **Book-style page:** the text sits on a paper sheet with indented paragraphs, justified text, hyphenation, a drop cap on each chapter start and a thin progress line. Tap the text to hide or show the bars.
- **Reading settings:** text size, serif or sans font, line spacing, page width, and Paper, Sepia, Dark or Black themes.
- **Library:** search by title, author, genre or format; filter by format; sort by recent, title, progress or rating.
- **Shelves:** Want to Read, Currently Reading, Read, Favorites, and your own custom shelves.
- **Reading goal** for the year, with a progress bar.
- **Year in review:** books finished, pages read, average rating, books per month, genres and formats.
- **Discover:** recommendations from a built-in catalog, based on the genres you finish and rate highly.
- **Appearance settings** (Soft Glass theme): light, dark or system; four accent colours (teal by default); full or calm motion.
- **Accounts:** sign up and sign in with email and password, email verification before the library opens, forgot password, change password, sign out.
- **Profile** (photo, name, headline, favourite genre, location, about you, completeness) and **Settings** (appearance, reading goal, security, backup and restore, delete library, delete account).
- **Two roles:** `panha.flynnman@gmail.com` is the administrator (verified email required); every other account is a normal member. The administrator gets an **Admin** page to enter the Firebase connection (`firebaseConfig`), publish it to all members, and see the member list.
- **Feedback:** a toast answers each action, and removing a book asks for confirmation first.

## Supported formats

| Format | Open in reader | Notes |
|---|---|---|
| EPUB | Yes | Cover, title and author are read on import. Contents, search, images. |
| MOBI, PRC, AZW | Yes | MOBI 6 with standard compression. |
| PDF | Yes | One page at a time. No text search. |
| DOCX | Yes | Converted to reflowable text. |
| HTML, TXT, Markdown | Yes | |
| CBZ | Yes | Comic pages. |
| AZW3 (KF8) | No | Convert to EPUB first (for example with Calibre). |
| DRM-protected files | No | |

Files in other formats can still be stored and tracked.

## Set up Firebase (once)

Project: `book-shelf-reader-2989c`.

1. **Authentication:** in the Firebase console open Authentication, choose Get started, and turn on the Email/Password provider.
2. **Database rules:** open Realtime Database, then Rules, paste the contents of `database.rules.json` and publish. The rules are what really restrict access: members reach only their own data, only the administrator reads the member list and writes `appConfig`.
3. **Web app config:** open Project settings, Your apps, add a Web app if there is none, and copy `firebaseConfig`.
4. **Open the app** and choose "Administrator: connection settings" on the sign-in screen. Enter the administrator email, paste the config (the fields fill in), and save.
5. **Create the administrator account** (`panha.flynnman@gmail.com`), open the verification email, then sign in. Go to Admin and press "Publish to all members" so other people's browsers connect without entering anything.

If you change the administrator email, change it in `src/config/app-config.js` and in `database.rules.json`.

Note: the Firebase API key is not a secret; security comes from the rules. The email check on the setup screen is a convenience, not protection.

## Run it

You need an internet connection: the reading libraries and the Firebase SDK (10.14.1, compat build) load from a CDN, and sign-in needs Firebase. See "Offline use" for the reading libraries.

```bash
npm start          # serves the folder with a local web server
# or
python3 -m http.server 8080
```

Then open the address it prints (for example http://localhost:8080).
Opening `index.html` directly from the file system also works in most browsers, but a local server is more reliable.

## Project structure

```
bookshelf-reader/
├── index.html                Page markup and script load order
├── src/
│   ├── main.js               Entry point: connect, sign-in state, start the app
│   ├── config/               app-config (admin email, database URL), constants
│   ├── core/                 App state, file storage (IndexedDB), cloud sync (Firebase)
│   ├── utils/                Small helpers
│   ├── modules/
│   │   ├── data/             Built-in book catalog
│   │   ├── ui/               Sidebar, library, stats, discover, book dialog, events, auth screens, account pages
│   │   └── reader/           Reader core, panel, controls, sanitiser, tour
│   │       └── formats/      epub, pdf, cbz, mobi
│   └── styles/
│       ├── app.css           App layout (uses theme variables)
│       └── reader.css        Reader overlay (Soft Glass chrome) and its reading themes
├── public/                   Files served as they are
│   ├── favicon.svg           Browser tab icon
│   └── apple-touch-icon.png  Home-screen icon
├── tests/                    Node test for the MOBI parser
├── scripts/                  Build and deploy helpers (empty for now)
├── docs/ARCHITECTURE.md      How the pieces fit together
├── database.rules.json       Realtime Database security rules (publish in the Firebase console)
├── soft-glass/               Soft Glass theme kit (CSS, JS, fonts, icons)
├── .env.example  .gitignore  package.json  README.md
```

See `docs/ARCHITECTURE.md` for the load order, data model and how to add a new book format.

## Where data is stored

| What | Where | Key |
|---|---|---|
| What | Where |
|---|---|
| Book list, progress, bookmarks | Realtime Database `users/<uid>/books`, plus a copy in localStorage `spine-books:<uid>` |
| Cover thumbnails | Realtime Database `users/<uid>/covers` |
| Yearly goal, reader settings, theme, accent, motion | Realtime Database `users/<uid>/prefs` (also localStorage on this device) |
| Profile | Realtime Database `profiles/<uid>` |
| Shared connection settings | Realtime Database `appConfig` (administrator writes, anyone reads) |
| Book files | IndexedDB `spine-files`, this browser only |
| Connection override | localStorage `bookshelf.firebaseConfig` (set on the setup screen or Admin page) |

The list syncs between devices. Book files do not: on another device a book shows "File is on another device" until you import the file there. Books saved in this browser before accounts existed are offered to the first account that signs in.

## Offline use

`index.html` loads these pinned libraries from cdnjs:

- JSZip 3.10.1 (EPUB, CBZ)
- pdf.js 3.11.174 (PDF), including its worker file
- mammoth 1.6.0 (DOCX)

To use the app offline, download them into a `vendor/` folder and change the three `<script>` tags in `index.html`. For pdf.js, also change `workerSrc` in `src/modules/reader/formats/pdf.js`.

## Tests

```bash
npm test
```

This builds a small MOBI file in memory and checks the parser, section split, internal links and decompression. It needs Node 18 or newer and has no dependencies.

## Theme and licences

The UI uses the Soft Glass theme in `soft-glass/`. Its fonts (Plus Jakarta Sans, JetBrains Mono, Noto Sans Khmer) are under the SIL Open Font License, and its icons (Font Awesome Free) have their own licence. The font notes are in `soft-glass/fonts/README.md` and the icon licence is in `soft-glass/vendor/fontawesome/`. Choose a licence for your own code before you share the project.

## Known limits

- Changes made while offline sync when the connection returns, but are lost if the page is closed before that.
- Email change and sign-in with Google are not included.

- No text selection or highlights in PDF and CBZ.
- No notes or text highlights yet.
- AZW3 (KF8) is not supported.
- Page numbers in EPUB and MOBI are shown as a percentage, because these books have no fixed pages.
