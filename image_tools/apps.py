# path: image_tools/apps.py
from django.apps import AppConfig


class ImageToolsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "image_tools"
    verbose_name = "ابزارهای تصویر"