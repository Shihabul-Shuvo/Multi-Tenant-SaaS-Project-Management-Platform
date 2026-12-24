import secrets

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.text import slugify
from rest_framework.exceptions import NotFound

from apps.accounts.models import User
from apps.activity.models import Activity
from apps.activity.services import activity_record
from apps.common.exceptions import BusinessRuleViolation
from apps.projects.services import project_members_remove_user

from .models import Invitation, Membership, Organization, Role
from .tasks import send_invitation_email

# Organization slugs are the first part of frontend URLs, next to these paths.
RESERVED_SLUGS = {"admin", "api", "assets", "invitations", "login", "register", "static"}


@transaction.atomic
def organization_create(*, name: str, user: User) -> Organization:
    base = slugify(name)[:50] or "team"
    organization = None
    slug = f"{base}-team" if base in RESERVED_SLUGS else base
    while organization is None:
        try:
            with transaction.atomic():
                organization = Organization.objects.create(name=name, slug=slug, created_by=user)
        except IntegrityError:
            slug = f"{base}-{secrets.token_hex(3)}"
    Membership.objects.create(organization=organization, user=user, role=Role.ADMIN)
    return organization


@transaction.atomic
def invitation_create(
    *, organization: Organization, email: str, invited_by: User, role: str = Role.MEMBER
) -> tuple[Invitation, str]:
    """Invite someone by email. Inviting the same address again replaces the old link."""
    if organization.memberships.filter(user__email__iexact=email).exists():
        raise BusinessRuleViolation("This person is already a member.", code="already_member")

    token = secrets.token_urlsafe(32)
    invitation, _ = Invitation.objects.update_or_create(
        organization=organization,
        email=email.lower(),
        defaults={
            "role": role,
            "invited_by": invited_by,
            "token_hash": Invitation.hash_token(token),
            "expires_at": timezone.now() + settings.INVITATION_LIFETIME,
        },
    )
    activity_record(
        organization=organization,
        actor=invited_by,
        verb=Activity.Verb.MEMBER_INVITED,
        target=invitation.email,
    )
    transaction.on_commit(
        lambda: send_invitation_email.delay(invitation.pk, token),
        robust=True,
    )
    return invitation, token


def invitation_accept(*, token: str, user: User) -> Membership:
    with transaction.atomic():
        invitation = (
            Invitation.objects.select_for_update(of=["self"])
            .select_related("organization")
            .filter(token_hash=Invitation.hash_token(token))
            .first()
        )
        if invitation is None or invitation.is_expired:
            raise BusinessRuleViolation(
                "This invitation is invalid or has expired.", code="invalid_invitation"
            )
        if invitation.email != user.email.lower():
            raise BusinessRuleViolation(
                "This invitation was sent to a different email address.", code="wrong_account"
            )

        membership, created = Membership.objects.get_or_create(
            organization=invitation.organization, user=user, defaults={"role": invitation.role}
        )
        invitation.delete()
        if created:
            activity_record(
                organization=membership.organization,
                actor=user,
                verb=Activity.Verb.MEMBER_JOINED,
                target=user.full_name,
            )
    return membership


def _lock_membership(membership: Membership) -> Membership:
    """Lock the organization first so two admins cannot demote each other at once."""
    Organization.objects.select_for_update().get(pk=membership.organization_id)
    try:
        membership.refresh_from_db()
    except Membership.DoesNotExist as exc:  # removed while we waited for the lock
        raise NotFound from exc
    return membership


def _ensure_another_admin(membership: Membership) -> None:
    others = Membership.objects.filter(
        organization_id=membership.organization_id, role=Role.ADMIN
    ).exclude(pk=membership.pk)
    if not others.exists():
        raise BusinessRuleViolation("An organization needs at least one admin.", code="last_admin")


@transaction.atomic
def membership_change_role(*, membership: Membership, role: str, actor: User) -> Membership:
    membership = _lock_membership(membership)
    if membership.role == role:
        return membership
    if membership.is_admin:
        _ensure_another_admin(membership)

    previous = membership.role
    membership.role = role
    membership.save(update_fields=["role", "updated_at"])
    activity_record(
        organization=membership.organization,
        actor=actor,
        verb=Activity.Verb.MEMBER_ROLE_CHANGED,
        target=membership.user.full_name,
        changes={"role": [previous, role]},
    )
    return membership


@transaction.atomic
def membership_remove(*, membership: Membership, actor: User) -> None:
    membership = _lock_membership(membership)
    if membership.is_admin:
        _ensure_another_admin(membership)

    project_members_remove_user(organization=membership.organization, user=membership.user)
    activity_record(
        organization=membership.organization,
        actor=actor,
        verb=Activity.Verb.MEMBER_REMOVED,
        target=membership.user.full_name,
    )
    membership.delete()
