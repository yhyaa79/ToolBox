# path: core/views_api.py
"""JSON API for history + auth. History endpoints require login."""
import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from .models import HistoryEntry

MAX_SERVER_ITEM_BYTES = 100 * 1024


def _json_body(request):
    try:
        return json.loads(request.body.decode("utf-8") or "{}")
    except Exception:
        return None


def _error(msg, status=400):
    return JsonResponse({"error": msg}, status=status)


# ---------- History ----------

@login_required
@require_http_methods(["GET", "POST"])
def history_collection(request):
    if request.method == "GET":
        limit = request.GET.get("limit", "50")
        try:
            limit = int(limit)
        except ValueError:
            limit = 50
        limit = max(1, min(limit, 200))
        qs = request.user.history_entries.all()[:limit]
        return JsonResponse({
            "items": [
                {
                    "id": e.id,
                    "toolId": e.tool_id,
                    "toolTitle": e.tool_title,
                    "inputSummary": e.input_summary,
                    "outputSummary": e.output_summary,
                    "sizeBytes": e.size_bytes,
                    "createdAt": e.created_at.isoformat(),
                }
                for e in qs
            ]
        })

    data = _json_body(request)
    if not data:
        return _error("بدنه نامعتبر")

    size = data.get("sizeBytes", 0)
    try:
        size = int(size)
    except (TypeError, ValueError):
        size = 0
    if size > MAX_SERVER_ITEM_BYTES:
        return _error("آیتم بزرگ‌تر از حد مجاز سمت سرور ذخیره نمی‌شود", status=413)
    if size < 0:
        size = 0

    entry = HistoryEntry.objects.create(
        user=request.user,
        tool_id=str(data.get("toolId", ""))[:200],
        tool_title=str(data.get("toolTitle", ""))[:200],
        input_summary=data.get("inputSummary") or {},
        output_summary=data.get("outputSummary") or {},
        size_bytes=size,
    )
    return JsonResponse({
        "id": entry.id,
        "createdAt": entry.created_at.isoformat(),
    }, status=201)


@login_required
@require_http_methods(["DELETE"])
def history_delete(request, pk):
    try:
        entry = request.user.history_entries.get(pk=pk)
    except HistoryEntry.DoesNotExist:
        return _error("آیتم یافت نشد", status=404)
    entry.delete()
    return JsonResponse({"ok": True})


@login_required
@require_http_methods(["POST"])
def history_bulk_merge(request):
    data = _json_body(request)
    if not data or not isinstance(data.get("items"), list):
        return _error("بدنه نامعتبر")
    items = data["items"][:500]
    created = 0
    for it in items:
        if not isinstance(it, dict):
            continue
        try:
            size = int(it.get("sizeBytes", 0))
        except (TypeError, ValueError):
            size = 0
        if size < 0 or size > MAX_SERVER_ITEM_BYTES:
            continue
        try:
            HistoryEntry.objects.create(
                user=request.user,
                tool_id=str(it.get("toolId", ""))[:200],
                tool_title=str(it.get("toolTitle", ""))[:200],
                input_summary=it.get("inputSummary") or {},
                output_summary=it.get("outputSummary") or {},
                size_bytes=size,
            )
            created += 1
        except Exception:
            continue
    return JsonResponse({"created": created})


# ---------- Auth ----------

@require_http_methods(["GET"])
def auth_me(request):
    if request.user.is_authenticated:
        return JsonResponse({
            "authenticated": True,
            "id": request.user.id,
            "username": request.user.username,
        })
    return JsonResponse({"authenticated": False})


@require_http_methods(["POST"])
def auth_register(request):
    data = _json_body(request)
    if not data:
        return _error("بدنه نامعتبر")
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    if len(username) < 3 or len(username) > 30:
        return _error("نام کاربری باید بین ۳ تا ۳۰ کاراکتر باشد")
    if not username.replace("_", "").replace("-", "").isalnum():
        return _error("نام کاربری فقط حروف، اعداد، _ و - مجاز است")
    if len(password) < 6:
        return _error("رمز عبور باید حداقل ۶ کاراکتر باشد")
    if User.objects.filter(username=username).exists():
        return _error("این نام کاربری قبلاً گرفته شده")
    user = User.objects.create_user(username=username, password=password)
    login(request, user)
    return JsonResponse({
        "ok": True, "id": user.id, "username": user.username,
    }, status=201)


@require_http_methods(["POST"])
def auth_login(request):
    data = _json_body(request)
    if not data:
        return _error("بدنه نامعتبر")
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    user = authenticate(request, username=username, password=password)
    if not user:
        return _error("نام کاربری یا رمز عبور اشتباه است", status=401)
    login(request, user)
    return JsonResponse({"ok": True, "id": user.id, "username": user.username})


@require_http_methods(["POST"])
def auth_logout(request):
    logout(request)
    return JsonResponse({"ok": True})