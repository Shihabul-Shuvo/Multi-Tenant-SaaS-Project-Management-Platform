from django.db import models

from apps.accounts.models import User


def apply_changes(instance: models.Model, fields: dict) -> dict[str, list]:
    """Set the given fields and return those that changed as ``{name: [old, new]}``."""
    changes = {}
    for name, new in fields.items():
        old = getattr(instance, name)
        if old != new:
            setattr(instance, name, new)
            changes[name] = [_as_json(old), _as_json(new)]
    return changes


def _as_json(value):
    if value is None or isinstance(value, (bool, int)):
        return value
    if isinstance(value, User):
        return value.full_name  # the activity feed should not spread email addresses
    return str(value)
