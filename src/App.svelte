<script lang="ts">
  import { onMount } from 'svelte';
  import Header from './components/Header.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import ChapterNav from './components/ChapterNav.svelte';
  import ChapterView from './components/ChapterView.svelte';
  import OptionsPanel from './components/OptionsPanel.svelte';
  import {
    books,
    currentBookId,
    currentChapter,
    bookData,
    editMode,
    showClassical,
    showArmenian,
    showEnglish,
    locale,
    undoLatest,
    redoLatest,
    applyBookOrderPreference,
  } from './lib/stores';
  import type { UILanguage } from './lib/types';
  import { fetchBooks, fetchBook } from './lib/api';

  let loading = $state(true);
  let error = $state<string | null>(null);

  function isEditableTarget(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select';
  }

  interface ScrollAnchor {
    contentIndex: string;
    relativeTop: number;
    fallbackScrollTop: number;
  }

  function chapterScrollContainer(): HTMLElement | null {
    return document.querySelector('.chapter-scroll');
  }

  function captureScrollAnchor(scroller: HTMLElement): ScrollAnchor | null {
    const scrollerRect = scroller.getBoundingClientRect();
    const rows = Array.from(
      scroller.querySelectorAll<HTMLElement>('[data-content-index]'),
    );
    if (rows.length === 0) return null;

    const top = scrollerRect.top + 8;
    const anchor =
      rows.find((row) => row.getBoundingClientRect().bottom > top) ?? rows[0];
    const contentIndex = anchor?.dataset.contentIndex;
    if (!anchor || !contentIndex) return null;

    return {
      contentIndex,
      relativeTop: anchor.getBoundingClientRect().top - scrollerRect.top,
      fallbackScrollTop: scroller.scrollTop,
    };
  }

  function restoreScrollAnchor(anchor: ScrollAnchor): void {
    const scroller = chapterScrollContainer();
    if (!scroller) return;
    const target = scroller.querySelector<HTMLElement>(
      `[data-content-index="${anchor.contentIndex}"]`,
    );
    if (!target) {
      scroller.scrollTop = anchor.fallbackScrollTop;
      return;
    }

    const scrollerTop = scroller.getBoundingClientRect().top;
    const targetTop = target.getBoundingClientRect().top - scrollerTop;
    scroller.scrollTop += targetTop - anchor.relativeTop;
  }

  function toggleEditModePreserveLocation(): void {
    const scroller = chapterScrollContainer();
    const anchor = scroller ? captureScrollAnchor(scroller) : null;
    editMode.update((v) => !v);
    if (!anchor) return;

    // Wait for the mode toggle render pass + layout recalculation, then realign.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => restoreScrollAnchor(anchor));
    });
  }

  function getColIndex(cell: Element): number {
    const parent = cell.parentElement;
    if (!parent) return -1;
    const cls = cell.matches('.verse-col') ? '.verse-col' : '.section-heading-text';
    let idx = 0;
    for (const child of parent.children) {
      if (child === cell) return idx;
      if (child.matches(cls)) idx++;
    }
    return -1;
  }

  function unblockColumns(): void {
    for (const el of document.querySelectorAll('.col-select-blocked')) {
      el.classList.remove('col-select-blocked');
    }
  }

  function onColumnMouseDown(event: MouseEvent): void {
    unblockColumns();

    const target = event.target as HTMLElement;
    const cell = target.closest('.verse-col, .section-heading-text');
    if (!cell) return;
    const colIndex = getColIndex(cell);
    if (colIndex === -1) return;
    const grid = cell.closest('.verse-grid');
    if (!grid) return;

    for (const el of grid.querySelectorAll('.verse-col, .section-heading-text')) {
      if (getColIndex(el) !== colIndex) {
        el.classList.add('col-select-blocked');
      }
    }
  }

  function activeColumnLang(): UILanguage {
    const langs: UILanguage[] = [];
    if ($showClassical) langs.push('classical');
    if ($showArmenian) langs.push('armenian');
    if ($showEnglish) langs.push('english');

    const blocked = document.querySelector('.verse-grid .col-select-blocked');
    if (!blocked) return langs[0] ?? 'english';

    const row = blocked.closest('.verse-row');
    if (!row) return langs[0] ?? 'english';
    const cols = Array.from(row.querySelectorAll<HTMLElement>(':scope > .verse-col'));
    const activeIdx = cols.findIndex((c) => !c.classList.contains('col-select-blocked'));
    return langs[activeIdx >= 0 ? activeIdx : 0] ?? 'english';
  }

  function extractVerseText(verseTextEl: Element): string {
    const clone = verseTextEl.cloneNode(true) as HTMLElement;
    for (const el of clone.querySelectorAll('.copy-verse-btn, .fn-sup')) {
      el.remove();
    }
    if (verseTextEl.classList.contains('poetry-text')) {
      const lines = clone.querySelectorAll('.poetry-line');
      if (lines.length > 0) {
        return Array.from(lines)
          .map((l) => (l.textContent ?? '').trim())
          .join('\n');
      }
    }
    return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  function onVerseCopy(event: ClipboardEvent): void {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;

    const range = sel.getRangeAt(0);
    const ancestor = range.commonAncestorContainer;
    const ancestorEl =
      ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement;
    if (!ancestorEl) return;

    const grid =
      ancestorEl.closest('.verse-grid') ??
      ancestorEl.querySelector('.verse-grid');
    if (!grid) return;

    const allRows = Array.from(grid.querySelectorAll('.verse-row'));
    const selectedRows = allRows.filter((row) => sel.containsNode(row, true));
    if (selectedRows.length === 0) return;

    const lang = activeColumnLang();
    const langIdx = [
      $showClassical ? 'classical' : null,
      $showArmenian ? 'armenian' : null,
      $showEnglish ? 'english' : null,
    ]
      .filter((l): l is string => l !== null)
      .indexOf(lang);
    const colIdx = langIdx >= 0 ? langIdx : 0;

    const verses: { num: number; text: string; isPoetry: boolean; hasIndent: boolean }[] = [];
    for (const row of selectedRows) {
      const cols = row.querySelectorAll(':scope > .verse-col');
      const col = cols[colIdx];
      if (!col) continue;

      const numEl = col.querySelector('.verse-number');
      const num = numEl ? parseInt(numEl.textContent ?? '0', 10) : 0;

      const textEl = col.querySelector('.verse-text');
      if (!textEl) continue;

      const text = extractVerseText(textEl);
      if (!text || text === '\u00A0') continue;

      verses.push({
        num,
        text,
        isPoetry: textEl.classList.contains('poetry-text'),
        hasIndent: textEl.classList.contains('first-line-indent'),
      });
    }
    if (verses.length === 0) return;

    const parts: string[] = [];
    for (let i = 0; i < verses.length; i++) {
      const v = verses[i];
      const needsNewline = i > 0 && (v.isPoetry || v.hasIndent);
      if (needsNewline) {
        parts.push('\n' + v.text);
      } else {
        parts.push(v.text);
      }
    }
    const body = parts.join(' ').replace(/ \n/g, '\n').trim();

    const bookName = $bookData?.name?.[lang] ?? $bookData?.name?.english ?? '';
    const chapter = $currentChapter;
    const first = verses[0].num;
    const last = verses[verses.length - 1].num;
    const verseRange = first === last ? `${first}` : `${first}-${last}`;
    const citation = bookName ? ` --${bookName} ${chapter}:${verseRange}` : '';

    const formatted = `\u201C${body}\u201D${citation}`;
    event.preventDefault();
    event.clipboardData?.setData('text/plain', formatted);
  }

  onMount(() => {
    const onKeydown = (event: KeyboardEvent): void => {
      if (!$editMode) return;
      if (isEditableTarget(event.target)) return;
      const usesUndoKey = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z';
      if (!usesUndoKey) return;
      event.preventDefault();
      if (event.shiftKey) {
        redoLatest();
      } else {
        undoLatest();
      }
    };

    window.addEventListener('keydown', onKeydown);
    document.addEventListener('mousedown', onColumnMouseDown);
    document.addEventListener('copy', onVerseCopy);

    void (async () => {
      try {
        const bookList = await fetchBooks();
        const orderedBooks = applyBookOrderPreference(bookList);
        books.set(orderedBooks);
        if (orderedBooks.length > 0) {
          currentBookId.set(orderedBooks[0].id);
        }
      } catch {
        error = $locale.failedLoadBooks;
      } finally {
        loading = false;
      }
    })();

    return () => {
      window.removeEventListener('keydown', onKeydown);
      document.removeEventListener('mousedown', onColumnMouseDown);
      document.removeEventListener('copy', onVerseCopy);
      unblockColumns();
    };
  });

  /* Load book data whenever selection changes */
  $effect(() => {
    const id = $currentBookId;
    if (!id) return;

    fetchBook(id)
      .then((data) => {
        bookData.set(data);
        if (data.chapters.length > 0) {
          currentChapter.set(data.chapters[0].number);
        }
      })
      .catch(() => {
        error = $locale.failedLoadBook;
      });
  });
</script>

<Header />
<div class="app-layout" class:edit-mode={$editMode}>
  <Sidebar />
  <main class="main-content">
    {#if loading}
      <div class="empty-state">{$locale.loading}</div>
    {:else if error}
      <div class="empty-state">{error}</div>
    {:else if $bookData}
      <ChapterView />
    {:else}
      <div class="empty-state">{$locale.selectBookToBegin}</div>
    {/if}
  </main>
  <ChapterNav />
</div>
<OptionsPanel />

<!-- Floating edit-mode toggle (pencil icon) -->
<button
  class="edit-fab"
  class:active={$editMode}
  title={$editMode ? $locale.editing : $locale.readOnly}
  onclick={toggleEditModePreserveLocation}
>
  <span class="material-symbols-outlined edit-fab-icon" aria-hidden="true">edit_square</span>
</button>
