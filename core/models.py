# path: core/models.py
"""Models for core app.

History stores metadata; SharedSnapshot stores explicitly published content.
No transformation logic lives in models. Ordinary tool execution stays local.
"""
from django.conf import settings
from django.db import models


class HistoryEntry(models.Model):
    """Short metadata-only history entry for an authenticated user.

    Only items whose size_bytes <= 100 KiB are allowed to be stored here.
    Files are never stored - only small textual/numeric summaries.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="history_entries",
    )
    tool_id = models.CharField(max_length=200)
    tool_title = models.CharField(max_length=200)
    input_summary = models.JSONField(default=dict)
    output_summary = models.JSONField(default=dict)
    size_bytes = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "-created_at"])]

    def __str__(self):
        return f"{self.user} · {self.tool_id} · {self.created_at:%Y-%m-%d %H:%M}"


class SharedSnapshot(models.Model):
    """An explicitly published snapshot, never an implicit processing upload."""
    token = models.CharField(max_length=48, unique=True)
    delete_token = models.CharField(max_length=64)
    tool_slug = models.SlugField(max_length=200)
    payload = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(db_index=True)
