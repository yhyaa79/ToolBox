# path: core/admin.py
from django.contrib import admin

from .models import HistoryEntry


@admin.register(HistoryEntry)
class HistoryEntryAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "tool_id", "tool_title", "size_bytes", "created_at")
    list_filter = ("tool_id", "created_at")
    search_fields = ("tool_id", "tool_title", "user__username")
    readonly_fields = ("created_at",)