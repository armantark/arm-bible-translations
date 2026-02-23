import type { LocaleStrings } from './types';

export const CLASSICAL_LOCALE: LocaleStrings = {
  languageCodeLabel: 'ԳՐ',
  appTitle: 'Հայերէն Աստուածաշունչի Թարգմանութիւնք',
  brandCode: 'ԱՐՄ',

  loading: 'Ի բեռնիլ...',
  selectBookToBegin: 'Ընտրեա՛ զգիրք մի ի սկսել',
  failedLoadBooks: 'Ոչ կարացաք բեռնուլ զգիրքս',
  failedLoadBook: 'Ոչ կարացաք բեռնուլ զգիրքն',

  books: 'Գիրք',
  searchPlaceholder: 'Որոնեա՛...',
  noBooksLoaded: 'Չգոյ գիրք',
  displayLanguage: 'Տեսողութիւն',

  optionsTitle: 'Կարգաւորութիւնք',
  optionsSubtitle: 'Կարգաւորեա՛ զձեւս ընթերցանութեան եւ ծանօթագրութեանց:',
  close: 'Փակեա՛',
  footnoteMode: 'Կերպ նշանակի ծանօթագրութեան',
  footnoteModeTooltip: 'Յուշումն (լռելեայն)',
  footnoteModeSuperscript: 'Վերին թիւք',
  footnoteModeTooltipHelp: 'Յուշումն պահէ զբնագիրն մաքուր յընթերցանութեան:',
  armenianCopyFormatHeader: 'Armenian copying format', // TODO: translate
  armenianCitationNumerals: 'Use Armenian chapter numerals in citation', // TODO: translate
  armenianCitationNumeralsHelp: 'When enabled, Armenian citations use Armenian chapter numerals.', // TODO: translate
  armenianQuoteStyleLabel: 'Quotation mark style', // TODO: translate
  armenianQuoteStyleGuillemets: '\u00AB\u2026\u2039\u2026\u203A\u2026\u00BB', // TODO: translate
  armenianQuoteStyleSmartQuotes: '\u201C\u2026\u00AB\u2026\u00BB\u2026\u201D', // TODO: translate

  chapter: 'Գլուխ',
  chapters: 'Գլուխք',
  previousChapter: 'Previous chapter', // TODO: translate
  nextChapter: 'Next chapter', // TODO: translate

  columnClassical: 'Գրաբար',
  columnArmenian: 'Աշխարհաբար',
  columnEnglish: 'Անգղիերէն',

  toggleClassical: 'Գրաբար',
  toggleArmenian: 'Աշխ.',
  toggleEnglish: 'Անգղ.',

  editing: 'Խմբագրութիւն',
  readOnly: 'Ընթերցանութիւն միայն',
  save: 'Պահպանեա՛',
  saving: 'Ի պահպանել...',
  saved: 'Պահպանեալ',
  error: 'Սխալ',
  unsaved: 'Անպահ',
  autoSaveOn: 'Ինքնապահպանութիւն միացեալ',

  addHeading: '+ Վերնագիր',
  addVerse: '+ Համար',
  addChapter: '+ Գլուխ',
  addBook: '+ Գիրք',
  deleteHeading: 'Ջնջեա՛ զվերնագիրն',
  deleteVerse: 'Ջնջեա՛ զհամարն',
  deleteChapter: 'Ջնջեա՛ զգլուխն',
  deleteBook: 'Ջնջեա՛ զգիրքն',
  dragToReorder: 'Քարշեա՛ ի վերադասաւորել',
  undo: 'Յետ դարձ',
  redo: 'Վերստին',

  clickToEdit: '(Սեղմեա՛ ի խմբագրել)',
  addFootnote: '+ Ծանօթագրութիւն',
  deleteFootnote: 'Ջնջեա՛ զծանօթագրութիւնն',
  anchorWord: 'Բառ',
  pickWord: 'Ընտրեա՛ զբառ',
  cancelPick: 'Չեղարկել',
  clickWordToAttach: 'Սեղմեա՛ ի վերայ բառի յայսմ սիւնակի՝ ի կապել զծանօթագրութիւնն:',

  poetryMode: 'Տաղաչափութիւն',
  poetryOn: 'Եդ զտաղաչափութիւն',
  poetryOff: 'Լոյծ զտաղաչափութիւն',
  firstLineIndent: 'First-line indent', // TODO: translate
  increaseIndent: 'Increase indent', // TODO: translate
  decreaseIndent: 'Decrease indent', // TODO: translate
  resetIndent: 'Reset indent', // TODO: translate
  indentUnavailableInPoetry: 'First-line indent is only for non-poetry verses', // TODO: translate

  confirmDeleteNonEmpty: 'Այս բաժին ունի զբնագիր: Վստա՞հ ես զի կամիս ջնջել:',
  confirmDeleteChapter: 'Վստա՞հ ես զի կամիս ջնջել զգլուխս զայս եւ զամենայն բովանդակութիւն նորա:',
  confirmDeleteBook: 'Վստա՞հ ես զի կամիս ջնջել զբովանդակ գիրքս զայս: Այս ոչ եւս դառնայ:',
  editBookName: 'Խմբագրեա՛ զանուն գրոցն',

  languageEnglish: 'Անգղիերէն',
  languageArmenian: 'Հայերէն',
  languageClassical: 'Գրաբար',
};
