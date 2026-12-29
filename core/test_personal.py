import base64
import json
from datetime import timedelta
from io import StringIO

from django.core.cache import cache
from django.core.management import call_command
from django.test import Client, SimpleTestCase, TestCase
from django.utils import timezone

from .models import SharedSnapshot
from .offline import build_catalog, dependencies


class SharingTests(TestCase):
    def setUp(self):
        cache.clear()
        self.payload = {"version": 1, "slug": "word-count", "inputs": {"text": "سلام دنیا"}, "outputs": {"words": 987}}

    def publish(self, payload=None):
        return self.client.post('/api/shares/', data=json.dumps(payload or self.payload), content_type='application/json')

    def test_exact_snapshot_roundtrip_without_recomputation_or_login(self):
        response = self.publish()
        self.assertEqual(response.status_code, 201)
        meta = response.json()
        shared = Client().get(f'/api/shares/{meta["token"]}/')
        self.assertEqual(shared.json()['snapshot'], self.payload)
        self.assertNotIn('deleteToken', shared.json())
        self.assertIn('no-store', shared['Cache-Control'])
        self.assertIn('noindex', shared['X-Robots-Tag'])
        page = self.client.get(meta['url'])
        self.assertContains(page, 'noindex,nofollow,noarchive')
        self.assertContains(page, 'شمارش کلمات')
        self.assertNotContains(page, '987')  # Content is not embedded in cached HTML.

    def test_binary_files_preserve_bytes_and_metadata(self):
        file = {'$type': 'file', 'name': 'sample.bin', 'mime': 'application/octet-stream', 'lastModified': 123, 'data': base64.b64encode(b'\x00\xff\x01').decode()}
        self.payload['inputs'] = {'file': file}
        self.payload['outputs'] = {'file': file}
        meta = self.publish().json()
        self.assertEqual(self.client.get(f'/api/shares/{meta["token"]}/').json()['snapshot'], self.payload)

    def test_revocation_requires_secret_and_csrf(self):
        meta = self.publish().json()
        path = f'/api/shares/{meta["token"]}/'
        self.assertEqual(self.client.delete(path).status_code, 403)
        self.assertEqual(Client(enforce_csrf_checks=True).delete(path, HTTP_X_DELETE_TOKEN=meta['deleteToken']).status_code, 403)
        self.assertEqual(self.client.delete(path, HTTP_X_DELETE_TOKEN=meta['deleteToken']).status_code, 200)
        self.assertEqual(self.client.get(path).status_code, 404)

    def test_expired_snapshots_unavailable_and_purgeable(self):
        meta = self.publish().json()
        SharedSnapshot.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assertEqual(self.client.get(f'/api/shares/{meta["token"]}/').status_code, 404)
        call_command('purge_shared_snapshots', stdout=StringIO())
        self.assertEqual(SharedSnapshot.objects.count(), 0)

    def test_invalid_payloads_rejected(self):
        for value in [[], {'version': 2}, {**self.payload, 'slug': 'missing'}, {**self.payload, 'outputs': []}, {**self.payload, 'outputs': {'__proto__': {'x': 1}}}, {**self.payload, 'outputs': {'x': float('nan')}}, {**self.payload, 'outputs': {'file': {'$type': 'file', 'name': 'x', 'mime': 'x', 'lastModified': 0, 'data': '!'}}}]:
            with self.subTest(value=value):
                response = self.client.post('/api/shares/', data=json.dumps(value), content_type='application/json')
                self.assertEqual(response.status_code, 400)
        self.assertEqual(SharedSnapshot.objects.count(), 0)

    def test_file_budget_and_request_budget(self):
        file = {'$type': 'file', 'name': 'x', 'mime': '', 'lastModified': 0, 'data': base64.b64encode(b'x' * (4 * 1024 * 1024 + 1)).decode()}
        self.payload['inputs'] = {'file': file}; self.payload['outputs'] = {'file': file}
        self.assertEqual(self.publish().status_code, 400)
        self.assertEqual(self.client.post('/api/shares/', data=b'x' * (12 * 1024 * 1024 + 1), content_type='application/json').status_code, 413)

    def test_rate_limit(self):
        cache.set('snapshot-rate:127.0.0.1', 20, 3600)
        self.assertEqual(self.publish().status_code, 429)
        self.assertEqual(SharedSnapshot.objects.count(), 0)

    def test_create_requires_csrf(self):
        self.assertEqual(Client(enforce_csrf_checks=True).post('/api/shares/', data=json.dumps(self.payload), content_type='application/json').status_code, 403)


class PersonalPagesTests(SimpleTestCase):
    def test_workspace_and_offline_shell(self):
        self.assertContains(self.client.get('/workspace/'), 'دفترچه‌ها')
        self.assertContains(self.client.get('/offline/fallback/'), 'برای آفلاین')
        response = self.client.get('/sw.js')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Service-Worker-Allowed'], '/')
        response.close()
        manifest = self.client.get('/toolbox.webmanifest').json()
        self.assertEqual(manifest['scope'], '/')
        self.assertEqual(manifest['start_url'], '/workspace/')

    def test_offline_packs_have_complete_local_dependencies_and_pages(self):
        catalog = build_catalog()
        self.assertEqual(len(catalog['packs']), 5)
        slugs = set()
        for pack in catalog['packs']:
            self.assertRegex(pack['version'], r'^[a-f0-9]{16}$')
            self.assertGreater(pack['bytes'], 0)
            self.assertEqual(pack['count'], len(pack['slugs']))
            assets = {asset.removeprefix('/static/') for asset in pack['assets']}
            self.assertEqual(assets, dependencies(assets))
            self.assertIn('js/core/personal-store.js', assets)
            self.assertIn('js/core/snapshot.js', assets)
            self.assertIn('css/workspace.css', assets)
            for slug in pack['slugs']:
                self.assertIn(f'/tool/{slug}/', pack['pages'])
            self.assertFalse(any('/api/' in path or '?' in path for path in pack['pages']))
            slugs.update(pack['slugs'])
        self.assertTrue({'word-count', 'persian-normalize', 'unit-converter', 'date-converter', 'resize', 'csv-file-to-json'}.issubset(slugs))
        self.assertFalse({'video-compress', 'heic-to-jpg', 'pdf-merge', 'image-to-pdf', 'exif-view'}.intersection(slugs))
        self.assertEqual(catalog, build_catalog())

    def test_extension_includes_new_app_imports(self):
        from zipfile import ZipFile
        from io import BytesIO
        response = self.client.get('/extension/word-count/download.zip')
        with ZipFile(BytesIO(response.content)) as archive:
            for name in ('personal-tools', 'personal-store', 'snapshot'):
                self.assertIn(f'static/js/core/{name}.js', archive.namelist())
