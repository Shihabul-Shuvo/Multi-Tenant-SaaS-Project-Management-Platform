from .base import *  # noqa: F403

DEBUG = True
SECRET_KEY = "local-development-key-do-not-use-in-production"
ALLOWED_HOSTS = ["*"]
CORS_ALLOWED_ORIGINS = ["http://localhost:5173"]
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
