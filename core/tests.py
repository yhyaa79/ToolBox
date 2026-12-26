import json
from pathlib import Path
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
