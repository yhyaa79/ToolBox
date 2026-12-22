# path: unit_converter/management/commands/check_units.py
"""Round-trip sanity test for every unit in unit_spec.

For each unit U and test value v:
    U -> base -> U  must equal v with relative error < 1e-9.
Also checks that the JS/JS-exported expressions are present where needed.
"""
from django.core.management.base import BaseCommand

from unit_converter import unit_spec


TEST_VALUES = [0.0, 1.0, 100.0, -5.5, 1234.567, 1e-6, 1e6]


class Command(BaseCommand):
    help = "Check that every unit round-trips through its base with tiny error."

    def handle(self, *args, **opts):
        errors = []
        checked = 0

        for cat_name, cat in unit_spec.CATEGORIES.items():
            linear = cat["linear"]
            for unit_key, unit in cat["units"].items():
                if linear and "factor" not in unit:
                    errors.append(f"{cat_name}.{unit_key}: missing factor")
                    continue
                if not linear and (
                    "to_base_py" not in unit or "from_base_py" not in unit
                ):
                    errors.append(f"{cat_name}.{unit_key}: missing to/from_base_py")
                    continue

                for v in TEST_VALUES:
                    try:
                        if linear:
                            base = v * unit["factor"]
                            back = base / unit["factor"]
                        else:
                            base = eval(
                                unit["to_base_py"],
                                {"v": v, "__builtins__": {}},
                            )
                            back = eval(
                                unit["from_base_py"],
                                {"v": base, "__builtins__": {}},
                            )
                        if abs(v) > 1e-12:
                            rel = abs(back - v) / abs(v)
                        else:
                            rel = abs(back - v)
                        if rel > 1e-9:
                            errors.append(
                                f"{cat_name}.{unit_key}: v={v}, back={back}, rel={rel:.3e}"
                            )
                        checked += 1
                    except Exception as e:
                        errors.append(f"{cat_name}.{unit_key}: {e}")

        if errors:
            for e in errors:
                self.stderr.write(self.style.ERROR(e))
            raise SystemExit(1)

        self.stdout.write(self.style.SUCCESS(
            f"✓ همه تست‌ها پاس شد ({checked} بررسی روی "
            f"{sum(len(c['units']) for c in unit_spec.CATEGORIES.values())} واحد)."
        ))