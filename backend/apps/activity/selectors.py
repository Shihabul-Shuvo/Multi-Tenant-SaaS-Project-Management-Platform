from django.db.models import QuerySet

from apps.organizations.models import Membership
from apps.projects.selectors import projects_visible_to

from .models import Activity


def activities_visible_to(membership: Membership) -> QuerySet[Activity]:
    """Admins see everything. Others see only the projects they belong to."""
    activities = Activity.objects.filter(organization=membership.organization).select_related(
        "actor", "project", "task"
    )
    if membership.is_admin:
        return activities
    return activities.filter(project__in=projects_visible_to(membership))
