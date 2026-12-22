# path: unit_converter/unit_spec.py
"""Source of truth for the unit_converter app.

This module is DATA ONLY (factors + labels + non-linear converters as strings).
It is consumed by:
  - management/commands/generate_unit_tools.py (build-time generation)
  - management/commands/check_units.py (sanity checks)

No runtime request handling touches these factors.
The JavaScript modules that actually perform conversions are generated from
this spec (see _factors.js and the per-pair files under static/js/tools/unit/).
"""

# Each category:
#   label:  Persian display name
#   base:   key of the base unit
#   linear: True -> every unit has `factor` to base
#           False -> every unit has to_base_py/from_base_py (and JS equivalents)
#   units:  dict of unit_key -> metadata
#
# Unit keys are lowercase snake_case and safe for filenames and URLs.

CATEGORIES = {
    "length": {
        "label": "طول",
        "base": "m",
        "linear": True,
        "units": {
            "mm": {"factor": 0.001, "label": "میلی‌متر", "symbol": "mm"},
            "cm": {"factor": 0.01, "label": "سانتی‌متر", "symbol": "cm"},
            "m": {"factor": 1.0, "label": "متر", "symbol": "m"},
            "km": {"factor": 1000.0, "label": "کیلومتر", "symbol": "km"},
            "inch": {"factor": 0.0254, "label": "اینچ", "symbol": "in"},
            "foot": {"factor": 0.3048, "label": "فوت", "symbol": "ft"},
            "yard": {"factor": 0.9144, "label": "یارد", "symbol": "yd"},
            "mile": {"factor": 1609.344, "label": "مایل", "symbol": "mi"},
            "nautical_mile": {"factor": 1852.0, "label": "مایل دریایی", "symbol": "nmi"},
        },
    },
    "weight": {
        "label": "وزن",
        "base": "kg",
        "linear": True,
        "units": {
            "mg": {"factor": 1e-6, "label": "میلی‌گرم", "symbol": "mg"},
            "g": {"factor": 1e-3, "label": "گرم", "symbol": "g"},
            "kg": {"factor": 1.0, "label": "کیلوگرم", "symbol": "kg"},
            "ton": {"factor": 1000.0, "label": "تن", "symbol": "t"},
            "ounce": {"factor": 0.028349523125, "label": "اونس", "symbol": "oz"},
            "pound": {"factor": 0.45359237, "label": "پوند", "symbol": "lb"},
            "stone": {"factor": 6.35029318, "label": "استون", "symbol": "st"},
        },
    },
    "temperature": {
        "label": "دما",
        "base": "k",
        "linear": False,
        "units": {
            "c": {
                "label": "سلسیوس",
                "symbol": "°C",
                "to_base_py": "v + 273.15",
                "from_base_py": "v - 273.15",
                "to_base_js": "(v) => v + 273.15",
                "from_base_js": "(v) => v - 273.15",
            },
            "f": {
                "label": "فارنهایت",
                "symbol": "°F",
                "to_base_py": "(v - 32) * 5 / 9 + 273.15",
                "from_base_py": "(v - 273.15) * 9 / 5 + 32",
                "to_base_js": "(v) => (v - 32) * 5 / 9 + 273.15",
                "from_base_js": "(v) => (v - 273.15) * 9 / 5 + 32",
            },
            "k": {
                "label": "کلوین",
                "symbol": "K",
                "to_base_py": "v",
                "from_base_py": "v",
                "to_base_js": "(v) => v",
                "from_base_js": "(v) => v",
            },
        },
    },
    "area": {
        "label": "مساحت",
        "base": "m2",
        "linear": True,
        "units": {
            "cm2": {"factor": 1e-4, "label": "سانتی‌متر مربع", "symbol": "cm²"},
            "m2": {"factor": 1.0, "label": "متر مربع", "symbol": "m²"},
            "km2": {"factor": 1e6, "label": "کیلومتر مربع", "symbol": "km²"},
            "hectare": {"factor": 10000.0, "label": "هکتار", "symbol": "ha"},
            "acre": {"factor": 4046.8564224, "label": "ایکر", "symbol": "ac"},
            "ft2": {"factor": 0.09290304, "label": "فوت مربع", "symbol": "ft²"},
            "inch2": {"factor": 0.00064516, "label": "اینچ مربع", "symbol": "in²"},
        },
    },
    "volume": {
        "label": "حجم",
        "base": "l",
        "linear": True,
        "units": {
            "ml": {"factor": 0.001, "label": "میلی‌لیتر", "symbol": "mL"},
            "l": {"factor": 1.0, "label": "لیتر", "symbol": "L"},
            "m3": {"factor": 1000.0, "label": "متر مکعب", "symbol": "m³"},
            "cm3": {"factor": 0.001, "label": "سانتی‌متر مکعب", "symbol": "cm³"},
            "gallon_us": {"factor": 3.785411784, "label": "گالن آمریکا", "symbol": "gal US"},
            "gallon_uk": {"factor": 4.54609, "label": "گالن بریتانیا", "symbol": "gal UK"},
            "quart": {"factor": 0.946352946, "label": "کوارت", "symbol": "qt"},
            "pint": {"factor": 0.473176473, "label": "پاینت", "symbol": "pt"},
            "cup": {"factor": 0.2365882365, "label": "پیمانه", "symbol": "cup"},
            "fl_oz": {"factor": 0.0295735295625, "label": "اونس مایع", "symbol": "fl oz"},
            "barrel": {"factor": 158.987294928, "label": "بشکه", "symbol": "bbl"},
        },
    },
    "speed": {
        "label": "سرعت",
        "base": "m_s",
        "linear": True,
        "units": {
            "m_s": {"factor": 1.0, "label": "متر بر ثانیه", "symbol": "m/s"},
            "km_h": {"factor": 0.2777777777777778, "label": "کیلومتر بر ساعت", "symbol": "km/h"},
            "mph": {"factor": 0.44704, "label": "مایل بر ساعت", "symbol": "mph"},
            "knot": {"factor": 0.5144444444444445, "label": "گره", "symbol": "kn"},
            "ft_s": {"factor": 0.3048, "label": "فوت بر ثانیه", "symbol": "ft/s"},
        },
    },
    "pressure": {
        "label": "فشار",
        "base": "pa",
        "linear": True,
        "units": {
            "pa": {"factor": 1.0, "label": "پاسکال", "symbol": "Pa"},
            "kpa": {"factor": 1000.0, "label": "کیلوپاسکال", "symbol": "kPa"},
            "bar": {"factor": 100000.0, "label": "بار", "symbol": "bar"},
            "psi": {"factor": 6894.757293168, "label": "پی‌اس‌آی", "symbol": "psi"},
            "atm": {"factor": 101325.0, "label": "اتمسفر", "symbol": "atm"},
            "mmhg": {"factor": 133.322387415, "label": "میلی‌متر جیوه", "symbol": "mmHg"},
            "torr": {"factor": 133.32236842105263, "label": "تور", "symbol": "Torr"},
        },
    },
    "energy": {
        "label": "انرژی",
        "base": "j",
        "linear": True,
        "units": {
            "j": {"factor": 1.0, "label": "ژول", "symbol": "J"},
            "kj": {"factor": 1000.0, "label": "کیلوژول", "symbol": "kJ"},
            "cal": {"factor": 4.184, "label": "کالری", "symbol": "cal"},
            "kcal": {"factor": 4184.0, "label": "کیلوکالری", "symbol": "kcal"},
            "wh": {"factor": 3600.0, "label": "وات‌ساعت", "symbol": "Wh"},
            "kwh": {"factor": 3600000.0, "label": "کیلووات‌ساعت", "symbol": "kWh"},
            "btu": {"factor": 1055.05585262, "label": "بی‌تی‌یو", "symbol": "BTU"},
            "ev": {"factor": 1.602176634e-19, "label": "الکترون‌ولت", "symbol": "eV"},
        },
    },
    "power": {
        "label": "توان",
        "base": "w",
        "linear": True,
        "units": {
            "w": {"factor": 1.0, "label": "وات", "symbol": "W"},
            "kw": {"factor": 1000.0, "label": "کیلووات", "symbol": "kW"},
            "mw": {"factor": 1000000.0, "label": "مگاوات", "symbol": "MW"},
            "hp": {"factor": 745.6998715822702, "label": "اسب بخار", "symbol": "hp"},
            "btu_h": {"factor": 0.2930710701722222, "label": "بی‌تی‌یو بر ساعت", "symbol": "BTU/h"},
        },
    },
    "time": {
        "label": "زمان",
        "base": "s",
        "linear": True,
        "units": {
            "ms": {"factor": 0.001, "label": "میلی‌ثانیه", "symbol": "ms"},
            "s": {"factor": 1.0, "label": "ثانیه", "symbol": "s"},
            "min": {"factor": 60.0, "label": "دقیقه", "symbol": "min"},
            "h": {"factor": 3600.0, "label": "ساعت", "symbol": "h"},
            "day": {"factor": 86400.0, "label": "روز", "symbol": "d"},
            "week": {"factor": 604800.0, "label": "هفته", "symbol": "wk"},
            "month": {"factor": 2592000.0, "label": "ماه (۳۰ روز)", "symbol": "mo"},
            "year": {"factor": 31536000.0, "label": "سال (۳۶۵ روز)", "symbol": "yr"},
        },
    },
    "data": {
        "label": "داده",
        "base": "byte",
        "linear": True,
        "units": {
            "bit": {"factor": 0.125, "label": "بیت", "symbol": "b"},
            "byte": {"factor": 1.0, "label": "بایت", "symbol": "B"},
            "kb": {"factor": 1000.0, "label": "کیلوبایت (اعشاری)", "symbol": "KB"},
            "mb": {"factor": 1000000.0, "label": "مگابایت (اعشاری)", "symbol": "MB"},
            "gb": {"factor": 1000000000.0, "label": "گیگابایت (اعشاری)", "symbol": "GB"},
            "tb": {"factor": 1000000000000.0, "label": "ترابایت (اعشاری)", "symbol": "TB"},
            "kib": {"factor": 1024.0, "label": "کیبی‌بایت (دودویی)", "symbol": "KiB"},
            "mib": {"factor": 1048576.0, "label": "مبی‌بایت (دودویی)", "symbol": "MiB"},
            "gib": {"factor": 1073741824.0, "label": "گیبی‌بایت (دودویی)", "symbol": "GiB"},
            "tib": {"factor": 1099511627776.0, "label": "تبی‌بایت (دودویی)", "symbol": "TiB"},
        },
    },
    "angle": {
        "label": "زاویه",
        "base": "rad",
        "linear": True,
        "units": {
            "deg": {"factor": 0.017453292519943295, "label": "درجه", "symbol": "°"},
            "rad": {"factor": 1.0, "label": "رادیان", "symbol": "rad"},
            "grad": {"factor": 0.015707963267948967, "label": "گرادیان", "symbol": "grad"},
            "turn": {"factor": 6.283185307179586, "label": "دور کامل", "symbol": "turn"},
        },
    },
    "frequency": {
        "label": "فرکانس",
        "base": "hz",
        "linear": True,
        "units": {
            "hz": {"factor": 1.0, "label": "هرتز", "symbol": "Hz"},
            "khz": {"factor": 1000.0, "label": "کیلوهرتز", "symbol": "kHz"},
            "mhz": {"factor": 1000000.0, "label": "مگاهرتز", "symbol": "MHz"},
            "ghz": {"factor": 1000000000.0, "label": "گیگاهرتز", "symbol": "GHz"},
        },
    },
}


def iterate_pairs(category_name):
    """Yield (from_key, to_key) for all ordered pairs of distinct units."""
    units = list(CATEGORIES[category_name]["units"].keys())
    for a in units:
        for b in units:
            if a != b:
                yield a, b