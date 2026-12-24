from smtplib import SMTPException

from celery import shared_task
from django.conf import settings
from django.utils import timezone

from apps.common.email import send_text_email

from .models import Invitation


def invitation_url(token: str) -> str:
    return f"{settings.FRONTEND_URL}/invitations/{token}"


@shared_task(autoretry_for=(SMTPException, OSError), retry_backoff=True, max_retries=5)
def send_invitation_email(invitation_id: int, token: str) -> None:
    invitation = (
        Invitation.objects.select_related("organization", "invited_by")
        .filter(pk=invitation_id, token_hash=Invitation.hash_token(token))
        .first()
    )
    if invitation is None:  # accepted, revoked or replaced while the task was queued
        return
    inviter = invitation.invited_by.full_name
    send_text_email(
        subject=f"{inviter} invited you to {invitation.organization.name}",
        message=(
            f"{inviter} invited you to join {invitation.organization.name}.\n\n"
            f"Accept the invitation: {invitation_url(token)}\n\n"
            f"The link expires on {invitation.expires_at:%d %B %Y}."
        ),
        to=invitation.email,
    )


@shared_task
def delete_expired_invitations() -> None:
    Invitation.objects.filter(expires_at__lte=timezone.now()).delete()
