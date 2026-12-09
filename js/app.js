/**
 * ============================================================================
 * app.js — Controlador principal de la interfaz de Taller de Poesía
 * ============================================================================
 * Conecta los eventos del editor, los selectores de estrofa/rima, las casillas
 * de licencias métricas (sinalefa, hiato, diéresis, sinéresis, acento final),
 * la escansión en vivo, el diccionario de rimas por temática, el enlace a
 * Goodrae, el botón de copiar poema y el selector de tema claro/oscuro.
 * ============================================================================
 */
(function () {
  'use strict';

  const Metrics = window.PoeticaMetrics;
  const Stanzas = window.PoeticaStanzas;
  const Rhyme = window.PoeticaRhyme;
  const Wikisource = window.PoeticaWikisource;
  const HISTORICAL_PAGE_SIZE = 28;

  /** Referencias cacheadas a los elementos del DOM. */
  const els = {
    workspace: document.getElementById('main-workspace'),
    modeTabs: document.querySelectorAll('.mode-tab'),
    stanzaSelect: document.getElementById('stanza-select'),
    rhymeSelect: document.getElementById('rhyme-select'),
    authorPeriodSelect: document.getElementById('author-period-select'),
    authorSelect: document.getElementById('author-select'),
    authorWorkSelect: document.getElementById('author-work-select'),
    authorSectionGroup: document.getElementById('author-section-group'),
    authorSectionLabel: document.getElementById('author-section-label'),
    authorSectionSelect: document.getElementById('author-section-select'),
    authorCatalogStatus: document.getElementById('author-catalog-status'),
    authorWorksStatus: document.getElementById('author-works-status'),
    authorDetails: document.getElementById('author-details'),
    workSource: document.getElementById('work-source'),
    workSourceLink: document.getElementById('work-source-link'),
    optSinalefa: document.getElementById('opt-sinalefa'),
    optHiato: document.getElementById('opt-hiato'),
    optDieresis: document.getElementById('opt-dieresis'),
    optSineresis: document.getElementById('opt-sineresis'),
    optFinalAccent: document.getElementById('opt-final-accent'),
    poemTitle: document.getElementById('poem-title'),
    poemInput: document.getElementById('poem-input'),
    poemPagination: document.getElementById('poem-pagination'),
    poemPreviousPage: document.getElementById('poem-previous-page'),
    poemNextPage: document.getElementById('poem-next-page'),
    poemPageStatus: document.getElementById('poem-page-status'),
    canonStatus: document.getElementById('canon-status'),
    verseSummary: document.getElementById('verse-summary'),
    scansionList: document.getElementById('scansion-list'),
    guideTitle: document.getElementById('guide-title'),
    guideScheme: document.getElementById('guide-scheme'),
    guideDescription: document.getElementById('guide-description'),
    guideSpecs: document.getElementById('guide-specs'),
    goodraeLink: document.getElementById('goodrae-link'),
    rhymeModeLabel: document.getElementById('rhyme-mode-label'),
    rhymeWordInput: document.getElementById('rhyme-word-input'),
    rhymeEndingPill: document.getElementById('rhyme-ending-pill'),
    rhymeContextHint: document.getElementById('rhyme-context-hint'),
    topicInput: document.getElementById('topic-input'),
    topicChips: document.querySelectorAll('.topic-chip'),
    btnSearchRhymes: document.getElementById('btn-search-rhymes'),
    rhymeStatus: document.getElementById('rhyme-status'),
    rhymeResults: document.getElementById('rhyme-results'),
    btnSample: document.getElementById('btn-sample'),
    btnClear: document.getElementById('btn-clear'),
    btnCopy: document.getElementById('btn-copy'),
    copyLabel: document.getElementById('copy-label'),
    btnTheme: document.getElementById('btn-theme')
  };

  let selectedVerseIdx = null;
  let lastAutoTargetWord = '';
  let rhymeDebounceTimer = null;
  let authorCatalog = [];
  let authorWorksRequest = 0;
  let selectedWorkRequest = 0;
  let activeMode = 'historical';
  let modeStates = { historical: null, creation: null };
  let rhymeSearchRequest = 0;

  async function loadAuthorCatalog() {
    try {
      const response = await fetch('data/authors.json');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const catalog = await response.json();
      if (!Array.isArray(catalog.poetas) || catalog.poetas.length === 0) {
        throw new Error('El archivo no contiene autores.');
      }
      authorCatalog = catalog.poetas;

      const periods = [...new Set(authorCatalog.map((author) => author.periodo))]
        .filter(Boolean);
      periods.forEach((period) => {
        const option = document.createElement('option');
        option.value = period;
        option.textContent = period;
        els.authorPeriodSelect.appendChild(option);
      });

      updateAuthorOptions();
      els.authorCatalogStatus.textContent =
        `${authorCatalog.length} autores · ${periods.length} periodos.`;
      els.authorPeriodSelect.addEventListener('change', updateAuthorOptions);
      els.authorSelect.addEventListener('change', loadSelectedAuthorWorks);
      els.authorWorkSelect.addEventListener('change', loadSelectedWork);
      els.authorSectionSelect.addEventListener('change', loadSelectedSection);
    } catch (error) {
      els.authorCatalogStatus.textContent =
        `No se pudo cargar el catálogo de autores: ${error.message}`;
      els.authorPeriodSelect.disabled = true;
      els.authorSelect.disabled = true;
    }
  }

  function updateAuthorOptions() {
    const selectedPeriod = els.authorPeriodSelect.value;
    const previousAuthorId = els.authorSelect.value;
    const filteredAuthors = authorCatalog.filter(
      (author) => !selectedPeriod || author.periodo === selectedPeriod
    );

    els.authorSelect.replaceChildren();
    const allOption = document.createElement('option');
    allOption.value = '';
    allOption.textContent = 'Todos los autores';
    els.authorSelect.appendChild(allOption);

    filteredAuthors.forEach((author) => {
      const option = document.createElement('option');
      option.value = String(author.id);
      option.textContent = author.nombre;
      els.authorSelect.appendChild(option);
    });

    els.authorSelect.disabled = false;
    els.authorSelect.value = filteredAuthors.some(
      (author) => String(author.id) === previousAuthorId
    ) ? previousAuthorId : '';
    loadSelectedAuthorWorks();
  }

  function setEmptyWorkOption(label) {
    els.authorWorkSelect.replaceChildren();
    const option = document.createElement('option');
    option.value = '';
    option.textContent = label;
    els.authorWorkSelect.appendChild(option);
  }

  async function loadSelectedAuthorWorks() {
    const requestId = ++authorWorksRequest;
    selectedWorkRequest++;
    els.workSource.hidden = true;
    const author = authorCatalog.find(
      (entry) => String(entry.id) === els.authorSelect.value
    );

    if (!author) {
      const selectedPeriod = els.authorPeriodSelect.value;
      els.authorDetails.textContent = selectedPeriod
        ? `Periodo seleccionado: ${selectedPeriod}. Elige un autor para consultar sus obras.`
        : 'El catálogo de autores está listo. Selecciona un periodo y un autor.';
      setEmptyWorkOption('Selecciona un autor primero');
      els.authorWorkSelect.disabled = true;
      hideSectionSelector();
      els.authorWorksStatus.textContent =
        'Las obras se consultan directamente en Wikisource.';
      return;
    }

    const years = author.fallecimiento
      ? `${author.nacimiento}–${author.fallecimiento}`
      : `${author.nacimiento}–actualidad`;
    const countries = Array.isArray(author.pais) ? author.pais.join(', ') : '';
    els.authorDetails.textContent =
      `${author.nombre} · ${years}${countries ? ` · ${countries}` : ''}. ` +
      `${author.periodo}.`;
    setEmptyWorkOption('Buscando obras en Wikisource…');
    els.authorWorkSelect.disabled = true;
    hideSectionSelector();
    els.authorWorksStatus.textContent = 'Consultando el catálogo de Wikisource…';

    try {
      const result = await Wikisource.fetchWorksForAuthor(author.nombre);
      if (requestId !== authorWorksRequest) return;

      setEmptyWorkOption(result.works.length ? 'Selecciona una obra' : 'No hay obras listadas');
      result.works.forEach((title) => {
        const option = document.createElement('option');
        option.value = title;
        option.textContent = title;
        els.authorWorkSelect.appendChild(option);
      });
      els.authorWorkSelect.disabled = result.works.length === 0;
      els.authorWorksStatus.textContent = result.works.length
        ? `${result.works.length} obras encontradas en ${result.listing}.`
        : `No se encontraron obras en la categoría ni en la página de autor de Wikisource (${result.listing}).`;
    } catch (error) {
      if (requestId !== authorWorksRequest) return;
      setEmptyWorkOption('No se pudo cargar el listado');
      els.authorWorkSelect.disabled = true;
      els.authorWorksStatus.textContent =
        `No se pudieron consultar las obras de Wikisource: ${error.message}`;
    }
  }

  async function loadSelectedWork() {
    const title = els.authorWorkSelect.value;
    if (!title) return;

    const requestId = ++selectedWorkRequest;
    const authorId = els.authorSelect.value;
    hideSectionSelector();
    els.authorWorksStatus.textContent = `Cargando «${title}» desde Wikisource…`;
    els.workSource.hidden = true;

    await loadWorkAtLevel(title, authorId, requestId);
  }

  async function loadSelectedSection() {
    const title = els.authorSectionSelect.value;
    if (!title) return;

    const requestId = ++selectedWorkRequest;
    const authorId = els.authorSelect.value;
    els.authorWorksStatus.textContent = `Cargando «${title}» desde Wikisource…`;
    els.workSource.hidden = true;
    await loadWorkAtLevel(title, authorId, requestId);
  }

  async function loadWorkAtLevel(title, authorId, requestId) {
    try {
      const work = await Wikisource.fetchWork(title);
      if (
        requestId !== selectedWorkRequest
        || authorId !== els.authorSelect.value
      ) {
        return;
      }

      if (work.links.length > 0) {
        setHistoricalPoem('', '');
        els.authorSectionLabel.textContent = `Contenido de «${work.title}»`;
        setSectionOptions(work.links);
        els.authorSectionGroup.hidden = false;
        els.authorSectionGroup.closest('.authors-card').classList.add('has-sections');
        els.workSourceLink.href = work.url;
        els.workSource.hidden = false;
        els.authorWorksStatus.textContent =
          `«${work.title}» es un índice con ${work.links.length} enlaces internos. ` +
          'Selecciona un poema o una sección para continuar.';
        return;
      }

      hideSectionSelector();
      setHistoricalPoem(work.title, work.text);
      els.workSourceLink.href = work.url;
      els.workSource.hidden = false;
      els.authorWorksStatus.textContent =
        `«${work.title}» cargado desde Wikisource para su análisis.`;
    } catch (error) {
      if (requestId !== selectedWorkRequest) return;
      els.authorWorksStatus.textContent =
        `No se pudo cargar «${title}» desde Wikisource: ${error.message}`;
    }
  }

  function setSectionOptions(links) {
    els.authorSectionSelect.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Selecciona un poema o sección';
    els.authorSectionSelect.appendChild(placeholder);

    links.forEach((link) => {
      const option = document.createElement('option');
      option.value = link.title;
      option.textContent = link.label;
      els.authorSectionSelect.appendChild(option);
    });
    els.authorSectionSelect.value = '';
  }

  function hideSectionSelector() {
    els.authorSectionGroup.hidden = true;
    els.authorSectionGroup.closest('.authors-card').classList.remove('has-sections');
    els.authorSectionLabel.textContent = 'Poema o sección';
    setSectionOptions([]);
  }

  function getOptions() {
    return {
      sinalefa: els.optSinalefa.checked,
      hiato: els.optHiato.checked,
      dieresis: els.optDieresis.checked,
      sineresis: els.optSineresis.checked,
      finalAccent: els.optFinalAccent.checked
    };
  }

  function getPoemPageRanges(text) {
    const stanzas = [];
    let stanza = [];
    let lineStart = 0;
    let totalVerses = 0;

    while (lineStart <= text.length) {
      const newlineIndex = text.indexOf('\n', lineStart);
      const lineEnd = newlineIndex === -1 ? text.length : newlineIndex;
      const lineText = text.slice(lineStart, lineEnd);

      if (lineText.trim()) {
        stanza.push({ start: lineStart, end: lineEnd });
        totalVerses++;
      } else if (stanza.length) {
        stanzas.push(stanza);
        stanza = [];
      }

      if (newlineIndex === -1) break;
      lineStart = newlineIndex + 1;
    }

    if (stanza.length) stanzas.push(stanza);
    if (!totalVerses) {
      return [{ start: 0, end: text.length, verseStart: 0, verseEnd: 0, totalVerses: 0 }];
    }

    const pageGroups = [];
    let currentLines = [];
    let currentVerseStart = 1;
    let processedVerses = 0;

    function addCurrentPage() {
      if (!currentLines.length) return;
      pageGroups.push({
        firstLine: currentLines[0],
        lastLine: currentLines[currentLines.length - 1],
        verseStart: currentVerseStart,
        verseEnd: currentVerseStart + currentLines.length - 1
      });
      currentLines = [];
    }

    stanzas.forEach((currentStanza) => {
      if (currentStanza.length > HISTORICAL_PAGE_SIZE) {
        addCurrentPage();
        pageGroups.push({
          firstLine: currentStanza[0],
          lastLine: currentStanza[currentStanza.length - 1],
          verseStart: processedVerses + 1,
          verseEnd: processedVerses + currentStanza.length
        });
        processedVerses += currentStanza.length;
        currentVerseStart = processedVerses + 1;
        return;
      }

      if (
        currentLines.length
        && currentLines.length + currentStanza.length > HISTORICAL_PAGE_SIZE
      ) {
        addCurrentPage();
      }
      if (!currentLines.length) currentVerseStart = processedVerses + 1;
      currentLines.push(...currentStanza);
      processedVerses += currentStanza.length;
    });
    addCurrentPage();

    return pageGroups.map((page, index) => ({
      start: index === 0 ? 0 : page.firstLine.start,
      end: index === pageGroups.length - 1 ? text.length : page.lastLine.end,
      verseStart: page.verseStart,
      verseEnd: page.verseEnd,
      totalVerses
    }));
  }

  function resizeHistoricalEditor() {
    if (activeMode !== 'historical') return;
    els.poemInput.style.height = 'auto';
    els.poemInput.style.height = `${els.poemInput.scrollHeight + 4}px`;
  }

  function updateHistoricalPageControls() {
    const state = modeStates.historical;
    if (!state) return;

    const fullText = state.fullPoemText || '';
    const pages = getPoemPageRanges(fullText);
    state.pageIndex = Math.min(state.pageIndex || 0, pages.length - 1);
    const page = pages[state.pageIndex];
    const pageText = fullText.slice(page.start, page.end);

    if (els.poemInput.value !== pageText) els.poemInput.value = pageText;
    state.poemText = pageText;
    els.poemPagination.hidden = activeMode !== 'historical' || pages.length <= 1;
    els.poemPreviousPage.disabled = state.pageIndex === 0;
    els.poemNextPage.disabled = state.pageIndex === pages.length - 1;
    els.poemPageStatus.textContent =
      `Página ${state.pageIndex + 1} de ${pages.length} · versos ` +
      `${page.verseStart}–${page.verseEnd} de ${page.totalVerses}`;
    resizeHistoricalEditor();
  }

  function saveHistoricalPageEdits() {
    const state = modeStates.historical;
    if (activeMode !== 'historical' || !state) return;

    const fullText = state.fullPoemText || '';
    const pages = getPoemPageRanges(fullText);
    const page = pages[Math.min(state.pageIndex || 0, pages.length - 1)];
    state.fullPoemText =
      fullText.slice(0, page.start) + els.poemInput.value + fullText.slice(page.end);
    state.poemText = els.poemInput.value;
  }

  function changeHistoricalPage(offset) {
    saveHistoricalPageEdits();
    const state = modeStates.historical;
    const pages = getPoemPageRanges(state.fullPoemText);
    state.pageIndex = Math.max(0, Math.min(state.pageIndex + offset, pages.length - 1));
    selectedVerseIdx = null;
    lastAutoTargetWord = '';
    updateHistoricalPageControls();
    render();
  }

  function readModeState() {
    saveHistoricalPageEdits();
    const activeTopic = [...els.topicChips].find((chip) => chip.classList.contains('active'));
    const historicalState = modeStates.historical;
    return {
      poemTitle: els.poemTitle.value,
      poemText: els.poemInput.value,
      fullPoemText: activeMode === 'historical' && historicalState
        ? historicalState.fullPoemText
        : els.poemInput.value,
      pageIndex: activeMode === 'historical' && historicalState
        ? historicalState.pageIndex
        : 0,
      stanza: els.stanzaSelect.value,
      rhyme: els.rhymeSelect.value,
      options: getOptions(),
      selectedVerseIdx,
      lastAutoTargetWord,
      rhymeWord: els.rhymeWordInput.value,
      topic: els.topicInput.value,
      activeTopic: activeTopic ? activeTopic.getAttribute('data-topic') || '' : ''
    };
  }

  function restoreModeState(state) {
    els.poemTitle.value = state.poemTitle;
    els.poemInput.value = state.poemText;
    if (activeMode === 'historical') {
      state.fullPoemText = state.fullPoemText ?? state.poemText;
      state.pageIndex = state.pageIndex || 0;
      updateHistoricalPageControls();
    } else {
      els.poemInput.style.height = '';
      els.poemPagination.hidden = true;
    }
    els.stanzaSelect.value = state.stanza;
    els.rhymeSelect.value = state.rhyme;
    els.optSinalefa.checked = state.options.sinalefa;
    els.optHiato.checked = state.options.hiato;
    els.optDieresis.checked = state.options.dieresis;
    els.optSineresis.checked = state.options.sineresis;
    els.optFinalAccent.checked = state.options.finalAccent;
    els.rhymeWordInput.value = state.rhymeWord;
    els.topicInput.value = state.topic;
    els.topicChips.forEach((chip) => {
      const topic = chip.getAttribute('data-topic') || '';
      chip.classList.toggle('active', topic === state.activeTopic);
    });
    selectedVerseIdx = state.selectedVerseIdx;
    lastAutoTargetWord = state.lastAutoTargetWord;
    updateGuide();
    render();
    if (activeMode === 'creation') {
      triggerRhymeSearch(true);
    }
  }

  function setHistoricalPoem(title, text) {
    const historicalState = modeStates.historical;
    if (activeMode === 'historical') {
      els.poemTitle.value = title;
      historicalState.poemTitle = title;
      historicalState.fullPoemText = text;
      historicalState.pageIndex = 0;
      updateHistoricalPageControls();
      els.rhymeWordInput.value = '';
      historicalState.rhymeWord = '';
      selectedVerseIdx = null;
      lastAutoTargetWord = '';
      render();
      return;
    }

    modeStates.historical = {
      ...historicalState,
      poemTitle: title,
      poemText: text,
      fullPoemText: text,
      pageIndex: 0,
      rhymeWord: '',
      selectedVerseIdx: null,
      lastAutoTargetWord: ''
    };
  }

  function switchMode(mode) {
    if (mode === activeMode) return;

    modeStates[activeMode] = readModeState();
    activeMode = mode;
    els.workspace.dataset.mode = mode;

    els.modeTabs.forEach((tab) => {
      const selected = tab.dataset.mode === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    const selectedTab = [...els.modeTabs].find((tab) => tab.dataset.mode === mode);
    els.workspace.setAttribute('aria-labelledby', selectedTab.id);

    restoreModeState(modeStates[mode]);
  }

  els.modeTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => switchMode(tab.dataset.mode));
    tab.addEventListener('keydown', (event) => {
      let nextIndex = index;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % els.modeTabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + els.modeTabs.length) % els.modeTabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = els.modeTabs.length - 1;
      else return;

      event.preventDefault();
      const nextTab = els.modeTabs[nextIndex];
      switchMode(nextTab.dataset.mode);
      nextTab.focus();
    });
  });

  els.poemPreviousPage.addEventListener('click', () => changeHistoricalPage(-1));
  els.poemNextPage.addEventListener('click', () => changeHistoricalPage(1));
  window.addEventListener('resize', resizeHistoricalEditor);

  function updateGuide() {
    const stanza = Stanzas.STANZAS[els.stanzaSelect.value] || Stanzas.STANZAS.libre;
    els.guideTitle.textContent = stanza.name;
    els.guideScheme.textContent = stanza.schemeLabel;
    els.guideDescription.textContent = stanza.description;

    const specs = [];
    if (stanza.verseCount) {
      specs.push(`${stanza.verseCount} versos`);
    } else {
      specs.push('Extensión libre');
    }

    if (stanza.syllables) {
      const uniqueSyl = [...new Set(stanza.syllables)];
      specs.push(
        uniqueSyl.length === 1
          ? `${uniqueSyl[0]} sílabas por verso`
          : `Medidas: ${stanza.syllables.join('-')} sílabas`
      );
    } else {
      specs.push('Medida libre');
    }

    const rhymeLabel =
      stanza.defaultRhyme === 'consonante'
        ? 'Rima consonante'
        : stanza.defaultRhyme === 'asonante'
          ? 'Rima asonante'
          : 'Sin rima obligatoria';
    specs.push(rhymeLabel);

    els.guideSpecs.innerHTML = specs
      .map((s) => `<span class="spec-tag">${s}</span>`)
      .join('');
  }

  function getActiveLineIndex() {
    const pos = els.poemInput.selectionStart || 0;
    const before = els.poemInput.value.slice(0, pos);
    return before.split('\n').length - 1;
  }

  function determineTargetRhymeWord(analyzedLines, evaluation) {
    const verses = analyzedLines.filter((l) => !l.isBlank);
    if (verses.length === 0) return { word: '', reason: '' };

    // If user clicked a specific verse in the scansion list, use it
    if (selectedVerseIdx !== null && verses[selectedVerseIdx]) {
      const v = verses[selectedVerseIdx];
      return {
        word: v.lastWord,
        reason: `Rima basada en el verso ${selectedVerseIdx + 1} («${v.lastWord}»).`
      };
    }

    // Otherwise check active line in textarea
    const activeRawLine = getActiveLineIndex();
    let activeVerseIdx = -1;
    let count = 0;
    for (let i = 0; i <= activeRawLine && i < analyzedLines.length; i++) {
      if (!analyzedLines[i].isBlank) {
        activeVerseIdx = count;
        count++;
      }
    }

    const stanza = evaluation.stanza;
    // If stanza has a scheme and active line is >= 1, see which earlier verse shares its scheme letter
    if (stanza.scheme && activeVerseIdx >= 0) {
      const targetIdx =
        analyzedLines[activeRawLine] && analyzedLines[activeRawLine].isBlank
          ? verses.length
          : activeVerseIdx;

      const schemeLetter = stanza.repeating
        ? stanza.scheme[targetIdx % stanza.scheme.length]
        : stanza.scheme[targetIdx];

      if (schemeLetter && schemeLetter !== '-') {
        const normLetter = schemeLetter.toLowerCase();
        for (let i = 0; i < targetIdx && i < verses.length; i++) {
          const prevLetter = stanza.repeating
            ? stanza.scheme[i % stanza.scheme.length]
            : stanza.scheme[i];
          if (prevLetter && prevLetter.toLowerCase() === normLetter && verses[i].lastWord) {
            return {
              word: verses[i].lastWord,
              reason: `Esquema ${stanza.schemeLabel}: este verso rima con el verso ${i + 1} («${verses[i].lastWord}»).`
            };
          }
        }
      }
    }

    // Fallback: previous non-blank verse's last word (or last verse)
    const fallbackIdx =
      activeVerseIdx > 0 ? activeVerseIdx - 1 : verses.length - 1;
    const fv = verses[fallbackIdx] || verses[verses.length - 1];
    return {
      word: fv ? fv.lastWord : '',
      reason: fv ? `Basado en el verso ${fallbackIdx + 1} («${fv.lastWord}»).` : ''
    };
  }

  function render() {
    const opts = getOptions();
    const lines = els.poemInput.value.split('\n');
    const analyzedLines = lines.map((l) => Metrics.analyzeVerse(l, opts));
    const stanzaId = els.stanzaSelect.value;
    const rhymeMode = els.rhymeSelect.value;

    const evaluation = Stanzas.evaluatePoem(analyzedLines, stanzaId, rhymeMode);

    // Update canon status badge
    els.canonStatus.className = `canon-badge canon-${evaluation.statusType}`;
    els.canonStatus.textContent = evaluation.statusText;
    els.verseSummary.textContent = `${evaluation.totalVerses} ${
      evaluation.totalVerses === 1 ? 'verso' : 'versos'
    }`;

    // Render scansion list
    if (evaluation.totalVerses === 0) {
      els.scansionList.innerHTML =
        activeMode === 'historical'
          ? '<p class="empty-state">Selecciona una época y un autor, carga una obra de Wikisource o pega aquí un poema para analizarlo.</p>'
          : '<p class="empty-state">Empieza a escribir arriba para ver el conteo silábico, la rima y los fenómenos subrayados verso a verso.</p>';
    } else {
      let verseCounter = 0;
      const rowsHtml = analyzedLines
        .map((lineAnalysis) => {
          if (lineAnalysis.isBlank) {
            return '<div class="scansion-blank" aria-hidden="true"></div>';
          }

          const idx = verseCounter++;
          const vr = evaluation.verseResults[idx];

          let sylClass = 'syllable-neutral';
          let sylTitle = `${lineAnalysis.rawSyllables} sílabas fonéticas`;
          if (lineAnalysis.accentAdjustment !== 0) {
            const sign = lineAnalysis.accentAdjustment > 0 ? '+1' : '-1';
            sylTitle += ` (${sign} por palabra ${lineAnalysis.accentType})`;
          }
          if (vr.expectedSyl !== null) {
            sylClass = vr.syllableOk ? 'syllable-ok' : 'syllable-warn';
            sylTitle += ` · Canon esperado: ${vr.expectedSyl}`;
          }

          let rhymeClass = '';
          if (vr.rhymeOk === true) rhymeClass = 'rhyme-match';
          else if (vr.rhymeOk === false) rhymeClass = 'rhyme-mismatch';

          const selectedClass = selectedVerseIdx === idx ? 'selected' : '';
          const expectedBadge =
            vr.expectedSyl !== null ? `/${vr.expectedSyl}` : '';

          return `
            <div class="scansion-row ${selectedClass}" data-verse-idx="${idx}" title="Haz clic para buscar rimas para este verso">
              <span class="verse-num">${idx + 1}</span>
              <div class="verse-annotated">${lineAnalysis.annotatedHtml}</div>
              <div class="verse-metrics">
                <span class="syllable-pill ${sylClass}" title="${sylTitle}">
                  ${lineAnalysis.syllables}${expectedBadge} síl.
                </span>
                <span class="rhyme-letter ${rhymeClass}" title="Esquema detectado${
                  vr.expectedScheme ? ` (esperado: ${vr.expectedScheme})` : ''
                }">
                  ${vr.detectedLetter}
                </span>
              </div>
            </div>
          `;
        })
        .join('');

      els.scansionList.innerHTML = rowsHtml;

      // Bind click events on scansion rows
      els.scansionList.querySelectorAll('.scansion-row').forEach((row) => {
        row.addEventListener('click', () => {
          const idx = Number(row.getAttribute('data-verse-idx'));
          selectedVerseIdx = selectedVerseIdx === idx ? null : idx;
          render();
          if (activeMode === 'creation') triggerRhymeSearch(true);
        });
      });
    }

    // Update target rhyme word & Goodrae link
    const target = determineTargetRhymeWord(analyzedLines, evaluation);
    els.rhymeModeLabel.textContent =
      rhymeMode === 'asonante' ? 'asonante' : 'consonante';

    if (target.word && target.word !== lastAutoTargetWord) {
      lastAutoTargetWord = target.word;
      els.rhymeWordInput.value = target.word;
      els.rhymeContextHint.textContent = target.reason;
      if (activeMode === 'creation') scheduleRhymeSearch();
    } else if (!target.word && !els.rhymeWordInput.value) {
      els.rhymeContextHint.textContent =
        'Escribe un verso o selecciona uno en el análisis para sugerir palabras que rimen.';
    }

    updateGoodraeLink();
  }

  function updateGoodraeLink() {
    const word = els.rhymeWordInput.value.trim();
    const mode = els.rhymeSelect.value;
    els.goodraeLink.href = Rhyme.buildGoodraeUrl(word, mode);
  }

  function scheduleRhymeSearch() {
    clearTimeout(rhymeDebounceTimer);
    rhymeDebounceTimer = setTimeout(() => {
      triggerRhymeSearch(false);
    }, 380);
  }

  async function triggerRhymeSearch(immediate) {
    if (immediate) clearTimeout(rhymeDebounceTimer);
    const requestId = ++rhymeSearchRequest;
    const word = els.rhymeWordInput.value.trim();
    const rhymeMode = els.rhymeSelect.value;
    const topic = els.topicInput.value.trim();

    updateGoodraeLink();

    if (!word) {
      els.rhymeEndingPill.textContent = '—';
      els.rhymeStatus.textContent = '';
      els.rhymeResults.innerHTML =
        '<p class="empty-state">Las sugerencias de palabras aparecerán aquí. Haz clic en una para insertarla en tu verso.</p>';
      return;
    }

    els.rhymeStatus.textContent = 'Buscando rimas…';
    const res = await Rhyme.fetchRhymes({ word, rhymeMode, topic });
    if (requestId !== rhymeSearchRequest) return;
    els.rhymeEndingPill.textContent = res.endingLabel;

    if (res.words.length === 0) {
      els.rhymeStatus.textContent = topic
        ? `No se encontraron rimas directas para «${word}» con la temática «${topic}». Prueba otra temática o abre Goodrae.`
        : `No se encontraron sugerencias automáticas para «${word}». Prueba abrir Goodrae (RAE) arriba.`;
      els.rhymeResults.innerHTML = '';
      return;
    }

    const sourceNote =
      res.source === 'fallback'
        ? ' (léxico local)'
        : topic
          ? ` · temática: ${topic}`
          : '';
    els.rhymeStatus.textContent = `${res.words.length} sugerencias${sourceNote}:`;

    els.rhymeResults.innerHTML = res.words
      .map(
        (item) => `
        <button type="button" class="rhyme-word-btn" data-word="${item.word}" title="Insertar «${item.word}» (${item.syllables} síl.)">
          <span>${item.word}</span>
          <span class="rhyme-word-syl">${item.syllables}s</span>
        </button>
      `
      )
      .join('');

    els.rhymeResults.querySelectorAll('.rhyme-word-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        insertWordIntoEditor(btn.getAttribute('data-word'));
      });
    });
  }

  function insertWordIntoEditor(word) {
    const textarea = els.poemInput;
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const text = textarea.value;

    const before = text.slice(0, start);
    const after = text.slice(end);
    const needsSpace = before.length > 0 && !/[\s\n]$/.test(before);
    const insertion = (needsSpace ? ' ' : '') + word;

    textarea.value = before + insertion + after;
    const newPos = before.length + insertion.length;
    textarea.focus();
    textarea.setSelectionRange(newPos, newPos);
    selectedVerseIdx = null;
    render();
  }

  // Event listeners
  els.stanzaSelect.addEventListener('change', () => {
    const stanza = Stanzas.STANZAS[els.stanzaSelect.value];
    if (stanza && stanza.defaultRhyme) {
      els.rhymeSelect.value = stanza.defaultRhyme;
    }
    selectedVerseIdx = null;
    updateGuide();
    render();
    triggerRhymeSearch(true);
  });

  els.rhymeSelect.addEventListener('change', () => {
    render();
    triggerRhymeSearch(true);
  });

  [
    els.optSinalefa,
    els.optHiato,
    els.optDieresis,
    els.optSineresis,
    els.optFinalAccent
  ].forEach((cb) => {
    cb.addEventListener('change', render);
  });

  els.poemInput.addEventListener('input', () => {
    selectedVerseIdx = null;
    if (activeMode === 'historical') {
      saveHistoricalPageEdits();
      updateHistoricalPageControls();
    }
    render();
  });

  els.poemInput.addEventListener('click', () => {
    render();
  });

  els.rhymeWordInput.addEventListener('input', () => {
    scheduleRhymeSearch();
  });

  els.btnSearchRhymes.addEventListener('click', () => {
    triggerRhymeSearch(true);
  });

  els.topicInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      triggerRhymeSearch(true);
    }
  });

  els.topicChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      els.topicChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      els.topicInput.value = chip.getAttribute('data-topic') || '';
      triggerRhymeSearch(true);
    });
  });

  els.btnSample.addEventListener('click', () => {
    const stanza = Stanzas.STANZAS[els.stanzaSelect.value] || Stanzas.STANZAS.cuarteto;
    const title = stanza.sampleTitle || '';
    const text = stanza.sample || '';
    if (activeMode === 'historical') {
      setHistoricalPoem(title, text);
      return;
    }
    els.poemTitle.value = title;
    els.poemInput.value = text;
    selectedVerseIdx = null;
    lastAutoTargetWord = '';
    render();
  });

  els.btnClear.addEventListener('click', () => {
    els.poemTitle.value = '';
    els.poemInput.value = '';
    els.rhymeWordInput.value = '';
    selectedVerseIdx = null;
    lastAutoTargetWord = '';
    if (activeMode === 'historical') {
      modeStates.historical.fullPoemText = '';
      modeStates.historical.pageIndex = 0;
      updateHistoricalPageControls();
    }
    render();
    triggerRhymeSearch(true);
  });

  els.btnCopy.addEventListener('click', async () => {
    const title = els.poemTitle.value.trim();
    const body = (activeMode === 'historical'
      ? modeStates.historical.fullPoemText
      : els.poemInput.value).trim();
    if (!body && !title) return;

    const fullText = title ? `${title}\n\n${body}` : body;
    try {
      await navigator.clipboard.writeText(fullText);
    } catch (_) {
      const tmp = document.createElement('textarea');
      tmp.value = fullText;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      document.body.removeChild(tmp);
    }

    els.copyLabel.textContent = '¡Copiado!';
    setTimeout(() => {
      els.copyLabel.textContent = 'Copiar poema';
    }, 1800);
  });

  // Theme toggle
  const savedTheme = localStorage.getItem('poetica-theme');
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    els.btnTheme.textContent = '☀️';
  }

  els.btnTheme.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('poetica-theme', 'light');
      els.btnTheme.textContent = '🌙';
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('poetica-theme', 'dark');
      els.btnTheme.textContent = '☀️';
    }
  });

  // Keep the example in creation and start historical analysis with a clear prompt.
  updateGuide();
  const initialStanza = Stanzas.STANZAS[els.stanzaSelect.value];
  if (initialStanza && !els.poemInput.value) {
    els.poemTitle.value = initialStanza.sampleTitle;
    els.poemInput.value = initialStanza.sample;
  }
  modeStates.creation = readModeState();
  modeStates.historical = {
    ...modeStates.creation,
    poemTitle: '',
    poemText: '',
    fullPoemText: '',
    pageIndex: 0,
    selectedVerseIdx: null,
    lastAutoTargetWord: '',
    rhymeWord: ''
  };
  restoreModeState(modeStates.historical);
  loadAuthorCatalog();
})();
