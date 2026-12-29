import json
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from django.conf import settings
from django.test import SimpleTestCase


class ToolDirectoryTests(SimpleTestCase):
    def setUp(self):
        self.tools = json.loads((Path(settings.BASE_DIR) / 'static/js/tools/manifest.json').read_text())['tools']

    def test_routes_are_unique_and_modules_exist(self):
        slugs = [tool['slug'] for tool in self.tools]
        self.assertEqual(len(slugs), len(set(slugs)), 'Two cards must never open the same tool route')
        for tool in self.tools:
            with self.subTest(tool=tool['slug']):
                self.assertTrue((Path(settings.BASE_DIR) / 'static' / tool['module']).is_file())

    def test_every_registered_tool_has_correct_page_heading(self):
        for tool in self.tools:
            with self.subTest(tool=tool['slug']):
                response = self.client.get(f"/tool/{tool['slug']}/")
                self.assertEqual(response.status_code, 200)
                self.assertContains(response, tool['title'])

    def test_home_and_help_explain_current_flow(self):
        self.assertContains(self.client.get('/'), 'جستجو در ابزارها')
        self.assertContains(self.client.get('/help/'), 'دریافت نتیجه')

    def test_extension_download_starts_with_selected_tool(self):
        self.assertContains(self.client.get('/tool/aspect-ratio/'), '/extension/aspect-ratio/')
        self.assertContains(self.client.get('/extension/aspect-ratio/'), 'value="aspect-ratio"')
        response = self.client.get('/extension/aspect-ratio/download.zip')
        self.assertEqual(response['Content-Type'], 'application/zip')
        with ZipFile(BytesIO(response.content)) as archive:
            manifest = json.loads(archive.read('manifest.json'))
            self.assertEqual(manifest['manifest_version'], 3)
            self.assertIn(manifest['action']['default_popup'], archive.namelist())
            self.assertNotIn('host_permissions', manifest)
            for dependency in ('collection-input.js', 'collection-specs.js', 'result-scroll.js', 'result-report.js'):
                self.assertIn('static/js/core/' + dependency, archive.namelist())
            catalog = json.loads(archive.read('static/js/tools/manifest.json'))['tools']
            self.assertEqual(catalog[0]['slug'], 'aspect-ratio')
            self.assertIn('scientific-calculator', {tool['slug'] for tool in catalog})
            for tool in catalog:
                self.assertIn('static/' + tool['module'], archive.namelist())

    def test_extension_rejects_unavailable_tools(self):
        for slug in ('video-compress', 'unknown-tool'):
            self.assertEqual(self.client.get(f'/extension/{slug}/download.zip').status_code, 404)
            self.assertNotContains(self.client.get(f'/tool/{slug}/'), 'class="icon-btn tool-extension"')
