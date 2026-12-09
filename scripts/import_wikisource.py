#!/usr/bin/env python3
"""Optional local exporter for license-verified Wikisource pages."""

import argparse
from datetime import datetime, timezone
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen


API_URL = "https://es.wikisource.org/w/api.php"
SITE_URL = "https://es.wikisource.org/"
USER_AGENT = "poesia-corpus-importer/1.0 (educational project)"
BLOCK_TAGS = {
    "blockquote", "br", "dd", "div", "dl", "dt", "h1", "h2", "h3", "h4",
    "h5", "h6", "li", "ol", "p", "pre", "section", "ul",
}
SKIP_TAGS = {"script", "style", "table", "sup"}
SKIP_CLASSES = {
    "authority-control", "catlinks", "infobox", "metadata", "mw-editsection",
    "mw-references-wrap", "navbox", "noprint", "reference", "references",
}
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
}


class PoemHTMLParser(HTMLParser):
    """Extract readable text from MediaWiki's article body."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.stack = []
        self.found_content = False
        self.content_closed = False

    def handle_starttag(self, tag, attrs):
        if self.content_closed:
            return
        classes = set(dict(attrs).get("class", "").split())
        if not self.found_content:
            if tag == "div" and "mw-parser-output" in classes:
                self.found_content = True
                self.stack.append((tag, False, True))
            return

        skipped = (
            any(item[1] for item in self.stack)
            or tag in SKIP_TAGS
            or bool(classes & SKIP_CLASSES)
        )
        if not skipped and tag in BLOCK_TAGS:
            self.parts.append("\n")
        if tag not in VOID_TAGS:
            self.stack.append((tag, skipped, False))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID_TAGS:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if not self.found_content or self.content_closed:
            return
        index = next(
            (i for i in range(len(self.stack) - 1, -1, -1)
             if self.stack[i][0] == tag),
            None,
        )
        if index is None:
            return
        closing = self.stack[index:]
        is_root = any(item[2] for item in closing)
        is_skipped = any(item[1] for item in self.stack[:index + 1])
        if not is_skipped and tag in BLOCK_TAGS:
            self.parts.append("\n")
        del self.stack[index:]
        if is_root:
            self.content_closed = True

    def handle_data(self, data):
        if (
            self.found_content
            and not self.content_closed
            and not any(item[1] for item in self.stack)
        ):
            self.parts.append(data)

    def get_text(self):
        text = "".join(self.parts).replace("\xa0", " ").replace("\u200b", "")
        lines = [
            re.sub(r"[ \t\f\v]+", " ", line).strip()
            for line in text.splitlines()
        ]
        normalized = []
        for line in lines:
            if line:
                normalized.append(line)
            elif normalized and normalized[-1] != "":
                normalized.append("")
        while normalized and not normalized[-1]:
            normalized.pop()
        return "\n".join(normalized)


def extract_poem_text(html):
    parser = PoemHTMLParser()
    parser.feed(html)
    parser.close()
    return parser.get_text()


def load_manifest(path):
    try:
        manifest = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise ValueError(f"No se pudo leer el manifiesto {path}: {error}") from error
    if not isinstance(manifest, list) or not manifest:
        raise ValueError("El manifiesto debe ser una lista JSON no vacía.")

    seen_titles = set()
    for index, entry in enumerate(manifest, start=1):
        if not isinstance(entry, dict):
            raise ValueError(f"La entrada {index} debe ser un objeto JSON.")
        title, author = entry.get("title"), entry.get("author")
        if not isinstance(title, str) or not title.strip():
            raise ValueError(f"La entrada {index} necesita un título.")
        if not isinstance(author, str) or not author.strip():
            raise ValueError(f"La entrada {index} ({title}) necesita autor.")
        key = title.strip().casefold()
        if key in seen_titles:
            raise ValueError(f"Título duplicado en el manifiesto: {title}")
        seen_titles.add(key)

        license_info = entry.get("license")
        if (
            not isinstance(license_info, dict)
            or not isinstance(license_info.get("name"), str)
            or not license_info["name"].strip()
            or not isinstance(license_info.get("url"), str)
            or not license_info["url"].startswith("https://")
            or license_info.get("verified") is not True
        ):
            raise ValueError(
                f"La entrada {index} ({title}) requiere una licencia con "
                "name, URL HTTPS y verified: true."
            )
        if entry.get("period") is not None and not isinstance(entry["period"], str):
            raise ValueError(f"El periodo de {title} debe ser texto o null.")
    return manifest


def fetch_page(title, delay):
    params = urlencode({
        "action": "parse",
        "format": "json",
        "formatversion": "2",
        "page": title,
        "prop": "text|revid",
    })
    request = Request(
        f"{API_URL}?{params}",
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
    )
    for attempt in range(4):
        try:
            with urlopen(request, timeout=30) as response:
                payload = json.load(response)
            break
        except HTTPError as error:
            retryable = error.code == 429 or 500 <= error.code < 600
            if not retryable or attempt == 3:
                raise RuntimeError(f"Error HTTP {error.code} al solicitar «{title}».") from error
            retry_after = error.headers.get("Retry-After")
            time.sleep(float(retry_after) if retry_after else 2 ** attempt)
        except (URLError, TimeoutError) as error:
            if attempt == 3:
                raise RuntimeError(f"No se pudo conectar con Wikisource: {error}") from error
            time.sleep(2 ** attempt)
    else:
        raise RuntimeError(f"No se pudo obtener «{title}» de Wikisource.")

    if delay:
        time.sleep(delay)
    if "error" in payload:
        raise RuntimeError(payload["error"].get("info", "Error de la API"))
    parsed = payload.get("parse", {})
    text = extract_poem_text(parsed.get("text", ""))
    if not text or not parsed.get("pageid") or not parsed.get("revid"):
        raise RuntimeError(f"No se encontró texto o revisión para «{title}».")
    return text, parsed["pageid"], parsed["revid"]


def source_page_url(title):
    title = title.strip().replace(" ", "_")
    return f"{SITE_URL}wiki/{quote(title, safe='()')}"


def import_manifest(manifest, delay):
    poems, seen_ids = [], set()
    for index, entry in enumerate(manifest, start=1):
        title = entry["title"].strip()
        print(f"[{index}/{len(manifest)}] Importando {title}", file=sys.stderr)
        text, page_id, revision_id = fetch_page(title, delay)
        if page_id in seen_ids:
            raise ValueError(f"Wikisource devolvió la misma página más de una vez: {title}")
        seen_ids.add(page_id)
        poems.append({
            "id": f"eswikisource:{page_id}",
            "title": title,
            "author": entry["author"].strip(),
            "period": entry.get("period"),
            "text": text,
            "license": entry["license"],
            "source": {
                "url": source_page_url(title),
                "pageId": page_id,
                "revisionId": revision_id,
                "retrievedAt": datetime.now(timezone.utc).isoformat().replace(
                    "+00:00", "Z"
                ),
            },
        })
    return {
        "schemaVersion": "1.0.0",
        "source": {"name": "Wikisource en español", "url": SITE_URL},
        "poems": poems,
    }


def write_json_atomic(output_path, corpus):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=output_path.parent,
            prefix=f".{output_path.name}.",
            suffix=".tmp",
            delete=False,
        ) as output_file:
            temporary_path = Path(output_file.name)
            json.dump(corpus, output_file, ensure_ascii=False, indent=2)
            output_file.write("\n")
        os.replace(temporary_path, output_path)
    finally:
        if temporary_path and temporary_path.exists():
            temporary_path.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("data/poems.json"))
    parser.add_argument("--delay", type=float, default=1.0)
    args = parser.parse_args()
    if args.delay < 0:
        parser.error("--delay no puede ser negativo.")
    try:
        corpus = import_manifest(load_manifest(args.manifest), args.delay)
        write_json_atomic(args.output, corpus)
    except (ValueError, RuntimeError, OSError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    print(f"Se guardaron {len(corpus['poems'])} poemas en {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
