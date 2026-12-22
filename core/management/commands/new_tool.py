# path: core/management/commands/new_tool.py
"""Management command: scaffold a new tool file + add manifest entry.

Usage:
    python manage.py new_tool --app unit --category length --slug cm-to-m \
        --title "سانتی‌متر به متر" --description "تبدیل طول از سانتی‌متر به متر"
"""
import json
import re
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


TOOL_TEMPLATE = '''// path: static/js/tools/{app}/{category}/{slug}.js
// Tool contract: see shared spec section 6.
// All processing happens in the browser. No file bytes leave this module.

export default {{
  id: "{app}.{category}.{slug_underscore}",
  slug: "{slug}",
  title: {title_json},
  description: {description_json},
  category: "{app}/{category}",
  tags: {tags_json},
  inputs: [
    {{
      name: "value",
      type: "number",
      label: "مقدار ورودی",
      required: true,
    }},
  ],
  outputs: [
    {{
      name: "result",
      type: "number",
      label: "نتیجه",
    }},
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute(inputs, options) {{
    const v = Number(inputs.value);
    if (!Number.isFinite(v)) {{
      throw new Error("مقدار ورودی باید عدد باشد");
    }}
    return {{ result: v }};
  }},
  examples: [
    {{ inputs: {{ value: 1 }}, expect: {{ result: 1 }} }},
    {{ inputs: {{ value: 42 }}, expect: {{ result: 42 }} }},
  ],
}};
'''

MANIFEST_PATH = Path("static/js/tools/manifest.json")


def _slug_to_underscore(slug):
    return re.sub(r"[^a-zA-Z0-9]+", "_", slug).strip("_").lower()


def _read_manifest(path):
    if path.exists():
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = {"version": 1, "tools": []}
    if isinstance(data, dict) and "tools" not in data:
        data["tools"] = []
    return data


class Command(BaseCommand):
    help = "Create a new tool skeleton and register it in manifest.json."

    def add_arguments(self, parser):
        parser.add_argument("--app", required=True)
        parser.add_argument("--category", required=True)
        parser.add_argument("--slug", required=True)
        parser.add_argument("--title", required=True)
        parser.add_argument("--description", default="")
        parser.add_argument("--tags", default="", help="comma-separated")
        parser.add_argument("--force", action="store_true",
                            help="overwrite existing tool file")

    def handle(self, *args, **opts):
        app = opts["app"].strip().lower()
        category = opts["category"].strip().lower()
        slug = opts["slug"].strip().lower()
        title = opts["title"].strip()
        description = opts["description"].strip() or title
        tags = [t.strip() for t in opts["tags"].split(",") if t.strip()]

        if not re.match(r"^[a-z0-9-]+$", slug):
            raise CommandError("slug باید فقط حروف کوچک، اعداد و - باشد")
        if not re.match(r"^[a-z0-9/_-]+$", app) or not re.match(r"^[a-z0-9/_-]+$", category):
            raise CommandError("app و category فقط حروف کوچک، اعداد، _ و - مجاز است")

        tool_path = settings.BASE_DIR / "static" / "js" / "tools" / app / category / f"{slug}.js"
        if tool_path.exists() and not opts["force"]:
            raise CommandError(f"فایل قبلاً وجود دارد: {tool_path} (از --force استفاده کنید)")

        tool_path.parent.mkdir(parents=True, exist_ok=True)
        content = TOOL_TEMPLATE.format(
            app=app,
            category=category,
            slug=slug,
            slug_underscore=_slug_to_underscore(slug),
            title_json=json.dumps(title, ensure_ascii=False),
            description_json=json.dumps(description, ensure_ascii=False),
            tags_json=json.dumps(tags, ensure_ascii=False),
        )
        tool_path.write_text(content, encoding="utf-8")
        self.stdout.write(self.style.SUCCESS(f"فایل ابزار ساخته شد: {tool_path}"))

        manifest_path = settings.BASE_DIR / MANIFEST_PATH
        manifest = _read_manifest(manifest_path)

        tool_id = f"{app}.{category}.{_slug_to_underscore(slug)}"
        entry = {
            "id": tool_id,
            "slug": slug,
            "title": title,
            "description": description,
            "category": f"{app}/{category}",
            "tags": tags,
            "module": f"js/tools/{app}/{category}/{slug}.js",
            "acceptsChain": ["number"],
            "producesChain": ["number"],
            "icon": "",
        }
        manifest["tools"] = [t for t in manifest["tools"] if t.get("slug") != slug]
        manifest["tools"].append(entry)
        manifest["tools"].sort(key=lambda t: t.get("slug", ""))

        manifest_path.parent.mkdir(parents=True, exist_ok=True)
        manifest_path.write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        self.stdout.write(self.style.SUCCESS(
            f"manifest به‌روزرسانی شد ({len(manifest['tools'])} ابزار)."
        ))