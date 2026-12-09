/**
 * Fetch poem listings and page text directly from Spanish Wikisource.
 */
(function (global) {
  'use strict';

  const API_URL = 'https://es.wikisource.org/w/api.php';
  const BLOCK_TAGS = new Set([
    'BLOCKQUOTE', 'DD', 'DIV', 'DL', 'DT', 'H1', 'H2', 'H3', 'H4', 'H5',
    'H6', 'LI', 'OL', 'P', 'PRE', 'SECTION', 'TABLE', 'TBODY', 'TD', 'TFOOT',
    'TH', 'THEAD', 'TR', 'UL'
  ]);
  const SKIP_SELECTOR = [
    'script', 'style', 'sup', '#conv-idiomas', '.authority-control', '.catlinks',
    '.mw-cite-backlink', '.mw-editsection', '.mw-references-wrap', '.navbox',
    '.noprint', '.pagenum', '.references', '.ws-noexport'
  ].join(',');
  const NON_WORK_PREFIXES = [
    'Autor:', 'Categoría:', 'Archivo:', 'Índice:', 'Discusión:', 'Especial:',
    'Media:', 'MediaWiki:', 'Plantilla:', 'Portal:', 'Wikisource:'
  ];

  async function requestApi(params) {
    const query = new URLSearchParams({
      format: 'json',
      formatversion: '2',
      origin: '*',
      ...params
    });
    const response = await fetch(`${API_URL}?${query}`);
    if (!response.ok) {
      throw new Error(`Wikisource respondió HTTP ${response.status}.`);
    }

    const payload = await response.json();
    if (payload.error) {
      throw new Error(
        payload.error.info || `Error de la API de Wikisource: ${payload.error.code}.`
      );
    }
    return payload;
  }

  async function fetchPoetryCategory(authorName) {
    const params = new URLSearchParams({
      action: 'query',
      list: 'categorymembers',
      cmtitle: `Categoría:Poesías de ${authorName}`,
      cmnamespace: '0',
      cmlimit: 'max'
    });
    const works = [];
    const seen = new Set();

    while (true) {
      const requestParams = Object.fromEntries(params);
      const payload = await requestApi(requestParams);
      const members = payload.query && payload.query.categorymembers;
      (members || []).forEach((member) => {
        if (member.ns === 0 && !seen.has(member.title)) {
          seen.add(member.title);
          works.push(member.title);
        }
      });

      const continuation = payload.continue && payload.continue.cmcontinue;
      if (!continuation) break;
      params.set('cmcontinue', continuation);
      if (payload.continue.continue) {
        params.set('continue', payload.continue.continue);
      }
    }

    return works;
  }

  async function fetchAuthorPageLinks(authorName) {
    const params = new URLSearchParams({
      action: 'query',
      prop: 'links',
      titles: `Autor:${authorName}`,
      plnamespace: '0',
      pllimit: 'max'
    });
    const works = [];
    const seen = new Set();

    while (true) {
      const payload = await requestApi(Object.fromEntries(params));
      const page = (payload.query && payload.query.pages || [])[0];
      if (!page || page.missing) return [];

      (page.links || []).forEach((link) => {
        if (link.ns === 0 && !seen.has(link.title)) {
          seen.add(link.title);
          works.push(link.title);
        }
      });

      const next = payload.continue;
      if (!next || !next.plcontinue) break;
      params.set('plcontinue', next.plcontinue);
      if (next.continue) params.set('continue', next.continue);
    }

    return works;
  }

  async function fetchWorksForAuthor(authorName) {
    const categoryWorks = await fetchPoetryCategory(authorName);
    if (categoryWorks.length > 0) {
      return {
        works: categoryWorks.sort((a, b) => a.localeCompare(b, 'es')),
        listing: `Categoría «Poesías de ${authorName}»`
      };
    }

    const authorPageWorks = await fetchAuthorPageLinks(authorName);
    return {
      works: authorPageWorks.sort((a, b) => a.localeCompare(b, 'es')),
      listing: authorPageWorks.length > 0
        ? `página de autor «Autor:${authorName}»`
        : `listado de «${authorName}»`
    };
  }

  function getContentRoot(html) {
    const document = new DOMParser().parseFromString(html, 'text/html');
    const content = document.querySelector('.mw-parser-output') || document.body;
    content.querySelectorAll(SKIP_SELECTOR).forEach((element) => element.remove());
    return content;
  }

  function extractArticleLinks(html, currentTitle) {
    const content = getContentRoot(html);
    const links = new Map();
    content.querySelectorAll('a[href^="/wiki/"]').forEach((anchor) => {
      const targetTitle = decodeURIComponent(
        anchor.getAttribute('href').split(/[?#]/, 1)[0].slice('/wiki/'.length)
      ).replace(/_/g, ' ');
      const title = (anchor.getAttribute('title') || targetTitle).trim();
      if (
        !title
        || title === currentTitle
        || NON_WORK_PREFIXES.some((prefix) => targetTitle.startsWith(prefix))
        || NON_WORK_PREFIXES.some((prefix) => title.startsWith(prefix))
      ) {
        return;
      }

      const linkText = anchor.textContent.replace(/\s+/g, ' ').trim() || title;
      const leafTitle = title.split('/').pop();
      const label = title.includes('/') && leafTitle !== linkText
        ? `${leafTitle} — ${linkText}`
        : linkText;
      if (!links.has(title)) links.set(title, { title, label });
    });
    return [...links.values()].sort((a, b) => a.label.localeCompare(b.label, 'es'));
  }

  function extractText(html) {
    const content = getContentRoot(html);
    const poem = content.querySelector('.ws-poema, .poem') || content;
    const parts = [];
    let lastOutputWasBreak = false;

    function appendText(text) {
      parts.push(text);
      lastOutputWasBreak = text.replace(/[ \t\f\v]+$/g, '').endsWith('\n');
    }

    function appendBreak() {
      if (!lastOutputWasBreak) {
        parts.push('\n');
        lastOutputWasBreak = true;
      }
    }

    function readNode(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const value = node.nodeValue || '';
        if (!value.trim()) {
          if (!/[\r\n]/.test(value)) appendText(' ');
          return;
        }
        appendText(
          value
            .replace(/^[\r\n]+[ \t]*/, '')
            .replace(/[ \t]*[\r\n]+[ \t]*/g, ' ')
        );
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.tagName === 'BR') {
        parts.push('\n');
        lastOutputWasBreak = true;
        return;
      }

      const isBlock = BLOCK_TAGS.has(node.tagName);
      if (isBlock) appendBreak();
      [...node.childNodes].forEach(readNode);
      if (isBlock) appendBreak();
    }

    readNode(poem);
    const lines = parts.join('')
      .replace(/\u00a0/g, ' ')
      .replace(/\u200b/g, '')
      .split(/\r?\n/)
      .map((line) => line.replace(/[ \t\f\v]+/g, ' ').trim());
    const normalized = [];
    lines.forEach((line) => {
      if (line) {
        normalized.push(line);
      } else if (normalized.length > 0 && normalized[normalized.length - 1] !== '') {
        normalized.push('');
      }
    });
    while (normalized[normalized.length - 1] === '') normalized.pop();
    return normalized.join('\n');
  }

  function buildPageUrl(title) {
    const encodedTitle = encodeURIComponent(title.trim().replace(/ /g, '_'));
    return `https://es.wikisource.org/wiki/${encodedTitle}`;
  }

  async function fetchWork(title) {
    const payload = await requestApi({
      action: 'parse',
      page: title,
      prop: 'text|revid|displaytitle'
    });
    const parsed = payload.parse || {};
    const html = parsed.text || '';
    const resolvedTitle = parsed.title || title;
    const links = extractArticleLinks(html, resolvedTitle);
    const text = extractText(html);
    if (!text && links.length === 0) {
      throw new Error(`Wikisource no devolvió texto legible para «${title}».`);
    }
    const displayTitle = parsed.displaytitle
      ? new DOMParser().parseFromString(parsed.displaytitle, 'text/html').body.textContent.trim()
      : '';
    return {
      title: resolvedTitle.includes('/')
        ? resolvedTitle.split('/').pop().replace(/_/g, ' ')
        : displayTitle || resolvedTitle,
      text,
      links,
      revisionId: parsed.revid,
      url: buildPageUrl(resolvedTitle)
    };
  }

  global.PoeticaWikisource = {
    fetchWorksForAuthor,
    fetchWork
  };
})(window);
