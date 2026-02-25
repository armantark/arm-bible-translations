# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

Armenian Bible Translations Editor — a Svelte 5 SPA with a Vite dev server that serves both the frontend and a JSON file-backed REST API. No database, no auth, no Docker required.

### Running the dev server

```
bun run dev
```

Starts the Vite dev server on **http://localhost:5173**. This single process serves the Svelte frontend and the `/api/*` endpoints (defined as a Vite middleware plugin in `vite.config.ts`). See `memory-bank/techContext.md` for all available commands.

### Lint / type checking

```
bun run check
```

Runs `svelte-check`. Note: there are pre-existing type errors in `vite.config.ts` (missing `@types/node`) — these do not affect the build or runtime.

### Build

```
bun run build
```

Produces a production build in `dist/`.

### Git commit discipline

Code and translation data (`data/*.json`) must **always** be committed separately. Never use `git add .` or `git add -A`. See `.cursor/rules/git-commit-discipline.mdc` for full rules.

### Data files

All book data lives in `data/*.json`. These are the translation source of truth and are read/written by the API at runtime. Do not commit changes to these files in code commits.

### Gotchas

- Bun must be installed (`curl -fsSL https://bun.sh/install | bash`) and on `$PATH` before running any commands. The update script handles `bun install` but assumes Bun is already available.
- The project has no automated test suite — validation is done via `bun run check` (type checking) and manual testing in the browser.
- `:global()` CSS is invalid outside Svelte `<style>` blocks. In `app.css`, use plain descendant selectors instead.
