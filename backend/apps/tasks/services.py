from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.activity.models import Activity
from apps.activity.services import activity_record
from apps.common.exceptions import BusinessRuleViolation
from apps.common.services import apply_changes
from apps.notifications.tasks import notify_about_activity
from apps.projects.models import Project
from apps.projects.services import project_stats_invalidate

from .models import Comment, Task


def ensure_not_archived(project: Project) -> None:
    if project.status == Project.Status.ARCHIVED:
        raise BusinessRuleViolation("This project is archived.", code="project_archived")


def _record_and_notify(*, task: Task, actor: User, verb: str, changes=None) -> None:
    activity = activity_record(
        organization=task.project.organization,
        project=task.project,
        task=task,
        actor=actor,
        verb=verb,
        target=str(task),
        changes=changes,
    )
    new_assignee_id = task.assignee_id if changes and "assignee" in changes else None
    # The worker must not start before this transaction is visible to it.
    transaction.on_commit(
        lambda: notify_about_activity.delay(activity.pk, new_assignee_id), robust=True
    )


@transaction.atomic
def task_create(*, project: Project, reporter: User, **fields) -> Task:
    # The row lock makes concurrent requests take turns, so numbers never repeat.
    project = Project.objects.select_for_update().get(pk=project.pk)
    ensure_not_archived(project)
    project.last_task_number += 1
    project.save(update_fields=["last_task_number"])

    task = Task(project=project, number=project.last_task_number, reporter=reporter, **fields)
    if task.status == Task.Status.DONE:
        task.completed_at = timezone.now()
    task.save()

    changes = {"assignee": [None, task.assignee.full_name]} if task.assignee else {}
    _record_and_notify(task=task, actor=reporter, verb=Activity.Verb.TASK_CREATED, changes=changes)
    project_stats_invalidate(project.pk)
    return task


@transaction.atomic
def task_update(*, task: Task, actor: User, **fields) -> Task:
    task = Task.objects.select_for_update(of=["self"]).select_related("project").get(pk=task.pk)
    ensure_not_archived(task.project)

    reopened = task.status == Task.Status.DONE and fields.get("status", task.status) != task.status
    if reopened and not task.project.members.filter(pk=task.assignee_id).exists():
        # Finished tasks keep an assignee who has left. Open ones must not.
        fields.setdefault("assignee", None)

    changes = apply_changes(task, fields)
    if not changes:
        return task
    if "status" in changes:
        task.completed_at = timezone.now() if task.status == Task.Status.DONE else None
    task.save()

    _record_and_notify(task=task, actor=actor, verb=Activity.Verb.TASK_UPDATED, changes=changes)
    project_stats_invalidate(task.project_id)
    return task


@transaction.atomic
def task_delete(*, task: Task, actor: User) -> None:
    ensure_not_archived(task.project)
    activity_record(
        organization=task.project.organization,
        project=task.project,
        actor=actor,
        verb=Activity.Verb.TASK_DELETED,
        target=str(task),
    )
    task.delete()
    project_stats_invalidate(task.project_id)


@transaction.atomic
def comment_create(*, task: Task, author: User, body: str) -> Comment:
    ensure_not_archived(task.project)
    comment = Comment.objects.create(task=task, author=author, body=body)
    _record_and_notify(task=task, actor=author, verb=Activity.Verb.TASK_COMMENTED)
    return comment
