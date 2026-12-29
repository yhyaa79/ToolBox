"""Bounded, opt-in public snapshots with expiry and revocation."""
import base64
import binascii
import json
import secrets
from datetime import timedelta

from django.core.cache import cache
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from .models import SharedSnapshot

MAX_BODY = 12 * 1024 * 1024
MAX_FILES = 8 * 1024 * 1024


def validate_tree(value, depth=0, budget=None):
    if budget is None:
        budget = [0, 0]
    budget[0] += 1
    if depth > 24 or budget[0] > 100000:
        raise ValueError("ساختار محتوای اشتراک بیش از حد بزرگ است")
    if value is None or isinstance(value, (str, bool, int)):
        return
    if isinstance(value, float):
        import math
        if not math.isfinite(value):
            raise ValueError("عدد نامعتبر")
        return
    if isinstance(value, list):
        for item in value:
            validate_tree(item, depth + 1, budget)
        return
    if not isinstance(value, dict) or any(k in value for k in ("__proto__", "constructor", "prototype")):
        raise ValueError("ساختار نامعتبر")
    if value.get("$type") == "file":
        if set(value) != {"$type", "name", "mime", "data", "lastModified"}:
            raise ValueError("ساختار فایل نامعتبر")
        if not all(isinstance(value[k], str) for k in ("mime", "data")) or not (value["name"] is None or isinstance(value["name"], str)) or not isinstance(value["lastModified"], int):
            raise ValueError("مشخصات فایل نامعتبر")
        if len(value["name"] or "") > 255 or len(value["mime"]) > 200:
            raise ValueError("نام فایل بیش از حد بلند است")
        try:
            budget[1] += len(base64.b64decode(value["data"], validate=True))
        except (ValueError, binascii.Error):
            raise ValueError("دادهٔ فایل نامعتبر")
        if budget[1] > MAX_FILES:
            raise ValueError("مجموع فایل‌ها باید حداکثر ۸ مگابایت باشد")
        return
    if "$type" in value:
        raise ValueError("نوع داده پشتیبانی نمی‌شود")
    for item in value.values():
        validate_tree(item, depth + 1, budget)


@never_cache
@require_http_methods(["POST"])
def create_snapshot(request):
    from .views import _read_manifest
    try:
        if int(request.META.get("CONTENT_LENGTH") or 0) > MAX_BODY:
            return JsonResponse({"error": "محتوا بزرگ‌تر از حد مجاز اشتراک است"}, status=413)
        raw = request.body
        if len(raw) > MAX_BODY:
            return JsonResponse({"error": "محتوا بزرگ‌تر از حد مجاز اشتراک است"}, status=413)
        payload = json.loads(raw)
        if not isinstance(payload, dict) or set(payload) != {"version", "slug", "inputs", "outputs"} or payload["version"] != 1:
            raise ValueError("نسخهٔ اشتراک نامعتبر است")
        if not isinstance(payload["inputs"], dict) or not isinstance(payload["outputs"], dict):
            raise ValueError("ورودی و خروجی نامعتبر است")
        if not any(t["slug"] == payload["slug"] for t in _read_manifest()):
            raise ValueError("ابزار یافت نشد")
        validate_tree(payload)
    except (ValueError, TypeError, RecursionError, UnicodeDecodeError):
        return JsonResponse({"error": "محتوای اشتراک نامعتبر است یا از محدودیت‌ها بیشتر است"}, status=400)
    # Do not trust forwarded addresses supplied by the caller.
    bucket = "snapshot-rate:" + request.META.get("REMOTE_ADDR", "unknown")
    cache.add(bucket, 0, 3600)
    if cache.incr(bucket) > 20:
        return JsonResponse({"error": "سقف ساخت لینک در این ساعت پر شده است؛ بعداً تلاش کنید"}, status=429)
    SharedSnapshot.objects.filter(expires_at__lte=timezone.now()).delete()
    entry = SharedSnapshot.objects.create(
        token=secrets.token_urlsafe(24), delete_token=secrets.token_urlsafe(32),
        tool_slug=payload["slug"], payload=payload,
        expires_at=timezone.now() + timedelta(days=30),
    )
    return JsonResponse({
        "token": entry.token, "deleteToken": entry.delete_token,
        "url": f"/tool/{entry.tool_slug}/?share={entry.token}",
        "expiresAt": entry.expires_at.isoformat(),
    }, status=201)


@never_cache
@require_http_methods(["GET", "DELETE"])
def snapshot_detail(request, token):
    try:
        entry = SharedSnapshot.objects.get(token=token, expires_at__gt=timezone.now())
    except SharedSnapshot.DoesNotExist:
        return JsonResponse({"error": "این اشتراک حذف شده، منقضی شده یا وجود ندارد"}, status=404)
    if request.method == "DELETE":
        if not secrets.compare_digest(request.headers.get("X-Delete-Token", ""), entry.delete_token):
            return JsonResponse({"error": "اجازهٔ حذف ندارید"}, status=403)
        entry.delete()
        return JsonResponse({"ok": True})
    response = JsonResponse({"snapshot": entry.payload, "expiresAt": entry.expires_at.isoformat()})
    response["X-Robots-Tag"] = "noindex, nofollow, noarchive"
    return response
