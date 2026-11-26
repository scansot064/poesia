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

  /** Referencias cacheadas a los elementos del DOM. */
  const els = {
    stanzaSelect: document.getElementById('stanza-select'),
    rhymeSelect: document.getElementById('rhyme-select'),
    optSinalefa: document.getElementById('opt-sinalefa'),
    optHiato: document.getElementById('opt-hiato'),
    optDieresis: document.getElementById('opt-dieresis'),
    optSineresis: document.getElementById('opt-sineresis'),
    optFinalAccent: document.getElementById('opt-final-accent'),
    poemTitle: document.getElementById('poem-title'),
    poemInput: document.getElementById('poem-input'),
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

  function getOptions() {
    return {
      sinalefa: els.optSinalefa.checked,
      hiato: els.optHiato.checked,
      dieresis: els.optDieresis.checked,
      sineresis: els.optSineresis.checked,
      finalAccent: els.optFinalAccent.checked
    };
  }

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
        '<p class="empty-state">Empieza a escribir arriba para ver el conteo silábico, la rima y los fenómenos subrayados verso a verso.</p>';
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
          triggerRhymeSearch(true);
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
      scheduleRhymeSearch();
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
    els.poemTitle.value = stanza.sampleTitle || '';
    els.poemInput.value = stanza.sample || '';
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
    render();
    triggerRhymeSearch(true);
  });

  els.btnCopy.addEventListener('click', async () => {
    const title = els.poemTitle.value.trim();
    const body = els.poemInput.value.trim();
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

  // Initial render with cuarteto sample so the user sees it working immediately
  updateGuide();
  const initialStanza = Stanzas.STANZAS[els.stanzaSelect.value];
  if (initialStanza && !els.poemInput.value) {
    els.poemTitle.value = initialStanza.sampleTitle;
    els.poemInput.value = initialStanza.sample;
  }
  render();
})();
