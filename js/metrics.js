/**
 * ============================================================================
 * metrics.js — Motor de análisis métrico y silábico en español
 * ============================================================================
 * Responsabilidades:
 *  1. Silabificar palabras en español aplicando reglas de diptongos, triptongos,
 *     hiatos, diéresis poética (ï, ü) y sinéresis.
 *  2. Detectar la sílaba tónica y clasificar la palabra final (aguda, llana,
 *     esdrújula) para aplicar la ley del acento final (+1, 0, -1).
 *  3. Detectar sinalefas (o hiatos interverbales si la sinalefa está desactivada)
 *     entre palabras consecutivas de un verso.
 *  4. Generar el HTML anotado con subrayados visuales para cada fenómeno.
 *  5. Extraer las claves de rima consonante y asonante de cualquier palabra.
 * ============================================================================
 */
(function (global) {
  'use strict';

  // Vocales fuertes/abiertas y vocales débiles con tilde (que forman hiato)
  const STRONG_VOWELS = new Set(['a', 'e', 'o', 'á', 'é', 'ó', 'í', 'ú']);
  // Vocales débiles/cerradas átonas
  const UNSTRESSED_WEAK = new Set(['i', 'u', 'ü', 'ï']);
  const ALL_VOWELS = new Set([...STRONG_VOWELS, ...UNSTRESSED_WEAK]);
  const ACCENTED_VOWELS = new Set(['á', 'é', 'í', 'ó', 'ú']);
  // Vocales con crema usadas en poesía para señalar diéresis explícita
  const DIAERESIS_POETIC = new Set(['ï', 'ä', 'ë', 'ö']);

  // Grupos consonánticos inseparables que inician sílaba en español
  const ONSET_CLUSTERS = new Set([
    'bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr', 'tr',
    'ch', 'll', 'rr'
  ]);

  /** Normaliza una cadena eliminando tildes y diéresis para comparar rimas. */
  function stripDiacritics(str) {
    return str
      .toLowerCase()
      .replace(/[áàä]/g, 'a')
      .replace(/[éèë]/g, 'e')
      .replace(/[íìï]/g, 'i')
      .replace(/[óòö]/g, 'o')
      .replace(/[úùü]/g, 'u');
  }

  function isVowelChar(ch, prevCh, nextCh) {
    const c = ch.toLowerCase();
    if (ALL_VOWELS.has(c)) return true;
    // 'y' behaves as vowel when standalone or at end of syllable/word (not before a vowel)
    if (c === 'y') {
      const nextIsVowel = nextCh && ALL_VOWELS.has(nextCh.toLowerCase());
      return !nextIsVowel;
    }
    return false;
  }

  function isStrongForHiatus(ch) {
    const c = ch.toLowerCase();
    return STRONG_VOWELS.has(c);
  }

  function isPoeticDiaeresis(ch, prevCh, nextCh) {
    const c = ch.toLowerCase();
    if (DIAERESIS_POETIC.has(c)) return true;
    if (c === 'ü') {
      // 'ü' after 'g' before 'e'/'i' is orthographic (pingüino), not a split unless poetic
      const p = prevCh ? prevCh.toLowerCase() : '';
      const n = nextCh ? nextCh.toLowerCase() : '';
      if (p === 'g' && (n === 'e' || n === 'i' || n === 'é' || n === 'í')) {
        return false;
      }
      return true;
    }
    return false;
  }

  /**
   * Syllabifies a single Spanish word and detects internal hiatus, diaeresis, and syneresis.
   */
  function syllabifyWord(rawWord, options) {
    const opts = Object.assign(
      { dieresis: true, sineresis: false, hiato: true },
      options || {}
    );

    const lower = rawWord.toLowerCase();
    const n = lower.length;
    if (n === 0) {
      return {
        word: rawWord,
        syllables: [],
        stressedIndex: 0,
        accentType: 'llana',
        phenomena: []
      };
    }

    // Identify vowel nuclei and consonant spans
    // First, find all character indices that are vocalic
    const chars = Array.from(lower);
    const origChars = Array.from(rawWord);
    const isV = chars.map((ch, i) => isVowelChar(ch, chars[i - 1], chars[i + 1]));

    // Group consecutive vowels into vocalic clusters, then split clusters according to hiatus / diaeresis / syneresis
    const nuclei = []; // array of { start, end } inclusive
    const phenomena = []; // { type, start, end }

    let i = 0;
    while (i < chars.length) {
      // Handle 'qu' and 'gu' (before e/i without diaeresis) where 'u' is silent
      if (
        (chars[i] === 'q' || chars[i] === 'g') &&
        chars[i + 1] === 'u' &&
        (chars[i + 2] === 'e' || chars[i + 2] === 'i' || chars[i + 2] === 'é' || chars[i + 2] === 'í')
      ) {
        i += 2;
        continue;
      }

      if (!isV[i]) {
        i++;
        continue;
      }

      // Start of a vowel sequence
      let j = i;
      while (j + 1 < chars.length && isV[j + 1]) {
        j++;
      }

      // Split vowel sequence [i..j] into syllable nuclei
      let curStart = i;
      for (let k = i; k < j; k++) {
        const v1 = chars[k];
        const v2 = chars[k + 1];
        const v1Dia = isPoeticDiaeresis(v1, chars[k - 1], chars[k + 1]);
        const v2Dia = isPoeticDiaeresis(v2, chars[k], chars[k + 2]);

        let shouldSplit = false;
        let splitReason = null;

        if (opts.dieresis && (v1Dia || v2Dia)) {
          shouldSplit = true;
          splitReason = 'dieresis';
        } else if (isStrongForHiatus(v1) && isStrongForHiatus(v2)) {
          // Two strong vowels (or stressed í/ú + strong) -> hiatus
          const hasStressedWeak = v1 === 'í' || v1 === 'ú' || v2 === 'í' || v2 === 'ú';
          if (opts.sineresis && !hasStressedWeak) {
            // Syneresis contracts two strong vowels (without í/ú) into 1 syllable
            shouldSplit = false;
            phenomena.push({ type: 'sineresis', start: k, end: k + 1 });
          } else {
            shouldSplit = true;
            splitReason = 'hiato';
          }
        }

        if (shouldSplit) {
          nuclei.push({ start: curStart, end: k });
          if (splitReason === 'hiato' && opts.hiato) {
            phenomena.push({ type: 'hiato', start: k, end: k + 1 });
          } else if (splitReason === 'dieresis' && opts.dieresis) {
            phenomena.push({ type: 'dieresis', start: k, end: k + 1 });
          }
          curStart = k + 1;
        }
      }
      nuclei.push({ start: curStart, end: j });
      i = j + 1;
    }

    if (nuclei.length === 0) {
      return {
        word: rawWord,
        syllables: [rawWord],
        stressedIndex: 0,
        accentType: 'aguda',
        phenomena: []
      };
    }

    // Build syllable boundaries between nuclei
    const sylBounds = [];
    let sylStart = 0;

    for (let idx = 0; idx < nuclei.length - 1; idx++) {
      const n1 = nuclei[idx];
      const n2 = nuclei[idx + 1];
      const consStart = n1.end + 1;
      const consEnd = n2.start - 1;
      const consLen = consEnd - consStart + 1;

      let splitAt = n2.start;
      if (consLen === 0) {
        splitAt = n2.start;
      } else if (consLen === 1) {
        splitAt = consStart;
      } else if (consLen === 2) {
        const pair = chars[consStart] + chars[consStart + 1];
        if (ONSET_CLUSTERS.has(pair) || pair === 'qu' || pair === 'gu') {
          splitAt = consStart;
        } else {
          splitAt = consStart + 1;
        }
      } else {
        // 3+ consonants: check if last two form an onset cluster
        const lastTwo = chars[consEnd - 1] + chars[consEnd];
        if (ONSET_CLUSTERS.has(lastTwo) || lastTwo === 'qu' || lastTwo === 'gu') {
          splitAt = consEnd - 1;
        } else {
          splitAt = consEnd;
        }
      }

      sylBounds.push({ start: sylStart, end: splitAt - 1 });
      sylStart = splitAt;
    }
    sylBounds.push({ start: sylStart, end: chars.length - 1 });

    const syllables = sylBounds.map((b) => origChars.slice(b.start, b.end + 1).join(''));

    // Determine stressed syllable
    let stressedIndex = -1;
    for (let s = 0; s < sylBounds.length; s++) {
      for (let c = sylBounds[s].start; c <= sylBounds[s].end; c++) {
        if (ACCENTED_VOWELS.has(chars[c])) {
          stressedIndex = s;
          break;
        }
      }
      if (stressedIndex !== -1) break;
    }

    if (stressedIndex === -1) {
      if (syllables.length === 1) {
        stressedIndex = 0;
      } else {
        const lastChar = chars[chars.length - 1];
        const endsWithNSOrVowel =
          lastChar === 'n' || lastChar === 's' || isV[chars.length - 1];
        stressedIndex = endsWithNSOrVowel
          ? Math.max(0, syllables.length - 2)
          : syllables.length - 1;
      }
    }

    const distFromEnd = syllables.length - 1 - stressedIndex;
    let accentType = 'llana';
    if (distFromEnd === 0) accentType = 'aguda';
    else if (distFromEnd >= 2) accentType = 'esdrujula';

    return {
      word: rawWord,
      syllables,
      stressedIndex,
      accentType,
      phenomena
    };
  }

  function wordEndsWithVowelSound(word) {
    if (!word) return false;
    const lower = word.toLowerCase();
    const last = lower[lower.length - 1];
    return ALL_VOWELS.has(last) || last === 'y';
  }

  function wordStartsWithVowelSound(word) {
    if (!word) return false;
    const lower = word.toLowerCase();
    const first = lower[0];
    if (ALL_VOWELS.has(first)) return true;
    if (lower === 'y') return true;
    // Silent 'h' followed by vowel
    if (first === 'h' && lower.length > 1 && ALL_VOWELS.has(lower[1])) {
      return true;
    }
    return false;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * Analyzes a full verse line: words, sinalefa, internal phenomena, final accent, and annotated HTML.
   */
  function analyzeVerse(line, options) {
    const opts = Object.assign(
      { sinalefa: true, hiato: true, dieresis: true, sineresis: false, finalAccent: true },
      options || {}
    );

    const trimmed = line.trim();
    if (!trimmed) {
      return {
        raw: line,
        isBlank: true,
        syllables: 0,
        rawSyllables: 0,
        accentAdjustment: 0,
        accentType: null,
        lastWord: '',
        sinalefas: 0,
        annotatedHtml: ''
      };
    }

    // Tokenize into words (Spanish letters) and separators
    const tokenRegex = /([A-Za-zÁÉÍÓÚÜÏÄËÖáéíóúüïäëöñÑÇç]+)|([^A-Za-zÁÉÍÓÚÜÏÄËÖáéíóúüïäëöñÑÇç]+)/g;
    const tokens = [];
    let match;
    while ((match = tokenRegex.exec(line)) !== null) {
      if (match[1]) {
        tokens.push({ type: 'word', text: match[1], analysis: syllabifyWord(match[1], opts) });
      } else {
        tokens.push({ type: 'sep', text: match[2] });
      }
    }

    const wordIndices = [];
    tokens.forEach((t, idx) => {
      if (t.type === 'word') wordIndices.push(idx);
    });

    if (wordIndices.length === 0) {
      return {
        raw: line,
        isBlank: true,
        syllables: 0,
        rawSyllables: 0,
        accentAdjustment: 0,
        accentType: null,
        lastWord: '',
        sinalefas: 0,
        annotatedHtml: escapeHtml(line)
      };
    }

    // Detect sinalefas or inter-word hiatos between consecutive words
    let sinalefaCount = 0;
    const boundaryPhenom = {}; // wordTokenIdx -> 'sinalefa' | 'hiato'

    for (let w = 0; w < wordIndices.length - 1; w++) {
      const idx1 = wordIndices[w];
      const idx2 = wordIndices[w + 1];
      const w1 = tokens[idx1].text;
      const w2 = tokens[idx2].text;
      const sepText = tokens
        .slice(idx1 + 1, idx2)
        .map((t) => t.text)
        .join('');

      // Strong pause punctuation blocks sinalefa
      const hasStrongPause = /[.;:?!¡¿—()]/.test(sepText);
      const vowelMeet = wordEndsWithVowelSound(w1) && wordStartsWithVowelSound(w2);

      if (vowelMeet && !hasStrongPause) {
        if (opts.sinalefa) {
          sinalefaCount++;
          boundaryPhenom[idx1] = 'sinalefa';
        } else if (opts.hiato) {
          boundaryPhenom[idx1] = 'hiato';
        }
      }
    }

    // Sum syllables
    let totalWordSyllables = 0;
    for (const idx of wordIndices) {
      totalWordSyllables += tokens[idx].analysis.syllables.length;
    }

    const rawSyllables = Math.max(1, totalWordSyllables - sinalefaCount);
    const lastWordToken = tokens[wordIndices[wordIndices.length - 1]];
    const accentType = lastWordToken.analysis.accentType;

    let accentAdjustment = 0;
    if (opts.finalAccent) {
      if (accentType === 'aguda') accentAdjustment = 1;
      else if (accentType === 'esdrujula') accentAdjustment = -1;
    }

    const metricalSyllables = Math.max(1, rawSyllables + accentAdjustment);

    // Build annotated HTML
    let html = '';
    for (let idx = 0; idx < tokens.length; idx++) {
      const tok = tokens[idx];
      if (tok.type === 'sep') {
        // Check if this separator is inside a boundary phenomenon
        const prevWordIdx = idx - 1;
        if (boundaryPhenom[prevWordIdx]) {
          html += `<span class="phenom-${boundaryPhenom[prevWordIdx]}">${escapeHtml(tok.text)}</span>`;
        } else {
          html += escapeHtml(tok.text);
        }
        continue;
      }

      // Render word with internal phenomena and possible boundary highlight on first/last char
      const chars = Array.from(tok.text);
      const charClasses = new Array(chars.length).fill(null);

      for (const ph of tok.analysis.phenomena) {
        for (let c = ph.start; c <= ph.end && c < chars.length; c++) {
          charClasses[c] = `phenom-${ph.type}`;
        }
      }

      // Check if previous word formed a boundary with this word
      const posInWords = wordIndices.indexOf(idx);
      if (posInWords > 0) {
        const prevWIdx = wordIndices[posInWords - 1];
        if (boundaryPhenom[prevWIdx]) {
          const cls = `phenom-${boundaryPhenom[prevWIdx]}`;
          charClasses[0] = cls;
          if (chars[0].toLowerCase() === 'h' && chars.length > 1) {
            charClasses[1] = cls;
          }
        }
      }

      // Check if this word forms a boundary with next word
      if (boundaryPhenom[idx]) {
        charClasses[chars.length - 1] = `phenom-${boundaryPhenom[idx]}`;
      }

      let wordHtml = '';
      let c = 0;
      while (c < chars.length) {
        const cls = charClasses[c];
        let end = c;
        while (end + 1 < chars.length && charClasses[end + 1] === cls) {
          end++;
        }
        const chunk = escapeHtml(chars.slice(c, end + 1).join(''));
        wordHtml += cls ? `<span class="${cls}">${chunk}</span>` : chunk;
        c = end + 1;
      }
      html += wordHtml;
    }

    return {
      raw: line,
      isBlank: false,
      syllables: metricalSyllables,
      rawSyllables,
      accentAdjustment,
      accentType,
      lastWord: lastWordToken.text,
      sinalefas: sinalefaCount,
      annotatedHtml: html
    };
  }

  /**
   * Extracts consonant and assonant rhyme keys from a Spanish word.
   */
  function getRhymeKeys(rawWord) {
    if (!rawWord) return { consonant: '', assonant: '', stressedWord: '' };
    const clean = rawWord.toLowerCase().replace(/[^a-záéíóúüïñç]/g, '');
    if (!clean) return { consonant: '', assonant: '', stressedWord: '' };

    const analysis = syllabifyWord(clean, { dieresis: true, sineresis: false, hiato: true });
    const syls = analysis.syllables;
    const sIdx = Math.min(analysis.stressedIndex, syls.length - 1);

    // Reconstruct from the stressed vowel (not a preceding glide) to the end.
    const fromStressed = syls.slice(sIdx).join('');
    const stressedSyl = syls[sIdx] || '';
    let firstVowelPos = -1;
    for (let i = 0; i < stressedSyl.length; i++) {
      if (ACCENTED_VOWELS.has(stressedSyl[i])) {
        firstVowelPos = i;
        break;
      }
    }
    if (firstVowelPos === -1) {
      for (let i = 0; i < stressedSyl.length; i++) {
        if ('aeo'.includes(stripDiacritics(stressedSyl[i]))) {
          firstVowelPos = i;
          break;
        }
      }
    }
    if (firstVowelPos === -1) {
      firstVowelPos = Array.from(stressedSyl).findIndex(
        (ch) => ALL_VOWELS.has(ch) || ch === 'y'
      );
    }

    const consonantRaw = fromStressed.slice(Math.max(0, firstVowelPos));
    const consonant = stripDiacritics(consonantRaw);

    // Assonant: vowels from stressed vowel to end (simplifying diphthongs to main vowel)
    const postSyls = syls.slice(sIdx + 1);

    function mainVowelOfSyllable(syl) {
      const norm = stripDiacritics(syl);
      // Prefer strong vowel a, e, o
      for (const ch of norm) {
        if (ch === 'a' || ch === 'e' || ch === 'o') return ch;
      }
      for (const ch of norm) {
        if (ch === 'i' || ch === 'u' || ch === 'y') return ch === 'y' ? 'i' : ch;
      }
      return '';
    }

    const stressedV = mainVowelOfSyllable(stressedSyl);
    const lastV = postSyls.length > 0 ? mainVowelOfSyllable(postSyls[postSyls.length - 1]) : '';
    const assonant = lastV ? `${stressedV}-${lastV}` : stressedV;

    return { consonant, assonant, stressedWord: clean };
  }

  global.PoeticaMetrics = {
    syllabifyWord,
    analyzeVerse,
    getRhymeKeys,
    stripDiacritics
  };
})(window);
