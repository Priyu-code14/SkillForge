from django.conf import settings
from django.http import HttpResponse


def react_app(request, *args, **kwargs):
    """Serve the built React single-page app (frontend/dist/index.html)."""
    index = settings.REACT_DIST / "index.html"
    if not index.exists():
        return HttpResponse(
            "React build not found. Run: cd frontend && npm install && npm run build "
            "(or use the dev server: npm run dev).",
            status=503, content_type="text/plain",
        )
    return HttpResponse(index.read_text(encoding="utf-8"), content_type="text/html")
