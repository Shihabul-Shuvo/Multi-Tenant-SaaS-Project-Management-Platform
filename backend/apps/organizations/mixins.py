from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property

from .models import Membership


class OrganizationScopedMixin:
    """Resolves the tenant named in the URL for the current user.

    Non-members get a 404 rather than a 403 so that the API never confirms
    which organizations exist. Views must build their querysets from
    ``self.membership`` or ``self.organization``.
    """

    @cached_property
    def membership(self) -> Membership:
        return get_object_or_404(
            Membership.objects.select_related("organization", "user"),
            organization__slug=self.kwargs["org_slug"],
            user=self.request.user,
        )

    @property
    def organization(self):
        return self.membership.organization
