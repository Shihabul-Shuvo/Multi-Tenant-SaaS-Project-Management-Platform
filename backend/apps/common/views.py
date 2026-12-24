from django.conf import settings
from django.db import connection
from django.http import HttpResponseNotFound, JsonResponse
from django.shortcuts import render
from django.views.decorators.cache import never_cache


@never_cache
def health(request):
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
    return JsonResponse({"status": "ok"})


@never_cache
def frontend(request):
    if not (settings.FRONTEND_DIST / "index.html").exists():
        return HttpResponseNotFound("The frontend is not built. API docs are at /api/docs/.")
    return render(request, "index.html")
