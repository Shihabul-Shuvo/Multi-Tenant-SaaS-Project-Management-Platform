from datetime import timedelta

import pytest
from django.utils import timezone

from apps.projects.models import Project
from apps.tasks.models import Task

from .factories import TaskFactory


def test_creator_can_open_the_new_project(world, client_for):
    client = client_for(world.idle_manager)
    response = client.post(f"{world.url}/projects/", {"name": "Mobile app", "key": "APP"})
    assert response.status_code == 201
    assert client.get(f"{world.url}/projects/APP/").data["created_by"]["id"] == (
        world.idle_manager.pk
    )


@pytest.mark.parametrize(
    ("data", "field"),
    [
        ({"key": "WEB"}, "key"),
        ({"key": "web"}, "key"),
        ({"key": "1A"}, "key"),
        ({"key": "APP", "start_date": "2026-05-02", "due_date": "2026-05-01"}, "due_date"),
    ],
)
def test_invalid_projects_are_rejected(world, client_for, data, field):
    response = client_for(world.admin).post(f"{world.url}/projects/", {"name": "X", **data})
    assert response.status_code == 400
    assert list(response.data["fields"]) == [field]


def test_due_date_is_checked_against_the_stored_start_date(world, client_for):
    Project.objects.update(start_date="2026-05-02")
    response = client_for(world.admin).patch(f"{world.project_url}/", {"due_date": "2026-05-01"})
    assert response.status_code == 400


def test_key_is_fixed_after_creation(world, client_for):
    response = client_for(world.admin).patch(f"{world.project_url}/", {"key": "NEW"})
    assert "key" in response.data["fields"]


def test_project_list_counts_tasks_once(world, client_for):
    TaskFactory(project=world.project, status=Task.Status.DONE)
    for user in (world.admin, world.member):
        [project] = client_for(user).get(f"{world.url}/projects/").data["results"]
        assert (project["task_count"], project["done_count"]) == (3, 1)


def test_stats_are_refreshed_when_tasks_change(
    world, client_for, django_capture_on_commit_callbacks
):
    client = client_for(world.manager)
    world.task.due_date = timezone.localdate() - timedelta(days=1)
    world.task.save()
    url = f"{world.project_url}/stats/"

    assert client.get(url).data == {
        "total": 2,
        "overdue": 1,
        "unassigned": 1,
        "by_status": {"todo": 2, "in_progress": 0, "in_review": 0, "done": 0},
    }
    with django_capture_on_commit_callbacks(execute=True):
        client.patch(f"{world.task_url}/", {"status": "done"})
    stats = client.get(url).data
    assert stats["overdue"] == 0
    assert stats["by_status"]["done"] == 1


def test_leaving_a_project_unassigns_open_tasks(world, client_for):
    member = world.project.project_members.get(user=world.member)
    client_for(world.manager).delete(f"{world.project_url}/members/{member.pk}/")
    world.task.refresh_from_db()
    assert world.task.assignee is None
    assert client_for(world.member).get(f"{world.project_url}/").status_code == 404


def test_archived_projects_are_read_only(world, client_for):
    client = client_for(world.manager)
    comments = f"{world.task_url}/comments/"
    comment = client.post(comments, {"body": "Before"}).data["id"]
    client.patch(f"{world.project_url}/", {"status": "archived"})

    responses = [
        client.post(f"{world.project_url}/tasks/", {"title": "Late idea"}),
        client.patch(f"{world.task_url}/", {"status": "done"}),
        client.delete(f"{world.task_url}/"),
        client.post(comments, {"body": "After"}),
        client.patch(f"{comments}{comment}/", {"body": "Edited"}),
        client.delete(f"{comments}{comment}/"),
    ]
    assert [r.data["code"] for r in responses] == ["project_archived"] * 6
    assert client.get(f"{world.task_url}/").status_code == 200
