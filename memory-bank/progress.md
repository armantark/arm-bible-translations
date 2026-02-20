# Progress

## Completed
- Manual non-poetry indent editing implemented:
  - Added per-verse first-line indent controls in edit mode (decrease/reset/increase).
  - Controls update `VerseItem.firstLineIndent` directly through store mutation helpers.
  - Poetry verses intentionally disable indent controls to avoid conflicting indentation models.
- Edit-mode toggle location preservation implemented:
  - Toggle now captures a top-visible content anchor (`data-content-index`) and restores relative scroll offset after re-render.
  - This keeps users at the same reading/edit location when switching between view/edit despite layout differences.
- Edit affordance + scrollbar clearance polish completed:
  - Empty verse cells show `(CLICK TO EDIT)` placeholder in edit mode.
  - Verse text blocks show gray dashed bounding box at rest, gold on hover in edit mode.
  - Fixed all `:global()` CSS selectors in `app.css` (were silently ignored by browsers outside Svelte `<style>` blocks).
  - `padding-right: 14px` added to `.chapter-scroll` unconditionally for scrollbar clearance in both modes.
  - Edit-mode-only inner padding and footnote bottom margin added to verse cells.
- Memory bank initialized per cline-memory-bank rule.
- Feature branch `feature/docx-bilingual-site` created.
- Bun installed (v1.3.9).
- Project scaffolded: package.json, tsconfig, Vite config, Svelte config.
- One-time DOCX import script created and run successfully:
  - Genesis (10 chapters, 235 verses)
  - Prayer of King Manasseh (1 chapter, 18 verses)
  - Second Esdras (3 chapters, 50 verses)
  - Psalms (14 selected psalms, 162 verses)
  - Wisdom of Solomon (2 chapters, 4 verses)
- Full Svelte 5 + TypeScript frontend built:
  - Dark theme with Armenian font support
  - Book sidebar with search
  - Chapter navigation
  - Side-by-side verse display (Armenian + English)
  - Click-to-edit with auto-save
  - Column visibility toggles (Armenian/English/Classical)
- Production Bun server created.
- `svelte-check` passes with 0 errors, Vite build succeeds.
- Next-session fix pack implemented and verified:
  - Reorder mutation/undo reliability improved (`applyBookMutation` snapshot path + robust DnD index resolution).
  - Per-verse poetry toggle moved away from drag handle conflict; section poetry toggle made inline and usable.
  - Sidebar footer overflow resolved for gear + display-language controls.
  - Floating edit FAB now uses Material Symbols `edit_square` icon (consistent across both modes, yellow when active).
  - Poetry rendering updated to clause-based line splitting with hanging indent CSS and left-aligned poetry text.
  - DOCX importer now captures paragraph indentation metadata and stores per-verse `indentLevel` when present.
  - `python3 scripts/import_docx.py` re-run; `data/*.json` regenerated with imported indent metadata.
  - Column header scroll bleed-through resolved by restructuring layout (headers fixed outside scroll area; only verse grid scrolls).
- DOCX first-line indentation pipeline completed:
  - Importer now captures first-line/hanging paragraph indentation (`firstLineIndent`) in addition to paragraph indent level.
  - Non-poetry verse rendering now applies imported `firstLineIndent` as CSS first-line indent.
  - Data regenerated; `firstLineIndent` present across imported books where DOCX metadata exists.
- Root `README.md` added with setup/install instructions, command reference, architecture summary, API routes, data model example, and workflow guidance.
- Added root `LICENSE` with split licensing:
  - MIT for code
  - CC0 1.0 for translation/content data and documentation contributions
- Updated `README.md` with non-binding attribution request and explicit license/scope notes.
- Added README screenshots (`docs/screenshots/editor-overview.png`, `docs/screenshots/chapter-view.png`, `docs/screenshots/edit-mode.png`) and linked them in a new Screenshots section.
- Copy verse button added (bottom-right of each verse cell, formats as `"text" --Book Ch:V`).
- Double-space rendering fix (whitespace segments now render as bare text nodes).
- Tooltip underline trailing-space fix (tightened word span content, `white-space: normal`).
- Empty tooltip bubble fix (`title={undefined}` instead of `title=""`).
- Empty verse-row-tools bubble fix (conditionally rendered).
- Poetry alternation confirmed as global line index (no couplet reset).

## Remaining
- **Search** — search by word and search by verse across all books.
- **Production edit lockdown** — env-var flag (`VITE_EDIT_ENABLED`) to disable edit mode UI and close all write API endpoints for public deployment; local dev retains full editing.
- End-to-end editing test in browser (browser MCP not connected for automated test).
- Locale placeholder translations remain in non-English locale files (poetry strings at minimum).
- Genesis Chapter 10 has empty content (placeholder in source DOCX).
- Isaiah content merged into Wisdom of Solomon (DOCX structural mismatch).
- Export-to-DOCX feature for print workflow.

## Future (post-stabilization, pre-public-launch)
- **SvelteKit migration** — move from plain Svelte SPA to SvelteKit for:
  - Deep-linkable routes with translation in the path (e.g. `/ashkharhapar/genesis/1`, `/english/genesis/1/1`)
  - Single-verse pages for easy sharing
  - Scroll-to-verse on page load when URL targets a specific verse
  - Open Graph metadata per route for rich link previews (Discord, Facebook, iMessage, etc.)
  - SSR for link preview crawlers and faster first-paint (SEO is nice-to-have, not primary)
- **Multi-translation hosting** (maybe) — if the site becomes a community hub for many Bible translations, evaluate adding a lightweight database. Deferred until/unless scope grows beyond single-translation JSON files.

## Known Issues
- IDE linter shows Svelte 5 rune warnings (`$state`, `$props`, etc.) — these are false positives; `svelte-check` passes cleanly.
- Book count mismatch between Armenian (5) and English (6) DOCX files — Isaiah missing from Armenian side.
