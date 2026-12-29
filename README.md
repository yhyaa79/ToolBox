<!-- path: README.md -->
# جعبه‌ابزار آنلاین

سایت ابزار آنلاین که **تمام پردازش‌ها را در مرورگر کاربر** انجام می‌دهد.
اجرای ابزار فایل را به سرور ارسال نمی‌کند. **فقط با تأیید صریح «اشتراک با محتوا»،
یک نسخهٔ ورودی و خروجی برای لینک عمومیِ ۳۰روزه به سرور ارسال می‌شود.**

## پشته فنی

- Django 5.x + SQLite
- Vanilla ES Modules (بدون build step)
- CSS خالص با Custom Properties، RTL، حالت تیره خودکار
- کتابخانه‌های سنگین (FFmpeg, pdf.js, SheetJS, fflate, mammoth, pdf-lib) از CDN با **lazy load**
- شمارنده‌ی زنده‌ی «بایت ارسال‌شده» در گوشه‌ی صفحه

## اپ‌ها

| اپ | ابزارها | توضیح |
|---|---|---|
| `core` | - | اسکلت سایت، ثبت‌نام/ورود، تاریخچه، زنجیره‌سازی، حریم خصوصی |
| `unit_converter` | ~۷۱۱ | تبدیل واحدها (~۱۲ دسته) |
| `calculator` | ۱۶ | ماشین‌حساب‌ها (علمی، مالی، تاریخ، سلامت، ریاضی، کریپتو) |
| `text_tools` | ۲۶ | ابزارهای متنی و توسعه‌دهنده |
| `image_tools` | ۲۶ | ابزارهای تصویر (Canvas/WebCodecs/WASM) |
| `media_tools` | ۲۵ | تبدیل صدا و ویدیو با FFmpeg.wasm |
| `file_converter` | ۲۳ | PDF، داده، آرشیو، اسناد |

## صفحه‌ها

- `/` — صفحه خانه با جستجو و فیلتر دسته
- `/tool/<slug>/` — پوسته ابزار (فرم داینامیک + نتیجه درون‌خطی)
- `/privacy/` — صفحه حریم خصوصی

- `/workspace/` — دفترچه‌های متن و عدد، دستورکارهای چندمرحله‌ای، مدیریت لینک‌های اشتراک و بسته‌های آفلاین
- `/extension/`، `/about/` و `/help/` — افزونه و راهنمای سایت

ورود/ثبت‌نام مودال است. دفترچه‌ها و دستورکارها بدون ثبت‌نام، محلی کار می‌کنند.

## میز شخصی، اشتراک و آفلاین

پس از به‌روزرسانی، `python manage.py migrate` را اجرا کنید. جزئیات معماری و آزمون‌ها در [راهنمای میز شخصی](docs/personal-workspace.md) است.

اشتراک‌ها با لینک تصادفی، انقضای ۳۰روزه و کلید حذف مستقل ذخیره می‌شوند. وظیفهٔ روزانهٔ `python manage.py purge_shared_snapshots` را برای پاک‌سازی محتوای منقضی اجرا کنید. سقف بدنهٔ پراکسی وب باید حداقل ۱۲ MiB باشد. برای چند پردازه، کش مشترک Django تنظیم کنید تا محدودیت ساخت لینک در همهٔ پردازه‌ها مشترک باشد.

بسته‌های آفلاین روی HTTPS یا localhost کار می‌کنند؛ دریافت کامل و اتمیک است و ابزارهای وابسته به CDN/WASM خارجی در بسته‌های فعلی قرار ندارند.

## نصب و راه‌اندازی

### پیش‌نیازها
- Python 3.10+
- Django 5.x
- `whitenoise` (سرو استاتیک در پروداکشن)
- `python-dotenv` (مدیریت `.env`)

### گام ۱: نصب پکیج‌ها
```bash
python -m venv .venv
source .venv/bin/activate          # ویندوز: .venv\Scripts\activate
pip install -r requirements.txt




python manage.py generate_unit_tools      # اول این — چون نمونه‌های core را حذف می‌کند
python manage.py check_units              # تست ضرایب واحدها
python manage.py register_calc_tools
python manage.py register_text_tools
python manage.py register_image_tools
python manage.py register_media_tools
python manage.py register_file_tools
