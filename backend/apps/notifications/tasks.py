from smtplib import SMTPException

from celery import shared_task
from django.conf import settings

from apps.activity.models import Activity
from apps.common.email import send_text_email

from .models import Notification
from .services import notifications_create_due_soon, notifications_create_for_activity


@shared_task
def notify_about_activity(activity_id: int, new_assignee_id: int | None = None) -> None:
    activity = (
        Activity.objects.select_related("actor", "task__project")
        .filter(pk=activity_id, task__isnull=False)
        .first()
    )
    if activity is None:  # the task was deleted before the worker got here
        return
    notifications_create_for_activity(activity, new_assignee_id)

    assigned = Notification.objects.filter(
        dedupe_key=f"activity:{activity_id}", kind=Notification.Kind.ASSIGNED
    )
    for notification_id in assigned.values_list("pk", flat=True):
        send_assignment_email.delay(notification_id)


@shared_task(autoretry_for=(SMTPException, OSError), retry_backoff=True, max_retries=5)
def send_assignment_email(notification_id: int) -> None:
    notification = (
        Notification.objects.select_related("recipient", "organization", "task__project")
        .filter(pk=notification_id)
        .first()
    )
    if notification is None:
        return
    task = notification.task
    url = (
        f"{settings.FRONTEND_URL}/{notification.organization.slug}"
        f"/projects/{task.project.key}/tasks/{task.number}"
    )
    send_text_email(
        subject=f"[{task.reference}] {task.title}",
        message=f"{notification.message}.\n\n{url}",
        to=notification.recipient.email,
    )


@shared_task
def send_due_date_reminders() -> None:
    notifications_create_due_soon()
