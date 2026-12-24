from django.db import IntegrityError, transaction
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from apps.common.exceptions import BusinessRuleViolation

from .models import User


def user_create(*, email: str, full_name: str, password: str) -> User:
    try:
        with transaction.atomic():
            return User.objects.create_user(email=email, full_name=full_name, password=password)
    except IntegrityError as exc:  # two sign-ups with the same address at once
        raise BusinessRuleViolation(
            "An account with this email already exists.", code="email_taken"
        ) from exc


@transaction.atomic
def user_change_password(*, user: User, new_password: str) -> None:
    """Set a new password and sign the user out of every device."""
    user.set_password(new_password)
    user.save(update_fields=["password"])
    BlacklistedToken.objects.bulk_create(
        [BlacklistedToken(token=token) for token in OutstandingToken.objects.filter(user=user)],
        ignore_conflicts=True,
    )
