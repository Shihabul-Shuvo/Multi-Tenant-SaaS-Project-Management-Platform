from django.core.cache import cache
from django.db.models import Count, Q, QuerySet
from django.utils import timezone

from apps.organizations.models import Membership
from apps.tasks.models import Task

from .models import Project, ProjectMember

STATS_CACHE_SECONDS = 300


def projects_visible_to(membership: Membership) -> QuerySet[Project]:
    """The single place that decides which projects a member of a tenant can see."""
    projects = Project.objects.filter(organization=membership.organization)
    if membership.is_admin:
        return projects
    # A subquery instead of a join, so callers can add Count() without duplicates.
    joined = ProjectMember.objects.filter(user=membership.user).values("project")
    return projects.filter(pk__in=joined)


def with_task_counts(projects: QuerySet[Project]) -> QuerySet[Project]:
    # Django drops Meta.ordering from grouped queries, and pages need a stable order.
    return projects.annotate(
        task_count=Count("tasks"),
        done_count=Count("tasks", filter=Q(tasks__status=Task.Status.DONE)),
    ).order_by("-created_at", "-id")


def stats_cache_key(project_id: int) -> str:
    return f"project-stats:{project_id}"


def project_stats(project: Project) -> dict:
    return cache.get_or_set(
        stats_cache_key(project.pk), lambda: _compute_stats(project), STATS_CACHE_SECONDS
    )


def _compute_stats(project: Project) -> dict:
    totals = project.tasks.aggregate(
        total=Count("pk"),
        overdue=Count(
            "pk", filter=Q(due_date__lt=timezone.localdate()) & ~Q(status=Task.Status.DONE)
        ),
        unassigned=Count("pk", filter=Q(assignee=None) & ~Q(status=Task.Status.DONE)),
    )
    by_status = dict.fromkeys(Task.Status.values, 0)
    by_status.update(project.tasks.order_by().values_list("status").annotate(count=Count("pk")))
    return {**totals, "by_status": by_status}
