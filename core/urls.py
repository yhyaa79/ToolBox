# path: core/urls.py
from django.urls import path
from django.views.generic import TemplateView

from . import views, views_api
from . import sharing, offline

urlpatterns = [
    path("", views.home, name="home"),
    path("workspace/", views.workspace, name="workspace"),
    path("sw.js", offline.service_worker, name="service_worker"),
    path("offline/catalog.json", offline.catalog, name="offline_catalog"),
    path("toolbox.webmanifest", offline.webmanifest, name="webmanifest"),
    path("offline/fallback/", TemplateView.as_view(template_name="core/offline.html"), name="offline_fallback"),
    path("api/shares/", sharing.create_snapshot, name="share_create"),
    path("api/shares/<str:token>/", sharing.snapshot_detail, name="share_detail"),
    path("tool/<slug:slug>/", views.tool_page, name="tool_page"),
    path("extension/", views.extension_page, name="extension"),
    path("extension/quick/", views.quick_tool, name="quick_tool"),
    path("extension/catalog.json", views.quick_catalog, name="quick_catalog"),
    path("extension/<slug:slug>/", views.extension_page, name="tool_extension"),
    path("extension/<slug:slug>/download.zip", views.extension_download, name="extension_download"),
    path("privacy/", views.privacy, name="privacy"),
    path("about/", TemplateView.as_view(template_name="core/about.html"), name="about"),
    path("help/", TemplateView.as_view(template_name="core/help.html"), name="help"),

    path("api/history/", views_api.history_collection, name="api_history_collection"),
    path("api/history/bulk-merge/", views_api.history_bulk_merge, name="api_history_bulk_merge"),
    path("api/history/<int:pk>/", views_api.history_delete, name="api_history_delete"),

    path("api/auth/me/", views_api.auth_me, name="api_auth_me"),
    path("api/auth/register/", views_api.auth_register, name="api_auth_register"),
    path("api/auth/login/", views_api.auth_login, name="api_auth_login"),
    path("api/auth/logout/", views_api.auth_logout, name="api_auth_logout"),
]
