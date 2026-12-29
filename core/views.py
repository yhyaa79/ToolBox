# path: core/views.py
"""HTML view layer. Server never touches user file bytes."""
import json
import os
import re

from django.contrib.staticfiles import finders
from django.http import FileResponse, Http404, HttpResponse, JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_safe

from .extension import DEFAULT_TOOL, build_extension, ordered_tools, supports_extension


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
def workspace(request):
    return render(request, "core/workspace_legacy.html")


@ensure_csrf_cookie
def personal_page(request, section):
    titles = {"notebooks": "یادداشت‌ها"}
    return render(request, "core/workspace.html", {
        "page": section, "section": section, "section_title": titles[section],
    })


@ensure_csrf_cookie
def tool_page(request, slug):
    manifest = _read_manifest()
    tool = next((t for t in manifest if t.get("slug") == slug), None)
    if tool is None:
        tool = {"slug": slug, "title": "ابزار", "description": ""}
    return render(request, "core/tool.html", {
        "tool": tool,
        "has_extension": supports_extension(tool),
        "page": "tool",
    })


def _extension_tools(slug):
    tools = [tool for tool in _read_manifest() if supports_extension(tool)]
    selected = next((tool for tool in tools if tool["slug"] == slug), None)
    if not selected:
        raise Http404
    return tools, selected


def extension_page(request, slug=DEFAULT_TOOL):
    tools, selected = _extension_tools(slug)
    chrome_id = os.getenv("CHROME_EXTENSION_ID", "")
    edge_id = os.getenv("EDGE_EXTENSION_ID", "")
    return render(request, "core/extension.html", {
        "tools": tools,
        "selected": selected,
        "chrome_id": chrome_id if re.fullmatch("[a-p]{32}", chrome_id) else "",
        "edge_id": edge_id if re.fullmatch("[a-p]{32}", edge_id) else "",
        "page": "extension",
    })


@require_safe
def quick_tool(request):
    return FileResponse(open(finders.find("extension/popup.html"), "rb"), content_type="text/html")


@require_safe
def quick_catalog(request):
    tools, _ = _extension_tools(DEFAULT_TOOL)
    return JsonResponse({"tools": ordered_tools(tools, DEFAULT_TOOL)})


@require_safe
def extension_download(request, slug):
    tools, _ = _extension_tools(slug)
    response = HttpResponse(build_extension(tools, slug), content_type="application/zip")
    response["Content-Disposition"] = f'attachment; filename="toolbox-{slug}.zip"'
    return response


@ensure_csrf_cookie
def privacy(request):
    return render(request, "core/privacy.html", {"page": "privacy"})
