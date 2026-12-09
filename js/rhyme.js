/**
 * ============================================================================
 * rhyme.js — Buscador de rimas en español y enlace a Goodrae (RAE)
 * ============================================================================
 * Responsabilidades:
 *  1. Construir enlaces directos al diccionario inverso Goodrae (RAE) usando
 *     comodines (*terminación).
 *  2. Consultar la API pública de Datamuse en español (v=es) filtrando por
 *     patrón de terminación (sp=*...) y temática opcional (topics=...).
 *  3. Filtrar estrictamente en el cliente los resultados para evitar palabras
 *     en inglés o ruido de baja frecuencia, y comprobar la rima consonante o
 *     asonante exacta en español.
 *  4. Ofrecer un léxico poético local de respaldo si no hay conexión.
 * ============================================================================
 */
(function (global) {
  'use strict';

  /** Léxico poético de respaldo para uso sin conexión o resultados escasos. */
  const FALLBACK_WORDS = [
    'amor', 'dolor', 'calor', 'color', 'flor', 'fulgor', 'clamor', 'temor', 'rumor', 'esplendor',
    'cielo', 'vuelo', 'suelo', 'duelo', 'anhelo', 'consuelo', 'velo', 'hielo', 'desvelo',
    'mar', 'soñar', 'cantar', 'mirar', 'amar', 'callar', 'llorar', 'volar', 'brillar', 'esperar',
    'vida', 'herida', 'despedida', 'escondida', 'perdida', 'dormida', 'encendida',
    'noche', 'derroche', 'broche', 'reproche',
    'luna', 'cuna', 'fortuna', 'laguna', 'bruma', 'espuma', 'pluma',
    'sol', 'arrebol', 'crisol', 'farol', 'caracol',
    'alma', 'calma', 'palma', 'alba', 'salva',
    'viento', 'aliento', 'momento', 'lamento', 'pensamiento', 'sentimiento', 'ciento', 'acento',
    'arena', 'pena', 'serena', 'cadena', 'azucena', 'llena', 'suena', 'amena',
    'camino', 'destino', 'divino', 'pino', 'molino', 'cristalino', 'peregrino',
    'luz', 'cruz', 'andaluz', 'capuz',
    'sombra', 'alfombra', 'nombra', 'asombra',
    'estrella', 'huella', 'bella', 'centella', 'aquella', 'doncella',
    'río', 'frío', 'rocío', 'sombrío', 'vacío', 'brío', 'mío',
    'tiempo', 'templo', 'ejemplo', 'contemplo',
    'corazón', 'razón', 'canción', 'pasión', 'ilusión', 'emoción', 'ocasión',
    'tarde', 'arde', 'cobarde', 'alarde',
    'mañana', 'ventana', 'campana', 'lejana', 'temprana', 'fontana',
    'agua', 'fragua', 'enagua', 'piragua',
    'bosque', 'enrosque', 'toque', 'enfoque',
    'fuego', 'ruego', 'luego', 'sosiego', 'ciego', 'juego',
    'silencio', 'presencio', 'reverencio',
    'esperanza', 'danza', 'bonanza', 'mudanza', 'alabanza', 'distancia'
  ];

  function buildGoodraeUrl(word, rhymeMode) {
    const metrics = global.PoeticaMetrics;
    if (!word) return 'https://recursosdidacticos.es/goodrae/';
    const keys = metrics.getRhymeKeys(word);
    if (rhymeMode === 'assonante' && keys.assonant) {
      // Goodrae supports wildcard * and _
      const parts = keys.assonant.split('-');
      const pattern = parts.length === 2 ? `*${parts[0]}*${parts[1]}` : `*${parts[0]}`;
      return `https://recursosdidacticos.es/goodrae/busqueda.php?buscar=${encodeURIComponent(pattern)}`;
    }
    const ending = keys.consonant || word.slice(-3);
    return `https://recursosdidacticos.es/goodrae/busqueda.php?buscar=${encodeURIComponent('*' + ending)}`;
  }

  function buildDatamusePattern(keys, rhymeMode) {
    if (rhymeMode === 'asonante') {
      if (!keys.assonant) return '';
      const parts = keys.assonant.split('-');
      if (parts.length === 2) {
        return `*${parts[0]}*${parts[1]}`;
      }
      return `*${parts[0]}*`;
    }
    if (!keys.consonant) return '';
    return `*${keys.consonant}`;
  }

  /**
   * Extrae la frecuencia por millón desde las etiquetas `tags` de Datamuse (`f:12.3`).
   */
  function parseFrequency(tags) {
    if (!Array.isArray(tags)) return null;
    for (const t of tags) {
      if (typeof t === 'string' && t.startsWith('f:')) {
        const val = parseFloat(t.slice(2));
        if (!Number.isNaN(val)) return val;
      }
    }
    return null;
  }

  /**
   * Descarta grafías ajenas al español estándar y ruido de muy baja frecuencia.
   */
  function isLikelySpanishWord(word, freq) {
    // Rechazar letras y dígrafos impropios del español patrimonial
    if (/[kw]/i.test(word)) return false;
    if (/(sh|th|wh|ck|ph|ght|tion|tt|ss|ff|pp|gg|bb|dd|zz)/i.test(word)) return false;
    // Las palabras españolas terminan en vocal o en d, l, n, r, s, z, x, j, y
    if (!/[a-záéíóúüñçdlnrszxjy]$/i.test(word)) return false;
    // Filtrar ruido residual de corpus web (frecuencia < 0.05 por millón)
    if (freq !== null && freq < 0.05) return false;
    return true;
  }

  async function fetchRhymes({ word, rhymeMode, topic }) {
    const metrics = global.PoeticaMetrics;
    const cleanWord = (word || '').trim().toLowerCase().replace(/[^a-záéíóúüïñç]/g, '');
    if (!cleanWord) {
      return { words: [], endingLabel: '—', source: 'none' };
    }

    const keys = metrics.getRhymeKeys(cleanWord);
    const mode = rhymeMode === 'libre' ? 'consonante' : rhymeMode;
    const endingLabel =
      mode === 'asonante'
        ? `Asonante: ${keys.assonant || '—'}`
        : `Consonante: -${keys.consonant || '—'}`;

    const pattern = buildDatamusePattern(keys, mode);
    const cleanTopic = (topic || '').trim().toLowerCase();

    let apiWords = [];
    let source = 'datamuse';

    try {
      if (pattern) {
        let u = `https://api.datamuse.com/words?v=es&sp=${encodeURIComponent(pattern)}&md=f&max=100`;
        if (cleanTopic) {
          u += `&topics=${encodeURIComponent(cleanTopic)}`;
        }
        const resp = await fetch(u);
        if (resp.ok) {
          const list = await resp.json();
          if (Array.isArray(list)) apiWords = list;
        }
      }
    } catch (_) {
      source = 'fallback';
    }

    // Filter strictly by Spanish rhyme key and Spanish orthography/frequency
    const seen = new Set([cleanWord]);
    const results = [];

    function tryAdd(w, score, tags) {
      if (!w || typeof w !== 'string') return;
      const normalized = w.trim().toLowerCase();
      if (!normalized || normalized.includes(' ') || seen.has(normalized)) return;
      if (!/^[a-záéíóúüñç]+$/i.test(normalized)) return;

      const freq = parseFrequency(tags);
      if (tags && !isLikelySpanishWord(normalized, freq)) return;

      const wKeys = metrics.getRhymeKeys(normalized);
      const matches =
        mode === 'asonante'
          ? wKeys.assonant && wKeys.assonant === keys.assonant
          : wKeys.consonant && wKeys.consonant === keys.consonant;

      if (matches) {
        seen.add(normalized);
        const sylCount = metrics.syllabifyWord(normalized).syllables.length;
        results.push({
          word: normalized,
          syllables: sylCount,
          score: (score || 0) + (freq ? Math.min(freq, 500) : 0)
        });
      }
    }

    for (const item of apiWords) {
      tryAdd(item.word, item.score, item.tags);
    }

    // Supplement with fallback curated lexicon if few results
    if (results.length < 8) {
      for (const fw of FALLBACK_WORDS) {
        tryAdd(fw, 1);
      }
      if (apiWords.length === 0 && results.length > 0) {
        source = 'fallback';
      }
    }

    // Sort by score descending, then alphabetically
    results.sort((a, b) => b.score - a.score || a.word.localeCompare(b.word, 'es'));

    return {
      words: results.slice(0, 60),
      endingLabel,
      source
    };
  }

  global.PoeticaRhyme = {
    buildGoodraeUrl,
    fetchRhymes
  };
})(window);
