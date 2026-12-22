# path: calculator/management/commands/register_calc_tools.py
"""Register calculator tools in manifest.json (idempotent)."""
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from calculator.calc_spec import TOOLS


class Command(BaseCommand):
    help = "Register calculator tools in manifest.json (idempotent)."

    def handle(self, *args, **opts):
        manifest_path = Path(settings.BASE_DIR) / "static/js/tools/manifest.json"
        if manifest_path.exists():
            data = json.loads(manifest_path.read_text(encoding="utf-8"))
        else:
            data = {"version": 1, "tools": []}
        if isinstance(data, list):
            data = {"version": 1, "tools": data}
        data.setdefault("tools", [])
        data["tools"] = [t for t in data["tools"]
                         if not t.get("id", "").startswith("calculator.")]
        data["tools"].extend(TOOLS)
        data["tools"].sort(key=lambda t: (t.get("category", ""), t.get("slug", "")))
        manifest_path.parent.mkdir(parents=True, exist_ok=True)
        manifest_path.write_text(
            json.dumps(data, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        self.stdout.write(self.style.SUCCESS(f"{len(TOOLS)} ابزار ثبت شد."))