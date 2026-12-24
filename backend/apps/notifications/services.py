from datetime import timedelta

from django.db.models import F, Q
from django.utils import timezone

from apps.accounts.models import User
from apps.activity.models import Activity
from apps.organizations.models import Role
from apps.projects.models import Project
from apps.tasks.models import Task

from .models import Notification

Kind = Notification.Kind


def notifications_create_for_activity(
    activity: Activity, new_assignee_id: int | None = None
) -> None:
    """Turn one activity into notifications for the people it concerns.

    The new assignee is passed in because the task may have been reassigned
    again by the time the worker runs.
    """
    task = activity.task
    actor = activity.actor.full_name if activity.actor else "Someone"
    messages: dict[int, tuple[str, str]] = {}

    if activity.verb == Activity.Verb.TASK_COMMENTED:
        involved = {task.assignee_id, task.reporter_id}
        involved.update(task.comments.values_list("author_id", flat=True))
        messages = dict.fromkeys(involved, (Kind.COMMENTED, f"{actor} commented on {task}"))
    if "status" in activity.changes:
        label = Task.Status(activity.changes["status"][1]).label
        messages[task.reporter_id] = (Kind.STATUS_CHANGED, f"{actor} moved {task} to {label}")
    if new_assignee_id:
        messages[new_assignee_id] = (Kind.ASSIGNED, f"{actor} assigned {task} to you")

    messages.pop(None, None)
    messages.pop(activity.actor_id, None)
    allowed = _users_with_access(task.project, messages)
    _create(
        Notification(
            organization_id=activity.organization_id,
            recipient_id=user_id,
            task=task,
            kind=kind,
            message=message[:300],
            dedupe_key=f"activity:{activity.pk}",
        )
        for user_id, (kind, message) in messages.items()
        if user_id in allowed
    )


def notifications_create_due_soon() -> None:
    """Remind assignees about open tasks due today or tomorrow, once per due date."""
    today = timezone.localdate()
    tasks = (
        Task.objects.filter(due_date__range=(today, today + timedelta(days=1)))
        .exclude(status=Task.Status.DONE)
        .exclude(assignee=None)
        .filter(project__status=Project.Status.ACTIVE, project__members=F("assignee"))
        .select_related("project")
    )
    _create(
        Notification(
            organization_id=task.project.organization_id,
            recipient_id=task.assignee_id,
            task=task,
            kind=Kind.DUE_SOON,
            message=f"{task} is due on {task.due_date:%d %b}"[:300],
            dedupe_key=f"due:{task.pk}:{task.due_date}",
        )
        for task in tasks
    )


def _users_with_access(project: Project, user_ids) -> set[int]:
    """Drop people who took part once but have since left the project."""
    return set(
        User.objects.filter(pk__in=list(user_ids))
        .filter(
            Q(project_members__project=project)
            | Q(
                memberships__organization_id=project.organization_id,
                memberships__role=Role.ADMIN,
            )
        )
        .values_list("pk", flat=True)
    )


def _create(notifications) -> None:
    Notification.objects.bulk_create(notifications, batch_size=500, ignore_conflicts=True)
