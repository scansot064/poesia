/**
 * ============================================================================
 * stanzas.js — Catálogo de estrofas españolas y evaluación métrica orientativa
 * ============================================================================
 * Define las formas poéticas disponibles (verso libre, cuarteto, serventesio,
 * redondilla, cuarteta, copla, pareado, terceto, lira, quintilla, sexteto,
 * octava real, décima espinela, soneto clásico, romance y haiku) junto con
 * su descripción educativa, ejemplo y esquema.
 *
 * La evaluación es orientativa y no categórica: señala si el poema sigue el
 * canon seleccionado sin impedir la libertad creativa del autor.
 * ============================================================================
 */
(function (global) {
  'use strict';

  /** Diccionario de estrofas y formas métricas soportadas. */
  const STANZAS = {
    libre: {
      id: 'libre',
      name: 'Verso libre',
      schemeLabel: 'Libre',
      defaultRhyme: 'libre',
      verseCount: null,
      syllables: null,
      scheme: null,
      description:
        'Composición sin sujeción a medida silábica ni rima fija. Prima el ritmo interno, la imagen y la libertad expresiva.',
      sampleTitle: 'Paisaje abierto',
      sample:
        'Cae la tarde lenta sobre los tejados,\ncomo una hoja de oro antiguo\nque el viento no se atreve a nombrar.'
    },
    cuarteto: {
      id: 'cuarteto',
      name: 'Cuarteto',
      schemeLabel: 'ABBA',
      defaultRhyme: 'consonante',
      verseCount: 4,
      syllables: [11, 11, 11, 11],
      scheme: ['A', 'B', 'B', 'A'],
      repeatable: true,
      description:
        'Estrofa de cuatro versos de arte mayor (normalmente endecasílabos, 11 sílabas) con rima consonante abrazada (ABBA).',
      sampleTitle: 'A la noche',
      sample:
        'En el silencio solo se escuchaba\nel dulce canto de la noche pura,\nmientras la luna llena con ternura\nel huerto antiguo donde el viento estaba.'
    },
    serventesio: {
      id: 'serventesio',
      name: 'Serventesio',
      schemeLabel: 'ABAB',
      defaultRhyme: 'consonante',
      verseCount: 4,
      syllables: [11, 11, 11, 11],
      scheme: ['A', 'B', 'A', 'B'],
      repeatable: true,
      description:
        'Estrofa de cuatro versos de arte mayor (endecasílabos, 11 sílabas) con rima consonante cruzada o alterna (ABAB).',
      sampleTitle: 'Caminante',
      sample:
        'Caminante, no hay camino que te espere,\nsolo huellas de luz sobre la arena;\nel mar borra el ayer cuando se muere\ny en cada ola la esperanza suena.'
    },
    redondilla: {
      id: 'redondilla',
      name: 'Redondilla',
      schemeLabel: 'abba',
      defaultRhyme: 'consonante',
      verseCount: 4,
      syllables: [8, 8, 8, 8],
      scheme: ['a', 'b', 'b', 'a'],
      repeatable: true,
      description:
        'Estrofa de cuatro versos octosílabos (8 sílabas, arte menor) con rima consonante abrazada (abba). Muy usada en el teatro clásico.',
      sampleTitle: 'Sombra y luz',
      sample:
        'Hombres necios que acusáis\na la mujer sin razón,\nsin ver que sois la ocasión\nde lo mismo que culpáis.'
    },
    cuarteta: {
      id: 'cuarteta',
      name: 'Cuarteta',
      schemeLabel: 'abab',
      defaultRhyme: 'consonante',
      verseCount: 4,
      syllables: [8, 8, 8, 8],
      scheme: ['a', 'b', 'a', 'b'],
      repeatable: true,
      description:
        'Estrofa de cuatro versos octosílabos (8 sílabas) con rima consonante alterna (abab).',
      sampleTitle: 'Luz de abril',
      sample:
        'Luz del alba en la ventana,\nagua clara en el sendero,\ncanta alegre la mañana\nen la voz del jilguero.'
    },
    copla: {
      id: 'copla',
      name: 'Copla',
      schemeLabel: '-a-a',
      defaultRhyme: 'asonante',
      verseCount: 4,
      syllables: [8, 8, 8, 8],
      scheme: ['-', 'a', '-', 'a'],
      repeatable: true,
      description:
        'Estrofa popular de cuatro versos octosílabos (8 sílabas). Riman en asonante los pares (2.º y 4.º) y quedan sueltos los impares.',
      sampleTitle: 'Copla del camino',
      sample:
        'A la orilla de aquel río\nme puse a mirar el agua,\ny vi pasar mis recuerdos\ncomo nubes de la nada.'
    },
    seguidilla: {
      id: 'seguidilla',
      name: 'Seguidilla',
      schemeLabel: '-a-a',
      defaultRhyme: 'asonante',
      verseCount: 4,
      syllables: [7, 5, 7, 5],
      scheme: ['-', 'a', '-', 'a'],
      repeatable: true,
      description:
        'Estrofa de cuatro versos: heptasílabos los impares, pentasílabos los pares; estos últimos riman en asonante.',
      sampleTitle: 'Seguidilla del agua',
      sample:
        'Por la cuesta sombría\nCanta la fuente\nCruza lento el camino\nbajo la nieve.'
    },
    seguidilla_compuesta: {
      id: 'seguidilla_compuesta',
      name: 'Seguidilla compuesta',
      schemeLabel: '-a-a-b-b',
      defaultRhyme: 'asonante',
      verseCount: 7,
      syllables: [7, 5, 7, 5, 5, 7, 5],
      scheme: ['-', 'a', '-', 'a', 'b', '-', 'b'],
      repeatable: true,
      description:
        'Seguidilla de siete versos: añade a la simple dos pentasílabos asonantes separados por un heptasílabo suelto.',
      sampleTitle: 'Seguidilla compuesta',
      sample:
        'Por la cuesta sombría\nCanta la fuente\nCruza lento el camino\nbajo la nieve\nSuena guitarra\nluna guarda el silencio\nbajo las ramas.'
    },
    pareado: {
      id: 'pareado',
      name: 'Pareado',
      schemeLabel: 'AA',
      defaultRhyme: 'consonante',
      verseCount: 2,
      syllables: null,
      scheme: ['A', 'A'],
      repeatable: true,
      description:
        'Estrofa de dos versos que riman entre sí (AA o aa). Pueden tener cualquier medida, aunque suelen compartir el número de sílabas.',
      sampleTitle: 'Breve sentencia',
      sample:
        'Todo pasa y todo queda,\npero lo nuestro es pasar por la vereda.'
    },
    terceto: {
      id: 'terceto',
      name: 'Terceto',
      schemeLabel: 'ABA',
      defaultRhyme: 'consonante',
      verseCount: 3,
      syllables: [11, 11, 11],
      scheme: ['A', 'B', 'A'],
      repeatable: true,
      description:
        'Estrofa de tres versos de arte mayor (11 sílabas), normalmente con rima consonante ABA (o encadenados ABA BCB CDC).',
      sampleTitle: 'Terceto',
      sample:
        'Yo quiero ser llorando el hortelano\nde la tierra que ocupas y estercolas,\ncompañero del alma, tan temprano.'
    },
    lira: {
      id: 'lira',
      name: 'Lira',
      schemeLabel: 'aBabB',
      defaultRhyme: 'consonante',
      verseCount: 5,
      syllables: [7, 11, 7, 7, 11],
      scheme: ['a', 'B', 'a', 'b', 'B'],
      repeatable: true,
      description:
        'Estrofa de cinco versos que combina heptasílabos (7) y endecasílabos (11) con esquema aBabB y rima consonante.',
      sampleTitle: 'Vida retirada',
      sample:
        '¡Qué descansada vida\nla del que huye del mundanal rüido,\ny sigue la escondida\nsenda, por donde han ido\nlos pocos sabios que en el mundo han sido!'
    },
    quintilla: {
      id: 'quintilla',
      name: 'Quintilla',
      schemeLabel: 'ababa',
      defaultRhyme: 'consonante',
      verseCount: 5,
      syllables: [8, 8, 8, 8, 8],
      scheme: ['a', 'b', 'a', 'b', 'a'],
      repeatable: true,
      description:
        'Estrofa de cinco versos de arte menor (8 sílabas) con dos rimas consonantes, sin tres versos seguidos con la misma rima.',
      sampleTitle: 'Quintilla',
      sample:
        'En el bosque silencioso\ncanta el viento su canción,\ny en el cielo luminoso\nse despierta el corazón\ncon un brillo generoso.'
    },
    sexteto: {
      id: 'sexteto',
      name: 'Sexteto',
      schemeLabel: 'ABABCC',
      defaultRhyme: 'consonante',
      verseCount: 6,
      syllables: [11, 11, 11, 11, 11, 11],
      scheme: ['A', 'B', 'A', 'B', 'C', 'C'],
      repeatable: true,
      description:
        'Estrofa de seis versos endecasílabos (11 sílabas) con rima consonante, frecuentemente con esquema ABABCC.',
      sampleTitle: 'Sexteto de otoño',
      sample:
        'Cae la hoja dorada en la pradera,\nel río lleva sueños de montaña,\nla brisa anuncia ya que el frío espera\ny cubre de neblina la cabaña;\nmientras la tarde apaga su fulgor,\nrenace en el silencio un nuevo amor.'
    },
    octava_real: {
      id: 'octava_real',
      name: 'Octava real',
      schemeLabel: 'ABABABCC',
      defaultRhyme: 'consonante',
      verseCount: 8,
      syllables: [11, 11, 11, 11, 11, 11, 11, 11],
      scheme: ['A', 'B', 'A', 'B', 'A', 'B', 'C', 'C'],
      repeatable: true,
      description:
        'Estrofa épica de ocho versos endecasílabos (11 sílabas) con rima consonante ABABABCC.',
      sampleTitle: 'Octava',
      sample:
        'Cerca del Tajo en soledad amena\nde verdes sauces hay una espesura,\ntoda de yedra revestida y llena,\nque por el tronco va hasta la altura,\ny así la teje arriba y encadena,\nque el sol no halla paso a la verdura;\nel agua baña el prado con sonido\nalegrando la vista y el oído.'
    },
    decima: {
      id: 'decima',
      name: 'Décima espinela',
      schemeLabel: 'abbaaccddc',
      defaultRhyme: 'consonante',
      verseCount: 10,
      syllables: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8],
      scheme: ['a', 'b', 'b', 'a', 'a', 'c', 'c', 'd', 'd', 'c'],
      repeatable: true,
      description:
        'Estrofa de diez versos octosílabos (8 sílabas) con rima consonante abbaaccddc y una pausa de sentido tras el cuarto verso.',
      sampleTitle: 'Décima',
      sample:
        'Suele decirme la gente\nque en parte sabe mi mal,\nque la causa principal\nse me ve escrita en la frente;\ny aunque hago de valiente,\nluego mi lengua desliza\nlo que el alma martiriza,\nporque no puede callar\nquien aprende a suspirar\ncuando la pena atiza.'
    },
    soneto: {
      id: 'soneto',
      name: 'Soneto clásico',
      schemeLabel: 'ABBA ABBA CDC DCD',
      defaultRhyme: 'consonante',
      verseCount: 14,
      syllables: [11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11],
      scheme: ['A', 'B', 'B', 'A', 'A', 'B', 'B', 'A', 'C', 'D', 'C', 'D', 'C', 'D'],
      description:
        'Composición de catorce versos endecasílabos (11 sílabas) divididos en dos cuartetos (ABBA ABBA) y dos tercetos (CDC DCD o CDE CDE).',
      sampleTitle: 'Soneto de prueba',
      sample:
        'Un soneto me manda hacer Violante\nque en mi vida me he visto en tanto aprieto;\ncatorce versos dicen que es soneto:\nburla burlando van los tres delante.\n\nYo pensé que no hallara consonante\ny estoy a la mitad de otro cuarteto,\nmas si me veo en el primer terceto,\nno hay cosa en los cuartetos que me espante.\n\nPor el primer terceto voy entrando,\ny parece que entré con pie derecho,\npues fin con este verso le voy dando.\n\nYa estoy en el segundo, y aun sospecho\nque voy los trece versos acabando;\ncontad si son catorce, y está hecho.'
    },
    romance: {
      id: 'romance',
      name: 'Romance',
      schemeLabel: '-a-a-a-a…',
      defaultRhyme: 'asonante',
      verseCount: null,
      syllables: [8],
      scheme: ['-', 'a'],
      repeating: true,
      description:
        'Serie indefinida de versos octosílabos (8 sílabas) con rima asonante en los versos pares y sueltos los impares.',
      sampleTitle: 'Romance de la luna',
      sample:
        'La luna vino a la fragua\ncon su polisón de nardos.\nEl niño la mira mira.\nEl niño la está mirando.\nEn el aire conmovido\nmueve la luna sus brazos.'
    },
    haiku: {
      id: 'haiku',
      name: 'Haiku',
      schemeLabel: '5-7-5 (sin rima)',
      defaultRhyme: 'libre',
      verseCount: 3,
      syllables: [5, 7, 5],
      scheme: ['-', '-', '-'],
      description:
        'Poema breve de origen japonés formado por tres versos de 5, 7 y 5 sílabas sin rima, centrado en un instante de la naturaleza.',
      sampleTitle: 'Haiku del alba',
      sample:
        'Noche serena,\nbrilla la gota fresca\nsobre la hoja.'
    }
  };

  /**
   * Evalúa los versos analizados frente a la estrofa y el tipo de rima elegidos.
   * Devuelve una guía orientativa por verso y un resumen general no categórico.
   */
  function evaluatePoem(
    analyzedLines,
    stanzaId,
    rhymeMode,
    customStanza,
    syllableTolerance = 0
  ) {
    const stanza =
      stanzaId === 'custom' && customStanza
        ? customStanza
        : STANZAS[stanzaId] || STANZAS.libre;
    const metrics = global.PoeticaMetrics;

    const verses = analyzedLines.filter((l) => !l.isBlank);
    const totalVerses = verses.length;
    const poemStanzas = [];
    let currentStanza = [];
    analyzedLines.forEach((line) => {
      if (line.isBlank) {
        if (currentStanza.length > 0) {
          poemStanzas.push(currentStanza);
          currentStanza = [];
        }
      } else {
        currentStanza.push(line);
      }
    });
    if (currentStanza.length > 0) poemStanzas.push(currentStanza);

    const stanzaGroups = stanza.repeatable && stanza.verseCount
      ? poemStanzas.flatMap((poemStanza) => {
          const groups = [];
          for (let i = 0; i < poemStanza.length; i += stanza.verseCount) {
            groups.push(poemStanza.slice(i, i + stanza.verseCount));
          }
          return groups;
        })
      : [verses];
    const verseEntries = stanza.repeatable
      ? stanzaGroups.flatMap((group, stanzaIndex) =>
          group.map((verse, stanzaVerseIndex) => ({
            verse,
            stanzaIndex,
            stanzaVerseIndex
          }))
        )
      : verses.map((verse, stanzaVerseIndex) => ({
          verse,
          stanzaIndex: 0,
          stanzaVerseIndex
        }));

    // Rhyme labels restart for each independent stanza.
    const rhymeGroupsByStanza = new Map();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    const verseResults = verseEntries.map((entry, idx) => {
      const { verse: v, stanzaIndex, stanzaVerseIndex } = entry;
      const keys = metrics.getRhymeKeys(v.lastWord);
      const activeRhymeMode = stanza.rhymeModes
        ? stanza.rhymeModes[stanzaVerseIndex]
        : rhymeMode;
      const activeKey =
        activeRhymeMode === 'asonante'
          ? keys.assonant
          : activeRhymeMode === 'consonante'
            ? keys.consonant
            : '';

      let detectedLetter = '—';
      if (activeKey) {
        if (!rhymeGroupsByStanza.has(stanzaIndex)) {
          rhymeGroupsByStanza.set(stanzaIndex, new Map());
        }
        const rhymeGroups = rhymeGroupsByStanza.get(stanzaIndex);
        const rhymeKey = `${activeRhymeMode}:${activeKey}`;
        if (!rhymeGroups.has(rhymeKey)) {
          rhymeGroups.set(rhymeKey, rhymeGroups.size);
        }
        const letterIdx = rhymeGroups.get(rhymeKey);
        const baseChar = alphabet[letterIdx % alphabet.length];
        detectedLetter = v.syllables <= 8 ? baseChar.toLowerCase() : baseChar;
      }

      // Expected syllable count
      let expectedSyl = null;
      const patternIndex = stanza.repeatable ? stanzaVerseIndex : idx;
      if (stanza.syllables) {
        if (stanza.repeating) {
          expectedSyl = stanza.syllables[patternIndex % stanza.syllables.length];
        } else if (patternIndex < stanza.syllables.length) {
          expectedSyl = stanza.syllables[patternIndex];
        }
      }

      const syllableOk = expectedSyl === null
        ? null
        : Math.abs(v.syllables - expectedSyl) <= syllableTolerance;

      // Expected scheme letter
      let expectedScheme = null;
      if (stanza.scheme) {
        if (stanza.repeating) {
          expectedScheme = stanza.scheme[patternIndex % stanza.scheme.length];
        } else if (patternIndex < stanza.scheme.length) {
          expectedScheme = stanza.scheme[patternIndex];
        }
      }

      return {
        verseIndex: idx,
        stanzaIndex,
        expectedSyl,
        syllableOk,
        expectedScheme,
        detectedLetter,
        rhymeKeys: keys,
        activeKey,
        rhymeMode: activeRhymeMode,
        rhymeOk: null // filled in second pass
      };
    });

    // Second pass: check rhyme against expected scheme groups
    if (stanza.scheme && (stanza.rhymeModes || rhymeMode !== 'libre')) {
      const schemeExpectedKeysByStanza = new Map();
      verseResults.forEach((vr) => {
        if (
          !vr.expectedScheme ||
          vr.expectedScheme === '-' ||
          vr.rhymeMode === 'suelto' ||
          vr.rhymeMode === 'libre'
        ) {
          vr.rhymeOk = null;
          return;
        }
        const groupKey = vr.expectedScheme.toLowerCase();
        if (!vr.activeKey) {
          vr.rhymeOk = false;
          return;
        }
        if (!schemeExpectedKeysByStanza.has(vr.stanzaIndex)) {
          schemeExpectedKeysByStanza.set(vr.stanzaIndex, new Map());
        }
        const schemeExpectedKey = schemeExpectedKeysByStanza.get(vr.stanzaIndex);
        if (!schemeExpectedKey.has(groupKey)) {
          schemeExpectedKey.set(groupKey, {
            activeKey: vr.activeKey,
            rhymeMode: vr.rhymeMode
          });
          vr.rhymeOk = true;
        } else {
          const expected = schemeExpectedKey.get(groupKey);
          vr.rhymeOk =
            expected.rhymeMode === vr.rhymeMode &&
            expected.activeKey === vr.activeKey;
        }
      });
    }

    // Overall gentle canon status
    let statusType = 'neutral';
    let statusText = 'Verso libre';

    if (totalVerses === 0) {
      statusType = 'neutral';
      statusText = 'Listo para escribir';
    } else if (stanza.id === 'libre') {
      statusType = 'neutral';
      statusText = `${totalVerses} ${totalVerses === 1 ? 'verso' : 'versos'} · Creación libre`;
    } else {
      const sylChecks = verseResults.filter((r) => r.syllableOk !== null);
      const sylPassed = sylChecks.filter((r) => r.syllableOk).length;
      const rhymeChecks = verseResults.filter((r) => r.rhymeOk !== null);
      const rhymePassed = rhymeChecks.filter((r) => r.rhymeOk).length;
      const incompleteStanzas = stanza.repeatable && stanza.verseCount
        ? stanzaGroups.filter((group) => group.length !== stanza.verseCount).length
        : 0;
      const countOk = !stanza.verseCount || (stanza.repeatable
        ? incompleteStanzas === 0
        : totalVerses === stanza.verseCount);

      if (
        countOk &&
        sylPassed === sylChecks.length &&
        rhymePassed === rhymeChecks.length
      ) {
        statusType = 'ok';
        const toleranceLabel = syllableTolerance > 0
          ? ` (±${syllableTolerance} sílaba)`
          : '';
        statusText = `Cumple el canon de ${stanza.name.toLowerCase()}${toleranceLabel}`;
      } else {
        statusType = 'warn';
        const parts = [];
        if (incompleteStanzas > 0) {
          parts.push(
            `${incompleteStanzas} ${incompleteStanzas === 1 ? 'estrofa incompleta' : 'estrofas incompletas'}`
          );
        } else if (
          !stanza.repeatable &&
          stanza.verseCount &&
          totalVerses !== stanza.verseCount
        ) {
          parts.push(`${totalVerses}/${stanza.verseCount} versos`);
        }
        if (sylChecks.length > 0 && sylPassed < sylChecks.length) {
          parts.push(`métrica ${sylPassed}/${sylChecks.length}`);
        }
        if (rhymeChecks.length > 0 && rhymePassed < rhymeChecks.length) {
          parts.push(`rima ${rhymePassed}/${rhymeChecks.length}`);
        }
        statusText = `Variación libre (${parts.join(' · ')})`;
      }
    }

    return {
      stanza,
      verseResults,
      statusType,
      statusText,
      totalVerses
    };
  }

  global.PoeticaStanzas = {
    STANZAS,
    evaluatePoem
  };
})(window);
