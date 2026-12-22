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

```bash
python -m venv .venv
source .venv/bin/activate        # ویندوز: .venv\Scripts\activate
pip install "Django>=5.0,<6.0"

python manage.py makemigrations core
python manage.py migrate
python manage.py createsuperuser  # اختیاری
python manage.py runserver