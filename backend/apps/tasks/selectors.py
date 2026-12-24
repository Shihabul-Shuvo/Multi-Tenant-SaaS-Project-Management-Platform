from django.db.models import Count, QuerySet

from apps.organizations.models import Membership
from apps.projects.selectors import projects_visible_to

from .models import Task


def tasks_visible_to(membership: Membership) -> QuerySet[Task]:
    return (
        Task.objects.filter(project__in=projects_visible_to(membership))
        .select_related("project", "assignee", "reporter")
        .annotate(comment_count=Count("comments"))
        .order_by("-created_at", "-id")  # grouped queries ignore Meta.ordering
    )
