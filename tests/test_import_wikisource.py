import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from scripts.import_wikisource import (
    extract_poem_text,
    import_manifest,
    load_manifest,
)


class ExtractPoemTextTests(unittest.TestCase):
    def test_preserves_verse_breaks_and_discards_page_extras(self):
        html = """
        <div class="mw-parser-output">
          <h2>Poema</h2>
          <p>Primera línea<br>Segunda <i>línea</i></p>
          <sup class="reference">[1]</sup>
          <div class="navbox">Enlaces de navegación</div>
          <div class="mw-references-wrap">Notas</div>
        </div>
        """

        self.assertEqual(
            extract_poem_text(html),
            "Poema\n\nPrimera línea\nSegunda línea",
        )

    def test_ignores_text_outside_article_body(self):
        html = (
            "<div>Menú</div><div class='mw-parser-output'>"
            "<p>Texto del poema</p></div><div>Pie de página</div>"
        )

        self.assertEqual(extract_poem_text(html), "Texto del poema")


class ManifestTests(unittest.TestCase):
    def write_manifest(self, entries):
        temporary_directory = tempfile.TemporaryDirectory()
        self.addCleanup(temporary_directory.cleanup)
        path = Path(temporary_directory.name) / "manifest.json"
        path.write_text(json.dumps(entries), encoding="utf-8")
        return path

    def test_requires_explicit_verified_license(self):
        manifest = [{
            "title": "Poema",
            "author": "Autora",
            "license": {
                "name": "Dominio público",
                "url": "https://example.org/license",
                "verified": False,
            },
        }]

        with self.assertRaisesRegex(ValueError, "verified: true"):
            load_manifest(self.write_manifest(manifest))

    def test_accepts_verified_entry_with_optional_period(self):
        manifest = [{
            "title": "Poema",
            "author": "Autora",
            "license": {
                "name": "Dominio público",
                "url": "https://example.org/license",
                "verified": True,
            },
        }]

        loaded = load_manifest(self.write_manifest(manifest))
        self.assertIsNone(loaded[0].get("period"))

    @patch("scripts.import_wikisource.fetch_page")
    def test_import_records_source_revision_and_verified_license(self, fetch_page):
        fetch_page.return_value = ("Verso uno\nVerso dos", 123, 456)
        manifest = [{
            "title": "Poema",
            "author": "Autora",
            "license": {
                "name": "Dominio público",
                "url": "https://example.org/license",
                "verified": True,
            },
        }]

        corpus = import_manifest(manifest, delay=0)

        self.assertEqual(corpus["schemaVersion"], "1.0.0")
        self.assertEqual(corpus["poems"][0]["id"], "eswikisource:123")
        self.assertEqual(corpus["poems"][0]["text"], "Verso uno\nVerso dos")
        self.assertEqual(corpus["poems"][0]["source"]["revisionId"], 456)
        self.assertTrue(corpus["poems"][0]["license"]["verified"])


if __name__ == "__main__":
    unittest.main()
