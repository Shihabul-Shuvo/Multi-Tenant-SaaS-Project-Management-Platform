from django.core.exceptions import PermissionDenied
from django.http import Http404
from rest_framework import exceptions, status
from rest_framework.views import exception_handler


class BusinessRuleViolation(exceptions.APIException):
    """The request is well formed but breaks a rule of the domain."""

    status_code = status.HTTP_409_CONFLICT
    default_code = "conflict"


def api_exception_handler(exc, context):
    """Give every error the same shape: code, message and, for bad input, fields."""
    if isinstance(exc, Http404):
        exc = exceptions.NotFound()
    elif isinstance(exc, PermissionDenied):
        exc = exceptions.PermissionDenied()

    response = exception_handler(exc, context)
    if response is None:
        return None

    if isinstance(exc, exceptions.ValidationError):
        fields = exc.detail if isinstance(exc.detail, dict) else {"non_field_errors": exc.detail}
        response.data = {
            "code": "validation_error",
            "message": "Some fields are invalid.",
            "fields": fields,
        }
        return response

    detail = exc.detail
    if isinstance(detail, dict):  # simplejwt nests its message and code
        detail = detail.get("detail", detail)
    response.data = {"code": getattr(detail, "code", exc.default_code), "message": str(detail)}
    return response
