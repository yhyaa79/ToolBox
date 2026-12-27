"""Integration checks for the 200 additional local professional tools."""
import json
import posixpath
import re
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from django.conf import settings
from django.test import SimpleTestCase


class ProfessionalCatalogTests(SimpleTestCase):
    def test_new_categories_are_available_to_home_and_catalog(self):
        manifest = json.loads(
            (Path(settings.BASE_DIR) / 'static/js/tools/manifest.json').read_text()
        )['tools']
        self.assertEqual(len(manifest), 500)
        additions = [t for t in manifest if '/pro-' in t['module']]
        self.assertEqual(len(additions), 200)
        categories = {t['categoryTitle'] for t in additions}
        self.assertEqual(len(categories), 8)
        response = self.client.get('/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context['tools'], manifest)
        self.assertEqual(
            {c['name'] for c in response.context['categories']},
            {t['category'] for t in manifest},
        )
        self.assertContains(response, 'js/core/app.js')

    def test_professional_extension_contains_transitive_local_imports(self):
        response = self.client.get('/extension/matrix-inverse/download.zip')
        self.assertEqual(response.status_code, 200)
        with ZipFile(BytesIO(response.content)) as archive:
            names = set(archive.namelist())
            catalog = json.loads(archive.read('static/js/tools/manifest.json'))['tools']
            self.assertEqual(catalog[0]['slug'], 'matrix-inverse')
            additions = [t for t in catalog if '/pro-' in t['module']]
            self.assertEqual(len(additions), 200)
            pending = {'static/' + t['module'] for t in additions}
            seen = set()
            while pending:
                path = pending.pop()
                if path in seen:
                    continue
                seen.add(path)
                self.assertIn(path, names)
                source = archive.read(path).decode()
                for relative in re.findall(r'from\s+[\'"](\.[^\'"]+)[\'"]', source):
                    dependency = posixpath.normpath(
                        posixpath.join(posixpath.dirname(path), relative)
                    )
                    self.assertIn(dependency, names)
                    pending.add(dependency)
            self.assertIn('static/js/tools/workbench/pro-shared.js', seen)
            self.assertIn('static/js/tools/workbench/shared.js', seen)
