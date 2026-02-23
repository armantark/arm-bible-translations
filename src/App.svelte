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
    citationArmenianChapterNumerals,
    armenianCopyQuoteStyle,
    locale,
    undoLatest,
    redoLatest,
    applyBookOrderPreference,
    consumeRequestedChapterOnBookSwitch,
  } from './lib/stores';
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

  type ColumnLanguage = 'classical' | 'armenian' | 'english';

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

  function visibleColumnLanguages(): ColumnLanguage[] {
    const langs: ColumnLanguage[] = [];
    if ($showClassical) langs.push('classical');
    if ($showArmenian) langs.push('armenian');
    if ($showEnglish) langs.push('english');
    return langs;
  }

  function nearestColumnCell(node: Node | null): Element | null {
    if (!node) return null;
    const element = node instanceof HTMLElement ? node : node.parentElement;
    if (!element) return null;
    return element.closest('.verse-col, .section-heading-text');
  }

  function selectedColumnIndex(range: Range, grid: Element): number {
    const startCell = nearestColumnCell(range.startContainer);
    if (startCell && grid.contains(startCell)) {
      const idx = getColIndex(startCell);
      if (idx >= 0) return idx;
    }

    const endCell = nearestColumnCell(range.endContainer);
    if (endCell && grid.contains(endCell)) {
      const idx = getColIndex(endCell);
      if (idx >= 0) return idx;
    }

    const blocked = grid.querySelector('.col-select-blocked');
    if (blocked) {
      const row = blocked.closest('.verse-row');
      if (row) {
        const cols = Array.from(row.querySelectorAll<HTMLElement>(':scope > .verse-col'));
        const activeIdx = cols.findIndex((c) => !c.classList.contains('col-select-blocked'));
        if (activeIdx >= 0) return activeIdx;
      }
    }

    return 0;
  }

  function rangeIntersectsNode(range: Range, node: Node): boolean {
    try {
      return range.intersectsNode(node);
    } catch {
      return false;
    }
  }

  function intersectionFragment(range: Range, element: Element): DocumentFragment | null {
    if (!rangeIntersectsNode(range, element)) return null;
    const elementRange = document.createRange();
    elementRange.selectNodeContents(element);

    const overlap = elementRange.cloneRange();
    if (range.compareBoundaryPoints(Range.START_TO_START, elementRange) > 0) {
      overlap.setStart(range.startContainer, range.startOffset);
    }
    if (range.compareBoundaryPoints(Range.END_TO_END, elementRange) < 0) {
      overlap.setEnd(range.endContainer, range.endOffset);
    }
    return overlap.cloneContents();
  }

  function cleanupCopiedFragment(fragment: DocumentFragment): void {
    for (const el of fragment.querySelectorAll(
      '.copy-verse-btn, .fn-sup, .verse-number, .cell-footnotes, .verse-row-tools, .indent-controls',
    )) {
      el.remove();
    }
  }

  function fragmentToPlainText(
    fragment: DocumentFragment,
    preservePoetry: boolean,
  ): string {
    cleanupCopiedFragment(fragment);
    if (preservePoetry) {
      const poetryLines = fragment.querySelectorAll('.poetry-line');
      if (poetryLines.length > 0) {
        return Array.from(poetryLines)
          .map((line) => (line.textContent ?? '').trim())
          .filter((line) => line.length > 0)
          .join('\n')
          .trim();
      }
    }
    return (fragment.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  interface CopiedBlock {
    kind: 'heading' | 'verse';
    text: string;
    verseNumber?: number;
    isPoetry?: boolean;
    hasIndent?: boolean;
  }

  function collectSelectedBlocks(
    range: Range,
    grid: Element,
    columnIdx: number,
  ): CopiedBlock[] {
    const blocks: CopiedBlock[] = [];
    const rows = Array.from(grid.querySelectorAll<HTMLElement>('.section-heading-row, .verse-row'));
    for (const row of rows) {
      if (!rangeIntersectsNode(range, row)) continue;

      if (row.classList.contains('section-heading-row')) {
        const cells = row.querySelectorAll<HTMLElement>(':scope > .section-heading-text');
        const cell = cells[columnIdx];
        if (!cell || !rangeIntersectsNode(range, cell)) continue;
        const frag = intersectionFragment(range, cell);
        if (!frag) continue;
        const text = fragmentToPlainText(frag, false);
        if (!text) continue;
        blocks.push({ kind: 'heading', text });
        continue;
      }

      const cols = row.querySelectorAll<HTMLElement>(':scope > .verse-col');
      const col = cols[columnIdx];
      if (!col || !rangeIntersectsNode(range, col)) continue;
      const textEl = col.querySelector<HTMLElement>('.verse-text');
      if (!textEl || !rangeIntersectsNode(range, textEl)) continue;
      const frag = intersectionFragment(range, textEl);
      if (!frag) continue;
      const text = fragmentToPlainText(frag, textEl.classList.contains('poetry-text'));
      if (!text) continue;

      const numEl = col.querySelector('.verse-number');
      const verseNumber = Number.parseInt(numEl?.textContent ?? '0', 10);
      blocks.push({
        kind: 'verse',
        text,
        verseNumber: Number.isFinite(verseNumber) ? verseNumber : undefined,
        isPoetry: textEl.classList.contains('poetry-text'),
        hasIndent: textEl.classList.contains('first-line-indent'),
      });
    }
    return blocks;
  }

  function joinCopiedBlocks(blocks: CopiedBlock[]): string {
    if (blocks.length === 0) return '';
    let out = blocks[0]?.text ?? '';
    for (let i = 1; i < blocks.length; i += 1) {
      const prev = blocks[i - 1];
      const curr = blocks[i];
      const useNewline =
        curr?.kind === 'heading' ||
        prev?.kind === 'heading' ||
        (curr?.kind === 'verse' && (curr.isPoetry || curr.hasIndent));
      out += useNewline ? `\n${curr?.text ?? ''}` : ` ${curr?.text ?? ''}`;
    }
    return out
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function toArmenianNumeral(value: number): string {
    const n = Math.trunc(value);
    if (!Number.isFinite(n) || n <= 0) return `${value}`;
    const units: Array<{ value: number; symbol: string }> = [
      { value: 9000, symbol: 'Ք' },
      { value: 8000, symbol: 'Փ' },
      { value: 7000, symbol: 'Ւ' },
      { value: 6000, symbol: 'Ց' },
      { value: 5000, symbol: 'Ր' },
      { value: 4000, symbol: 'Տ' },
      { value: 3000, symbol: 'Վ' },
      { value: 2000, symbol: 'Ս' },
      { value: 1000, symbol: 'Ռ' },
      { value: 900, symbol: 'Ջ' },
      { value: 800, symbol: 'Պ' },
      { value: 700, symbol: 'Չ' },
      { value: 600, symbol: 'Ո' },
      { value: 500, symbol: 'Շ' },
      { value: 400, symbol: 'Ն' },
      { value: 300, symbol: 'Յ' },
      { value: 200, symbol: 'Մ' },
      { value: 100, symbol: 'Ճ' },
      { value: 90, symbol: 'Ղ' },
      { value: 80, symbol: 'Ձ' },
      { value: 70, symbol: 'Հ' },
      { value: 60, symbol: 'Կ' },
      { value: 50, symbol: 'Ծ' },
      { value: 40, symbol: 'Խ' },
      { value: 30, symbol: 'Լ' },
      { value: 20, symbol: 'Ի' },
      { value: 10, symbol: 'Ժ' },
      { value: 9, symbol: 'Թ' },
      { value: 8, symbol: 'Ը' },
      { value: 7, symbol: 'Է' },
      { value: 6, symbol: 'Զ' },
      { value: 5, symbol: 'Ե' },
      { value: 4, symbol: 'Դ' },
      { value: 3, symbol: 'Գ' },
      { value: 2, symbol: 'Բ' },
      { value: 1, symbol: 'Ա' },
    ];

    let remaining = n;
    let out = '';
    for (const unit of units) {
      while (remaining >= unit.value) {
        out += unit.symbol;
        remaining -= unit.value;
      }
      if (remaining === 0) break;
    }
    return out || `${value}`;
  }

  function formatCopiedQuotes(body: string, lang: ColumnLanguage): string {
    if (lang === 'english') {
      const inner = body
        .replace(/\u201C/g, '\u2018')
        .replace(/\u201D/g, '\u2019')
        .replace(/"/g, "'");
      return `\u201C${inner}\u201D`;
    }

    if (lang === 'armenian' || lang === 'classical') {
      if ($armenianCopyQuoteStyle === 'guillemets') {
        const inner = body
          .replace(/\u00AB/g, '\u2039')
          .replace(/\u00BB/g, '\u203A');
        return `\u00AB${inner}\u00BB`;
      }
      return `\u201C${body}\u201D`;
    }

    return `\u201C${body}\u201D`;
  }

  function formatCitation(
    lang: ColumnLanguage,
    firstVerse: number,
    lastVerse: number,
  ): string {
    const bookName = $bookData?.name?.[lang] ?? $bookData?.name?.english ?? '';
    if (!bookName) return '';
    const verseRange = firstVerse === lastVerse ? `${firstVerse}` : `${firstVerse}-${lastVerse}`;

    if (lang === 'armenian' && $citationArmenianChapterNumerals) {
      const chapterLabel = `${toArmenianNumeral($currentChapter)}.`;
      return ` --${bookName} ${chapterLabel} ${verseRange}`;
    }
    return ` --${bookName} ${$currentChapter}:${verseRange}`;
  }

  function onVerseCopy(event: ClipboardEvent): void {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;

    const range = selection.getRangeAt(0);
    const ancestor = range.commonAncestorContainer;
    const ancestorEl = ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement;
    if (!ancestorEl) return;

    const grid = ancestorEl.closest('.verse-grid') ?? ancestorEl.querySelector('.verse-grid');
    if (!grid) return;

    const visibleLangs = visibleColumnLanguages();
    if (visibleLangs.length === 0) return;
    const columnIdx = Math.max(0, selectedColumnIndex(range, grid));
    const lang = visibleLangs[Math.min(columnIdx, visibleLangs.length - 1)] ?? 'english';

    const blocks = collectSelectedBlocks(range, grid, columnIdx);
    if (blocks.length === 0) return;

    const rawBody = joinCopiedBlocks(blocks);
    if (!rawBody) return;

    const verseNumbers = blocks
      .filter((block): block is CopiedBlock & { verseNumber: number } =>
        block.kind === 'verse' && typeof block.verseNumber === 'number' && block.verseNumber > 0,
      )
      .map((block) => block.verseNumber);

    const citation =
      verseNumbers.length > 0
        ? formatCitation(lang, verseNumbers[0]!, verseNumbers[verseNumbers.length - 1]!)
        : '';

    const formatted = formatCopiedQuotes(rawBody, lang);

    event.preventDefault();
    event.clipboardData?.setData('text/plain', `${formatted}${citation}`);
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
    const requestedChapter = consumeRequestedChapterOnBookSwitch();

    fetchBook(id)
      .then((data) => {
        bookData.set(data);
        if (data.chapters.length > 0) {
          const requestedExists =
            requestedChapter !== null &&
            data.chapters.some((chapter) => chapter.number === requestedChapter);
          currentChapter.set(
            requestedExists ? requestedChapter : data.chapters[0].number,
          );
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
