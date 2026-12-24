from datetime import timedelta

import pytest
from django.core import mail
from django.utils import timezone

from apps.activity.models import Activity
from apps.notifications.models import Notification
from apps.notifications.tasks import notify_about_activity, send_due_date_reminders
from apps.projects.models import Project
from apps.tasks.models import Task
from apps.tasks.services import comment_create, task_create, task_update

from .factories import TaskFactory


@pytest.fixture
def run_jobs(django_capture_on_commit_callbacks):
    """Run the Celery jobs that a block of code queues on commit."""
    return lambda: django_capture_on_commit_callbacks(execute=True)


def inbox(user):
    return list(user.notifications.values_list("kind", flat=True))


def test_assignee_is_notified_and_emailed(world, run_jobs):
    with run_jobs():
        task_create(
            project=world.project, reporter=world.manager, title="New", assignee=world.member
        )
    assert inbox(world.member) == ["assigned"]
    assert inbox(world.manager) == []
    [message] = mail.outbox
    assert message.to == [world.member.email]
    assert "/acme/projects/WEB/tasks/3" in message.body


def test_assigning_yourself_is_silent(world, run_jobs):
    with run_jobs():
        task_update(task=world.unassigned_task, actor=world.manager, assignee=world.manager)
    assert not Notification.objects.exists()


def test_reporter_hears_about_status_changes(world, run_jobs):
    with run_jobs():
        task_update(task=world.task, actor=world.member, status=Task.Status.IN_REVIEW)
    assert inbox(world.manager) == ["status_changed"]
    assert "In review" in world.manager.notifications.get().message


def test_comments_reach_everyone_involved_except_the_author(world, run_jobs):
    with run_jobs():
        comment_create(task=world.task, author=world.admin, body="Any news?")
    with run_jobs():
        comment_create(task=world.task, author=world.member, body="Almost done.")
    assert inbox(world.admin) == ["commented"]
    assert inbox(world.manager) == ["commented", "commented"]
    assert inbox(world.member) == ["commented"]


def test_people_who_left_the_project_hear_nothing(world, run_jobs):
    world.project.project_members.filter(user=world.manager).delete()
    with run_jobs():
        comment_create(task=world.task, author=world.member, body="Internal details")
    assert inbox(world.manager) == []


def test_running_a_job_twice_notifies_once(world, run_jobs):
    with run_jobs():
        comment_create(task=world.task, author=world.member, body="Hello")
    notify_about_activity(Activity.objects.get().pk)
    assert inbox(world.manager) == ["commented"]


def test_due_reminders(world):
    today = timezone.localdate()
    due = {"project": world.project, "assignee": world.member}
    TaskFactory(**due, title="Today", due_date=today)
    TaskFactory(**due, title="Tomorrow", due_date=today + timedelta(days=1))
    TaskFactory(**due, title="Later", due_date=today + timedelta(days=2))
    TaskFactory(**due, title="Finished", due_date=today, status=Task.Status.DONE)
    TaskFactory(project=world.project, title="Nobody's", due_date=today)

    send_due_date_reminders()
    send_due_date_reminders()

    titles = world.member.notifications.values_list("task__title", flat=True)
    assert sorted(titles) == ["Today", "Tomorrow"]


def test_no_reminders_for_paused_projects(world):
    Project.objects.update(status=Project.Status.ON_HOLD)
    TaskFactory(project=world.project, assignee=world.member, due_date=timezone.localdate())
    send_due_date_reminders()
    assert not Notification.objects.exists()


def test_reading_notifications(world, client_for, run_jobs):
    for body in ("One", "Two"):
        with run_jobs():
            comment_create(task=world.task, author=world.member, body=body)
    client, url = client_for(world.manager), f"{world.url}/notifications/"

    newest = client.get(url).data["results"][0]
    assert newest["project_key"] == "WEB"
    assert client.post(f"{url}{newest['id']}/read/").data["read_at"] is not None
    assert client.get(url, {"unread": "true"}).data["count"] == 1
    assert client_for(world.member).post(f"{url}{newest['id']}/read/").status_code == 404

    client.post(f"{url}read-all/")
    assert client.get(url, {"unread": "true"}).data["count"] == 0


def test_no_reminders_after_leaving_the_project(world):
    TaskFactory(project=world.project, assignee=world.idle_member, due_date=timezone.localdate())
    send_due_date_reminders()
    assert not Notification.objects.exists()


def test_quick_reassignment_notifies_each_person_once(world, run_jobs):
    with run_jobs():
        for assignee in (world.manager, world.member):
            task_update(task=world.unassigned_task, actor=world.admin, assignee=assignee)
    assert inbox(world.manager) == ["assigned"]
    assert inbox(world.member) == ["assigned"]


def test_line_breaks_in_titles_do_not_break_emails(world, run_jobs):
    with run_jobs():
        task_create(
            project=world.project, reporter=world.manager, title="Two\nlines", assignee=world.member
        )
    assert mail.outbox[0].subject == "[WEB-3] Two lines"
