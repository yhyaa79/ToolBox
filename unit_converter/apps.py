# path: unit_converter/apps.py
from django.apps import AppConfig


class UnitConverterConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "unit_converter"
    verbose_name = "تبدیل واحدها"