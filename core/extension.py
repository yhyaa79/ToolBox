"""Build a self-contained browser extension from the site's local tools."""
import json
from io import BytesIO
from zipfile import ZIP_DEFLATED, ZipFile

from django.contrib.staticfiles import finders


DEFAULT_TOOL = "scientific-calculator"
LOCAL_GROUPS = {"calc", "text", "unit", "workbench", "image", "everyday"}
EXCLUDED = {
    "video-compress", "regex-test", "heic-to-jpg", "image-to-pdf",
    "exif-view", "favicon-generator",
}
LOCAL_FILE_TOOLS = {
    "csv-file-to-json", "csv-to-tsv", "json-file-to-csv",
    "json-to-xml", "tsv-to-csv", "xml-to-json",
}
ASSETS = (
    "css/app.css", "fonts/Vazirmatn.woff2",
    "extension/popup.html", "extension/popup.css", "extension/popup.js",
    "extension/icon16.png", "extension/icon32.png", "extension/icon48.png",
    "extension/icon128.png",
    "js/core/app.js", "js/core/registry.js", "js/core/ui.js",
    "js/core/collection-input.js", "js/core/collection-specs.js",
    "js/core/result-scroll.js", "js/core/result-report.js",
    "js/core/icons.js", "js/core/search.js", "js/core/preview.js",
    "js/core/storage.js", "js/core/history.js", "js/core/chain.js",
    "js/core/auth.js", "js/core/netmonitor.js",
    "js/core/personal-tools.js", "js/core/personal-store.js", "js/core/snapshot.js",
    "js/core/actions.js", "js/core/needs.js",
    "js/tools/file/_helpers.js", "js/tools/image/_helpers.js",
    "js/tools/image/_crop_ui.js", "js/tools/text/_helpers.js",
    "js/tools/unit/_base.js", "js/tools/unit/_factors.js",
    "js/tools/workbench/shared.js",
    "js/tools/workbench/pro-shared.js",
)


def supports_extension(tool):
    module = tool.get("module", "")
    group = module.split("/")[2] if module.startswith("js/tools/") else ""
    return tool["slug"] in LOCAL_FILE_TOOLS or (
        group in LOCAL_GROUPS and tool["slug"] not in EXCLUDED
    )


def ordered_tools(tools, default_slug):
    return sorted(tools, key=lambda tool: tool["slug"] != default_slug)


def build_extension(tools, default_slug):
    """Keep the selected tool first, without changing the site's catalog."""
    catalog = ordered_tools(tools, default_slug)
    paths = set(ASSETS) | {tool["module"] for tool in catalog}
    archive = BytesIO()
    with ZipFile(archive, "w", ZIP_DEFLATED) as package:
        package.write(finders.find("extension/manifest.json"), "manifest.json")
        package.writestr(
            "static/js/tools/manifest.json",
            json.dumps({"tools": catalog}, ensure_ascii=False),
        )
        for path in sorted(paths):
            package.write(finders.find(path), f"static/{path}")
    return archive.getvalue()
