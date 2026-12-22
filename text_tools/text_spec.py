# path: text_tools/text_spec.py
"""Manifest entries for text_tools. Consumed by register_text_tools."""


def _t(cat, slug, module, title, desc, tags, accepts, produces, icon="type"):
    return {
        "id": f"text_tools.{cat}.{module}",
        "slug": slug,
        "title": title,
        "description": desc,
        "category": f"text_tools/{cat}",
        "tags": tags,
        "module": f"js/tools/text/{cat}/{module}.js",
        "acceptsChain": accepts,
        "producesChain": produces,
        "icon": icon,
    }


TOOLS = [
    # ---- encoding ----
    _t("encoding", "base64-encode", "base64_encode", "کدگذاری Base64",
       "تبدیل متن به Base64 با پشتیبانی کامل UTF-8",
       ["base64", "کدگذاری", "encoding"], ["text"], ["text"], "lock"),
    _t("encoding", "base64-decode", "base64_decode", "رمزگشایی Base64",
       "تبدیل Base64 به متن UTF-8",
       ["base64", "رمزگشایی", "decode"], ["text"], ["text"], "unlock"),
    _t("encoding", "url-encode", "url_encode", "کدگذاری URL",
       "کدگذاری percent-encoding برای URL",
       ["url", "encode", "percent"], ["text"], ["text"], "link"),
    _t("encoding", "url-decode", "url_decode", "رمزگشایی URL",
       "رمزگشایی percent-encoding",
       ["url", "decode"], ["text"], ["text"], "link"),
    _t("encoding", "html-escape", "html_escape", "فرار HTML",
       "تبدیل کاراکترهای خاص به entity",
       ["html", "escape", "entity"], ["text"], ["text"], "code"),
    _t("encoding", "html-unescape", "html_unescape", "رمزگشایی HTML",
       "تبدیل entity به کاراکتر اصلی",
       ["html", "unescape", "entity"], ["text"], ["text"], "code"),
    _t("encoding", "jwt-decode", "jwt_decode", "رمزگشایی JWT",
       "نمایش Header و Payload یک JWT — بدون بررسی امضا",
       ["jwt", "توکن", "decode"], ["text"], ["text", "json"], "key"),

    # ---- format ----
    _t("format", "json-format", "json_format", "فرمت JSON",
       "زیبا یا فشرده کردن JSON با اعتبارسنجی و شماره خط",
       ["json", "فرمت", "زیبا"], ["json", "text"], ["text"], "braces"),
    _t("format", "json-to-csv", "json_to_csv", "JSON به CSV",
       "تبدیل آرایه JSON به CSV",
       ["json", "csv", "تبدیل"], ["json", "text"], ["text"], "table"),
    _t("format", "csv-to-json", "csv_to_json", "CSV به JSON",
       "تبدیل CSV به آرایه JSON با پشتیبانی نقل‌قول و جداکننده",
       ["csv", "json", "تبدیل"], ["text"], ["json", "text"], "table"),
    _t("format", "xml-format", "xml_format", "فرمت XML",
       "زیبا کردن XML با تورفتگی",
       ["xml", "فرمت", "زیبا"], ["text"], ["text"], "code"),
    _t("format", "sql-format", "sql_format", "فرمت SQL",
       "قالب‌بندی ساده SQL با خطوط جدید",
       ["sql", "فرمت", "query"], ["text"], ["text"], "database"),

    # ---- text ----
    _t("text", "case-convert", "case_convert", "تبدیل حالت متن",
       "upper، lower، title، camel، snake، kebab",
       ["case", "حالت", "متن"], ["text"], ["text"], "text"),
    _t("text", "word-count", "word_count", "شمارش کلمات",
       "تعداد کلمه، حرف، خط و زمان تخمینی خواندن",
       ["شمارش", "کلمه", "خواندن"], ["text"], ["number", "text"], "hash"),
    _t("text", "reverse", "reverse", "معکوس متن",
       "معکوس کردن ترتیب کاراکترها",
       ["reverse", "معکوس", "متن"], ["text"], ["text"], "undo"),
    _t("text", "remove-duplicates-lines", "remove_duplicates_lines",
       "حذف خطوط تکراری", "حذف خطوط تکراری با حفظ ترتیب",
       ["تکراری", "خط", "unique"], ["text"], ["text"], "list"),
    _t("text", "sort-lines", "sort_lines", "مرتب‌سازی خطوط",
       "مرتب‌سازی الفبایی یا عددی خطوط",
       ["sort", "مرتب", "خطوط"], ["text"], ["text"], "sort"),
    _t("text", "lorem-ipsum", "lorem_ipsum", "متن نمونه Lorem",
       "تولید متن نمونه فارسی یا لاتین",
       ["lorem", "نمونه", "متن"], ["number"], ["text"], "file-text"),

    # ---- dev ----
    _t("dev", "uuid-generator", "uuid", "تولید UUID v4",
       "تولید UUID نسخه ۴ با crypto.randomUUID",
       ["uuid", "guid", "شناسه"], [], ["text"], "hash"),
    _t("dev", "hash-generator", "hash", "هش (MD5, SHA-1, SHA-256)",
       "محاسبه هش متن با الگوریتم‌های رایج — کاملاً محلی",
       ["hash", "md5", "sha"], ["text"], ["text"], "lock"),
    _t("dev", "regex-test", "regex_test", "تست Regex",
       "تست عبارت منظم با پرچم‌ها و هایلایت — با محافظت از بک‌ترکینگ",
       ["regex", "تست", "الگو"], ["text"], ["text", "number"], "search"),
    _t("dev", "minify-css", "minify_css", "مینی‌فای CSS",
       "حذف فاصله‌ها و کامنت‌های CSS",
       ["css", "minify", "فشرده"], ["text"], ["text"], "minimize"),
    _t("dev", "minify-js", "minify_js", "مینی‌فای JS (سبک)",
       "حذف کامنت‌ها و فاصله‌های اضافی JS — بدون تغییر منطق",
       ["js", "minify", "فشرده"], ["text"], ["text"], "minimize"),

    # ---- color ----
    _t("color", "color-convert", "color_convert", "تبدیل رنگ (HEX ↔ RGB ↔ HSL)",
       "تبدیل بین HEX، RGB و HSL",
       ["رنگ", "hex", "rgb", "hsl"], ["text"], ["text", "number"], "droplet"),

    # ---- markdown ----
    _t("markdown", "markdown-to-html", "markdown_to_html", "Markdown به HTML",
       "تبدیل مارک‌داون به HTML با پارسر سبک محلی",
       ["markdown", "html", "تبدیل"], ["text"], ["text"], "file-text"),
    _t("markdown", "html-to-text", "html_to_text", "HTML به متن",
       "استخراج متن خالص از HTML",
       ["html", "text", "استخراج"], ["text"], ["text"], "file-text"),
]