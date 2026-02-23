# Tech Context

## Stack
- **Runtime:** Bun 1.3.9
- **Framework:** Svelte 5 (with runes: `$state`, `$derived`, `$effect`, `$props`)
- **Language:** TypeScript 5.9 (strict mode)
- **Build:** Vite 6.4
- **Package Manager:** Bun
- **DnD Library:** `@dnd-kit-svelte/svelte`
- **Fonts:** Google Fonts (Noto Serif Armenian, Noto Serif, Inter)

## Project Structure
```
├── data/              # JSON book files (source of truth)
├── scripts/
│   └── import_docx.py # One-time DOCX→JSON importer (Python 3, stdlib)
├── src/
│   ├── main.ts        # Entry point
│   ├── App.svelte     # Root component
│   ├── app.css        # Global dark theme styles
│   ├── lib/
│   │   ├── types.ts   # BookData, Chapter, Verse, etc.
│   │   ├── api.ts     # fetch helpers with retry
│   │   ├── stores.ts  # Svelte stores, auto-save, mutations, options, undo wiring
│   │   ├── undoStack.ts # Snapshot history (undo/redo)
│   │   └── locales/   # Centralized UI localization files (EN/HY/GR)
│   └── components/    # UI components
├── server.ts          # Production Bun server
├── vite.config.ts     # Vite + Svelte + API plugin
├── index.html         # HTML shell
└── memory-bank/       # Project documentation
```

## Commands
- `bun run dev`    — Start Vite dev server (http://localhost:5173)
- `bun run build`  — Production build to `dist/`
- `bun run serve`  — Production Bun server (http://localhost:3000)
- `bun run check`  — Run svelte-check for type errors
- `bun run import` — One-time DOCX import (python3)

## Branching & Commit Strategy

All work happens on **`main`** unless a feature branch is needed for multi-session engineering tasks.

- **`main`** — the perpetual integration branch. Code changes AND translation data changes both live here, but are **always committed separately** (see commit discipline below).

- **Feature branches** (e.g. `feature/search`, `feature/export-docx`) — scoped development branches for discrete, potentially multi-session engineering tasks. They diverge from `main`, accumulate commits for the duration of their feature, and are merged back to `main` via PR upon completion.

### Commit discipline (enforced by `.cursor/rules/git-commit-discipline.mdc`)

- **Code commits**: stage only `src/`, `memory-bank/`, config files, etc. — never `data/*.json`. Always use explicit `git add <files>`, never `git add .` or `git add -A`.
- **Translation commits**: stage only `data/*.json`, only when the user explicitly requests it. Use clear commit messages (e.g. "Update Genesis translation progress").
- This keeps `git log data/genesis.json` as a clean translation-only history that can be rolled back independently from code changes.

## Constraints
- Must preserve Unicode Armenian text faithfully.
- No heavy frameworks beyond Svelte (SvelteKit planned for future, see below).
- Local-first: all data persists to filesystem JSON files.
- Editing model: local-only via git contributors. No multi-user editing, no auth system, no database for editing.
- IDE linter shows Svelte 5 rune warnings; `svelte-check` passes cleanly.
- All user-facing copy must come from locale files; avoid hardcoded UI strings.
- **`:global()` is not valid CSS outside Svelte `<style>` blocks.** All edit-mode selectors in `app.css` must use plain `.edit-mode` descendant combinators, not `:global(.edit-mode)`, which browsers silently discard.

## Planned Migration: SvelteKit (future, not yet started)
When ready for public deployment, the app will migrate from plain Svelte SPA to **SvelteKit** to gain:
- File-based routing with deep-linkable URLs per book/chapter/verse
- SSR for social media link previews (Open Graph metadata) and faster first-paint
- Single-verse shareable pages
- Possible future: API routes for a lightweight database if multi-translation hosting becomes needed
- The Svelte component code, stores, and data model carry over with minimal changes; the migration is primarily structural (adding `+page.svelte` route files and `+page.server.ts` load functions).

## Interaction/State Patterns
- All book-content mutations route through `stores.ts` helpers so undo snapshots and autosave stay consistent.
- Undo stack is snapshot-based (`structuredClone`), capped at 50 history entries.
- Global undo/redo shortcuts are handled in `App.svelte` and ignored while typing in inputs/textareas/selects.
- Sortable UI uses `SortableItem.svelte` with `useSortable` from `@dnd-kit-svelte/svelte`.
- Sidebar book ordering preference is persisted in `localStorage` under `armenian-bible-book-order`.
- Edit-mode toggles in `App.svelte` preserve reading position using a captured `data-content-index` anchor + relative offset restoration after layout updates.
- Cross-book chapter navigation uses a requested-chapter handoff (`requestChapterOnBookSwitch` / `consumeRequestedChapterOnBookSwitch`) so async book loads can land on a non-default chapter when flipping across book boundaries.

## Data Notes
- Footnotes are per-language and per-word:
  - `VerseFootnotes = { armenian: WordFootnote[], english: WordFootnote[], classical: WordFootnote[] }`
  - `WordFootnote = { id: string, text: string, anchorWord: number }`
- Import script (`scripts/import_docx.py`) preserves inline footnote positions and maps them to `anchorWord`.
- `_anchor_word_from_offset` now uses `text[:offset].rstrip().split()` semantics to avoid whitespace off-by-one anchors.
- Import script now reads DOCX paragraph indentation metadata (`w:pPr/w:ind`) and stores:
  - optional `indentLevel` for poetry indentation overrides
  - optional `firstLineIndent` (em) derived from `firstLine` / `hanging` (`*Chars` preferred when available)
- UI applies `firstLineIndent` to non-poetry verses using CSS `text-indent`.

## API Notes
- `GET /api/books` returns summaries from `data/*.json`.
- `GET /api/books/:id` reads a book JSON file.
- `PUT /api/books/:id` overwrites a book JSON file.
- `POST /api/books` creates a new book JSON file (validated `id`, conflict-safe).
