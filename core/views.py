# path: core/views.py
"""HTML view layer. Server never touches user file bytes."""
import json

from django.contrib.staticfiles import finders
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie


def _read_manifest():
    path = finders.find("js/tools/manifest.json")
    if not path:
        return []
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception:
        return []
    if isinstance(data, dict):
        return data.get("tools", [])
    if isinstance(data, list):
        return data
    return []


@ensure_csrf_cookie
def home(request):
    manifest = _read_manifest()
    categories = {}
    for tool in manifest:
        cat = tool.get("category", "other")
        categories.setdefault(cat, []).append(tool)
    cat_list = [
        {"name": cat, "tools": tools}
        for cat, tools in sorted(categories.items())
    ]
    return render(request, "core/home.html", {
        "categories": cat_list,
        "tools": manifest,
        "page": "home",
    })


@ensure_csrf_cookie
def tool_page(request, slug):
    manifest = _read_manifest()
    tool = next((t for t in manifest if t.get("slug") == slug), None)
    if tool is None:
        tool = {"slug": slug, "title": "ابزار", "description": ""}
    return render(request, "core/tool.html", {
        "tool": tool,
        "page": "tool",
    })


@ensure_csrf_cookie
def privacy(request):
    return render(request, "core/privacy.html", {"page": "privacy"})