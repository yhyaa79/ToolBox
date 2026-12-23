# path: core/middleware.py
"""Security headers middleware.

CSP policy allows:
  - 'self' for our own scripts/styles
  - 'wasm-unsafe-eval' for FFmpeg.wasm, HEIC WASM
  - blob: for dynamically-loaded workers (pdf.js worker, FFmpeg worker) and PDF preview
  - https://cdn.jsdelivr.net for lazy-loaded CDN libraries
"""
import secrets


class SecurityHeadersMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.csp_nonce = secrets.token_urlsafe(16)
        response = self.get_response(request)
        csp = (
            "default-src 'self'; "
            "script-src 'self' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob:; "
            "font-src 'self'; "
            "connect-src 'self' blob: https://cdn.jsdelivr.net; "
            "media-src 'self' blob:; "
            "frame-src 'self' blob:; "
            "worker-src 'self' blob:; "
            "frame-ancestors 'none'; "
            "base-uri 'self'; "
            "form-action 'self'"
        )
        response["Content-Security-Policy"] = csp
        response["Referrer-Policy"] = "no-referrer"
        response["X-Content-Type-Options"] = "nosniff"
        response["X-Frame-Options"] = "DENY"
        response["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        return response