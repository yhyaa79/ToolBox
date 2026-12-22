# path: image_tools/image_spec.py
"""Manifest entries for image_tools. Consumed by register_image_tools."""


def _t(cat, slug, module, title, desc, tags, accepts, produces, icon="image"):
    return {
        "id": f"image_tools.{cat}.{module}",
        "slug": slug,
        "title": title,
        "description": desc,
        "category": f"image_tools/{cat}",
        "tags": tags,
        "module": f"js/tools/image/{cat}/{module}.js",
        "acceptsChain": accepts,
        "producesChain": produces,
        "icon": icon,
    }


_CONV_ACCEPTS = ["image/*"]
_CONV_PRODUCES = ["image/*", "file"]

TOOLS = [
    # ---- convert ----
    _t("convert", "jpg-to-png", "jpg_to_png", "JPG به PNG",
       "تبدیل JPG به PNG با حذف متادیتا (EXIF/GPS)",
       ["jpg", "png", "تبدیل"], _CONV_ACCEPTS, ["image/png", "file"]),
    _t("convert", "png-to-jpg", "png_to_jpg", "PNG به JPG",
       "تبدیل PNG به JPG با حذف متادیتا",
       ["png", "jpg", "تبدیل"], _CONV_ACCEPTS, ["image/jpeg", "file"]),
    _t("convert", "png-to-webp", "png_to_webp", "PNG به WebP",
       "تبدیل PNG به WebP با حذف متادیتا",
       ["png", "webp", "تبدیل"], _CONV_ACCEPTS, ["image/webp", "file"]),
    _t("convert", "jpg-to-webp", "jpg_to_webp", "JPG به WebP",
       "تبدیل JPG به WebP با حذف متادیتا",
       ["jpg", "webp", "تبدیل"], _CONV_ACCEPTS, ["image/webp", "file"]),
    _t("convert", "webp-to-jpg", "webp_to_jpg", "WebP به JPG",
       "تبدیل WebP به JPG با حذف متادیتا",
       ["webp", "jpg", "تبدیل"], _CONV_ACCEPTS, ["image/jpeg", "file"]),
    _t("convert", "webp-to-png", "webp_to_png", "WebP به PNG",
       "تبدیل WebP به PNG با حذف متادیتا",
       ["webp", "png", "تبدیل"], _CONV_ACCEPTS, ["image/png", "file"]),
    _t("convert", "any-to-png", "any_to_png", "هر فرمت به PNG",
       "تبدیل هر تصویر قابل خواندن به PNG با حذف متادیتا",
       ["png", "تبدیل", "هر فرمت"], _CONV_ACCEPTS, ["image/png", "file"]),
    _t("convert", "any-to-jpg", "any_to_jpg", "هر فرمت به JPG",
       "تبدیل هر تصویر قابل خواندن به JPG با حذف متادیتا",
       ["jpg", "تبدیل", "هر فرمت"], _CONV_ACCEPTS, ["image/jpeg", "file"]),
    _t("convert", "any-to-webp", "any_to_webp", "هر فرمت به WebP",
       "تبدیل هر تصویر قابل خواندن به WebP با حذف متادیتا",
       ["webp", "تبدیل", "هر فرمت"], _CONV_ACCEPTS, ["image/webp", "file"]),
    _t("convert", "heic-to-jpg", "heic_to_jpg", "HEIC به JPG",
       "تبدیل HEIC/HEIF به JPG (نیاز به کتابخانه WASM از CDN)",
       ["heic", "heif", "jpg", "iphone"], _CONV_ACCEPTS, ["image/jpeg", "file"]),
    _t("convert", "svg-to-png", "svg_to_png", "SVG به PNG",
       "تبدیل SVG به PNG (رندر در canvas)",
       ["svg", "png", "وکتور"], _CONV_ACCEPTS, ["image/png", "file"]),
    _t("convert", "image-to-base64", "image_to_base64", "تصویر به Base64",
       "تبدیل فایل تصویر به data URL با کدگذاری Base64",
       ["base64", "data url", "تصویر"], _CONV_ACCEPTS, ["text"]),
    _t("convert", "base64-to-image", "base64_to_image", "Base64 به تصویر",
       "تبدیل data URL به فایل تصویر",
       ["base64", "decode", "تصویر"], ["text"], ["image/*", "file"]),
    _t("convert", "image-to-pdf", "image_to_pdf", "تصویر به PDF",
       "تبدیل تصویر به PDF تک‌صفحه‌ای (pdf-lib از CDN)",
       ["pdf", "تصویر", "تبدیل"], _CONV_ACCEPTS, ["application/pdf", "file"]),

    # ---- edit ----
    _t("edit", "resize", "resize", "تغییر اندازه تصویر",
       "تغییر عرض/ارتفاع با حفظ نسبت یا ابعاد دلخواه",
       ["resize", "ابعاد", "اندازه"], _CONV_ACCEPTS, _CONV_PRODUCES),
    _t("edit", "compress", "compress", "فشرده‌سازی تصویر",
       "کاهش حجم با تنظیم کیفیت JPG/WebP — نمایش حجم قبل و بعد",
       ["compress", "فشرده", "کیفیت"], _CONV_ACCEPTS, _CONV_PRODUCES),
    _t("edit", "crop", "crop", "برش تصویر",
       "برش ناحیه انتخابی با مختصات عددی",
       ["crop", "برش", "بریدن"], _CONV_ACCEPTS, _CONV_PRODUCES),
    _t("edit", "rotate-flip", "rotate_flip", "چرخش و آینه",
       "چرخش ۹۰/۱۸۰/۲۷۰ درجه و آینه افقی/عمودی",
       ["rotate", "چرخش", "flip", "آینه"], _CONV_ACCEPTS, _CONV_PRODUCES),
    _t("edit", "grayscale", "grayscale", "سیاه و سفید",
       "تبدیل تصویر به خاکستری",
       ["grayscale", "خاکستری", "سیاه سفید"], _CONV_ACCEPTS, _CONV_PRODUCES),
    _t("edit", "invert", "invert", "معکوس رنگ",
       "معکوس کردن رنگ‌های تصویر",
       ["invert", "معکوس", "نگاتیو"], _CONV_ACCEPTS, _CONV_PRODUCES),
    _t("edit", "watermark-text", "watermark_text", "واترمارک متنی",
       "افزودن متن واترمارک با موقعیت و شفافیت دلخواه",
       ["watermark", "واترمارک", "متن"], _CONV_ACCEPTS, _CONV_PRODUCES),

    # ---- meta ----
    _t("meta", "exif-view", "exif_view", "مشاهده EXIF",
       "خواندن متادیتای EXIF (شامل GPS، دوربین، تاریخ) — بدون آپلود",
       ["exif", "متادیتا", "gps"], _CONV_ACCEPTS, ["text"], "eye"),
    _t("meta", "strip-metadata", "strip_metadata", "حذف متادیتا",
       "حذف کامل EXIF/GPS/IPTC با بازکدگذاری تصویر",
       ["متادیتا", "exif", "حریم خصوصی"], _CONV_ACCEPTS, _CONV_PRODUCES, "shield"),

    # ---- util ----
    _t("util", "favicon-generator", "favicon_generator", "تولید Favicon",
       "تولید آیکون‌های ۱۶، ۳۲، ۴۸، ۱۸۰، ۵۱۲ و بسته ZIP",
       ["favicon", "آیکون", "zip"], _CONV_ACCEPTS, ["application/zip", "file"], "star"),
    _t("util", "palette-extract", "palette_extract", "استخراج پالت رنگ",
       "استخراج رنگ‌های غالب تصویر",
       ["پالت", "رنگ", "palette"], _CONV_ACCEPTS, ["text"], "droplet"),
    _t("util", "image-info", "image_info", "اطلاعات تصویر",
       "ابعاد، فرمت، حجم، نسبت ابعاد و شفافیت",
       ["اطلاعات", "ابعاد", "info"], _CONV_ACCEPTS, ["text", "number"], "info"),
]