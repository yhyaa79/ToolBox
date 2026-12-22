<!-- path: README.md -->
# جعبه‌ابزار آنلاین

سایت ابزار آنلاین که **تمام پردازش‌ها را در مرورگر کاربر** انجام می‌دهد.
سرور Django فقط HTML و فایل‌های استاتیک سرو می‌کند. **هیچ بایتی از فایل کاربر
به سرور ارسال نمی‌شود.**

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

هیچ صفحه‌ی دیگری ساخته نشده. ورود/ثبت‌نام مودال است.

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