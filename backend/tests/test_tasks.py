from datetime import timedelta

import pytest
from django.utils import timezone

from apps.activity.models import Activity
from apps.tasks.models import Task

from .factories import ProjectMemberFactory, TaskFactory


def test_new_tasks_continue_the_numbering(world, client_for):
    client, url = client_for(world.manager), f"{world.project_url}/tasks/"
    first = client.post(url, {"title": "Third", "assignee_id": world.member.pk})
    client.delete(f"{url}3/")
    second = client.post(url, {"title": "Fourth"})

    assert first.data["reference"] == "WEB-3"
    assert first.data["assignee"]["id"] == world.member.pk
    assert first.data["reporter"]["id"] == world.manager.pk
    assert second.data["reference"] == "WEB-4", "numbers of deleted tasks are not reused"


def test_completed_at_follows_the_status(world, client_for):
    client, url = client_for(world.member), f"{world.task_url}/"
    assert client.patch(url, {"status": "done"}).data["completed_at"] is not None
    assert client.patch(url, {"status": "in_progress"}).data["completed_at"] is None


def test_updates_record_what_changed(world, client_for):
    client = client_for(world.manager)
    client.patch(f"{world.task_url}/", {"priority": 4, "assignee_id": None})
    client.patch(f"{world.task_url}/", {"priority": 4})  # changes nothing

    activity = Activity.objects.get(verb=Activity.Verb.TASK_UPDATED)
    assert activity.actor == world.manager
    assert activity.changes == {"priority": [2, 4], "assignee": ["Member", None]}


def test_deleted_tasks_stay_in_the_activity_feed(world, client_for):
    client_for(world.manager).delete(f"{world.task_url}/")
    activity = Activity.objects.get(verb=Activity.Verb.TASK_DELETED)
    assert activity.target.startswith("WEB-1 ")


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ("status=todo&status=done", {1, 2, 3}),
        ("status=done", {3}),
        ("priority=4", {4}),
        ("assignee=me", {1}),
        ("assignee=none", {2, 3, 4}),
        ("assignee=nonsense", set()),
        ("overdue=true", {4}),
        ("overdue=false", {1, 2, 3}),
        ("search=invoice", {4}),
    ],
)
def test_filters(world, client_for, query, expected):
    yesterday = timezone.localdate() - timedelta(days=1)
    TaskFactory(project=world.project, number=3, status=Task.Status.DONE, due_date=yesterday)
    TaskFactory(
        project=world.project,
        number=4,
        status=Task.Status.IN_PROGRESS,
        priority=Task.Priority.URGENT,
        title="Fix invoice total",
        due_date=yesterday,
    )
    response = client_for(world.member).get(f"{world.project_url}/tasks/?{query}")
    assert {task["number"] for task in response.data["results"]} == expected


def test_most_urgent_first(world, client_for):
    TaskFactory(project=world.project, number=3, priority=Task.Priority.URGENT)
    response = client_for(world.member).get(f"{world.project_url}/tasks/?ordering=-priority")
    assert response.data["results"][0]["number"] == 3


@pytest.mark.parametrize("path", ["tasks/", "projects/", "projects/WEB/tasks/", "activity/"])
def test_query_count_does_not_grow_with_the_list(
    world, client_for, django_assert_max_num_queries, path
):
    for _ in range(15):
        member = ProjectMemberFactory(project=world.project).user
        task = TaskFactory(project=world.project, assignee=member, reporter=world.manager)
        Activity.objects.create(
            organization=world.organization,
            project=world.project,
            task=task,
            actor=member,
            verb=Activity.Verb.TASK_CREATED,
            target=str(task),
        )
    client = client_for(world.manager)
    with django_assert_max_num_queries(4):
        assert client.get(f"{world.url}/{path}").status_code == 200


@pytest.mark.parametrize("body", [[{"status": "done"}], 5, "done"])
def test_malformed_bodies_are_validation_errors(world, client_for, body):
    response = client_for(world.member).patch(f"{world.task_url}/", body)
    assert response.status_code == 400


def test_pages_do_not_overlap_when_sorting_by_equal_values(world, client_for):
    TaskFactory.create_batch(60, project=world.project)
    client, seen = client_for(world.member), []
    for page in range(1, 5):
        query = {"ordering": "priority", "page": page}
        response = client.get(f"{world.project_url}/tasks/", query)
        seen += [task["number"] for task in response.data["results"]]
    assert len(seen) == len(set(seen)) == 62


def test_reopening_drops_an_assignee_who_left(world, client_for):
    client = client_for(world.manager)
    client.patch(f"{world.task_url}/", {"status": "done"})
    member = world.project.project_members.get(user=world.member)
    client.delete(f"{world.project_url}/members/{member.pk}/")

    assert client.get(f"{world.task_url}/").data["assignee"]["id"] == world.member.pk
    assert client.patch(f"{world.task_url}/", {"status": "todo"}).data["assignee"] is None
