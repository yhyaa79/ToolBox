"""Describe complete, local-only tool packs. Remote/WASM tools are not advertised."""
import hashlib
import posixpath
import re

from django.contrib.staticfiles import finders
from django.http import FileResponse, JsonResponse
from django.views.decorators.http import require_safe

from .extension import supports_extension

PACKS = {
    "text": ("متن و فارسی", lambda t: t["category"].startswith("text_tools/")),
    "calculate": ("محاسبه و تبدیل", lambda t: t["category"].startswith(("calculator/", "unit"))),
    "workbench": ("میز کار حرفه‌ای", lambda t: t["module"].startswith("js/tools/workbench/") and not t["category"].startswith(("text_tools/", "calculator/"))),
    "image": ("تصویر در مرورگر", lambda t: t["category"].startswith("image_tools/")),
    "data": ("تبدیل فایل‌های داده", lambda t: t["category"].startswith("file_converter/")),
}


def dependencies(paths):
    """Follow relative ES imports (including versioned paths), retaining only local assets."""
    seen = set()
    pending = list(paths)
    while pending:
        path = pending.pop().split("?")[0]
        if path in seen:
            continue
        local = finders.find(path)
        if not local:
            raise ValueError(f"Missing offline dependency: {path}")
        seen.add(path)
        if not path.endswith(".js"):
            continue
        with open(local, encoding="utf-8") as source:
            text = source.read()
        for relative in re.findall(r'''(?:from\s*|import\s*\(\s*|import\s*)["'](\.[^"']+)["']''', text):
            target = posixpath.normpath(posixpath.join(posixpath.dirname(path), relative.split("?")[0]))
            if target.startswith("../"):
                raise ValueError("Offline dependency outside static root")
            pending.append(target)
    return seen


def build_catalog():
    from .views import _read_manifest
    tools = [t for t in _read_manifest() if supports_extension(t)]
    core = [
        "js/core/app.js", "js/core/theme.js", "js/core/header-menu.js",
        "js/core/workspace.js", "js/core/offline-client.js", "js/core/personal-tools.js",
        "css/app.css", "css/workspace.css", "fonts/Vazirmatn.woff2",
        "js/tools/manifest.json", "extension/icon192.png", "extension/icon512.png",
    ]
    shell = dependencies(core)
    packs = []
    for key, (title, predicate) in PACKS.items():
        selected = [t for t in tools if predicate(t)]
        assets = dependencies(shell | {t["module"] for t in selected})
        digest = hashlib.sha256()
        size = 0
        for asset in sorted(assets):
            with open(finders.find(asset), "rb") as stream:
                content = stream.read()
            digest.update(asset.encode())
            digest.update(content)
            size += len(content)
        pages = ["/", "/workspace/", "/offline/fallback/", "/toolbox.webmanifest"] + [f'/tool/{t["slug"]}/' for t in selected]
        # Templates affect cached pages just as module changes affect JS.
        from django.conf import settings
        for name in ("base", "home", "tool", "workspace", "offline"):
            digest.update((settings.BASE_DIR / f"core/templates/core/{name}.html").read_bytes())
        packs.append({
            "id": key, "title": title, "version": digest.hexdigest()[:16],
            "slugs": [t["slug"] for t in selected], "count": len(selected),
            "bytes": size, "assets": ["/static/" + p for p in sorted(assets)], "pages": pages,
        })
    return {"version": 1, "packs": packs}


@require_safe
def catalog(request):
    response = JsonResponse(build_catalog())
    response["Cache-Control"] = "no-cache"
    return response


@require_safe
def service_worker(request):
    response = FileResponse(open(finders.find("js/sw.js"), "rb"), content_type="application/javascript")
    response["Service-Worker-Allowed"] = "/"
    response["Cache-Control"] = "no-cache"
    return response


@require_safe
def webmanifest(request):
    return JsonResponse({
        "id": "/", "name": "جعبه‌ابزار — میز من", "short_name": "جعبه‌ابزار",
        "lang": "fa", "dir": "rtl", "start_url": "/workspace/", "scope": "/",
        "display": "standalone", "background_color": "#f6f7f9", "theme_color": "#3f5fd0",
        "icons": [{"src": f"/static/extension/icon{size}.png", "sizes": f"{size}x{size}", "type": "image/png"} for size in (192, 512)],
    }, content_type="application/manifest+json")
