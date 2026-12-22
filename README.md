<!-- path: README.md -->
# جعبه‌ابزار آنلاین — هسته

سایت ابزار آنلاین که **تمام پردازش‌ها را در مرورگر کاربر** انجام می‌دهد.
سرور Django فقط HTML و فایل‌های استاتیک سرو می‌کند. هیچ بایتی از فایل
کاربر به سرور ارسال نمی‌شود.

## معماری

- **Django 5** + SQLite: فقط سرو صفحات و متادیتای تاریخچه اختیاری
- **Vanilla ES Modules** بدون build step
- **CSS خالص** با متغیرها، RTL، حالت تیره خودکار
- **Manifest JSON** منبع حقیقت فهرست ابزارها
- **Dynamic import** برای بارگذاری تنبل ماژول هر ابزار
- **شمارنده بایت ارسالی**: fetch و XHR monkey-patch شده‌اند تا حجم داده‌های
  ارسال‌شده به سرور شفاف نمایش داده شود

سه صفحه:
- `/` — صفحه خانه با جستجو و فیلتر
- `/tool/<slug>/` — پوسته ابزار + فرم داینامیک + نتیجه درون‌خطی
- `/privacy/` — صفحه متنی حریم خصوصی

## راه‌اندازی

## media_tools — ابزارهای صدا و ویدیو با FFmpeg.wasm

همه‌ی پردازش‌ها در مرورگر با FFmpeg.wasm انجام می‌شود. فایل شما هرگز آپلود نمی‌شود.

### پیش‌نیازهای CSP

در `core/middleware.py` مقدار CSP را به‌روز کنید:
script-src 'self' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net
connect-src 'self' blob: https://cdn.jsdelivr.net
worker-src 'self' blob:

text

### حالت تک‌رشته‌ای در برابر چندرشته‌ای

**پیش‌فرض (تک‌رشته‌ای):** هیچ هدر اضافه‌ای لازم نیست. FFmpeg با هسته‌ی `@ffmpeg/core` بارگذاری می‌شود. کار می‌کند اما سرعت پایین‌تر است.

**حالت چندرشته‌ای (اختیاری، ۲ تا ۴ برابر سریع‌تر):** نیاز به `SharedArrayBuffer` دارد که خودش نیازمند این دو هدر است:
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp

text

برای فعال کردن:

1. در `core/middleware.py` این دو هدر را اضافه کنید.
2. در `static/js/tools/media/_ffmpeg.js` مقدار `core` را به `@ffmpeg/core-mt` تغییر دهید:
core: "https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.6/dist/umd"

text
3. `navigator.crossOriginIsolated` را در مرورگر بررسی کنید که `true` باشد.

**توجه:** این هدرها ممکن است روی embed و iframe تأثیر بگذارند. اگر در محصول نهایی این هدرها را نمی‌گذارید، حالت تک‌رشته‌ای کار می‌کند.

### بارگذاری FFmpeg

FFmpeg.wasm حدود **۳۰ مگابایت** است (فقط یک بار دانلود می‌شود و در کش مرورگر می‌ماند). بارگذاری **lazy** است — فقط وقتی کاربر روی دکمه‌ی تبدیل کلیک کند.

### تست با فایل نمونه

برای تست سریع، هر فایل MP3/MP4 کوتاه (چند ثانیه) کافی است. مسیر فایل نمونه در ریپو لازم نیست — کاربر می‌تواند هر فایل خودش را انتخاب کند.

### ?selftest=1

از آن‌جا که برای FFmpeg باید فایل واقعی وجود داشته باشد، خودآزمایی برای این ابزارها فقط **آرگومان‌های دستور FFmpeg** را بررسی می‌کند (بدون اجرای FFmpeg). مثال:

`/tool/mp4-to-mp3/?selftest=1` → یک مثال `buildArgs ✓ موفق` می‌بینید.

### تصمیم‌ها

- **حالت پیش‌فرض: تک‌رشته‌ای.** نیازی به COOP/COEP ندارد، روی همه‌ی مرورگرها کار می‌کند. کندتر است اما سازگارتر.
- **کتابخانه از CDN با lazy load.** حجم ~۳۰MB فقط یک بار در مرورگر دانلود می‌شود. CSP با `'wasm-unsafe-eval'` و `blob:` باز شده.
- **پاک‌سازی خودکار.** هر ابزار پس از اتمام کار، فایل‌های موقت در FS مجازی FFmpeg را حذف می‌کند.
- **لغو پردازش.** در صورت نیاز می‌توان `cancelFFmpeg()` را از `_ffmpeg.js` صدا زد (Worker را terminate می‌کند).
- **آستانه‌ی حجم فایل:** ۵۰۰ مگابایت. فایل‌های بزرگ‌تر خطای فارسی روشن می‌دهند.
- **progress:** FFmpeg 0.12.x رویداد `progress` را برای اکثر عملیات transcoding ارسال می‌کند. برای عملیات `-c copy` (فوری) ممکن است ارسال نشود؛ در این حالت UI «در حال پردازش...» نشان می‌دهد و نتیجه برمی‌گردد.

```bash
python -m venv .venv
source .venv/bin/activate        # ویندوز: .venv\Scripts\activate
pip install "Django>=5.0,<6.0"

python manage.py makemigrations core
python manage.py migrate
python manage.py createsuperuser  # اختیاری
python manage.py runserver