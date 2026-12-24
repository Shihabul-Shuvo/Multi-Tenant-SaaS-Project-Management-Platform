from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property

from apps.organizations.mixins import OrganizationScopedMixin

from .models import Project
from .selectors import projects_visible_to


class ProjectScopedMixin(OrganizationScopedMixin):
    """Resolves the project named in the URL, if the current user may see it."""

    @cached_property
    def project(self) -> Project:
        return get_object_or_404(
            projects_visible_to(self.membership).select_related("organization"),
            key=self.kwargs["project_key"],
        )
