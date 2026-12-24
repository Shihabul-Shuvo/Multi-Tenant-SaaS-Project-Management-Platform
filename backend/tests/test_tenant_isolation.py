"""Try to cross the tenant boundary through ids, slugs and foreign keys."""

import pytest

from apps.organizations.models import Membership, Role
from apps.tasks.models import Comment

from .factories import MembershipFactory, ProjectFactory, ProjectMemberFactory, TaskFactory


@pytest.fixture
def other(world):
    """A second tenant whose project has the same key as the first one's."""
    membership = MembershipFactory(role=Role.ADMIN)
    membership.project = ProjectFactory(organization=membership.organization, key="WEB")
    membership.task = TaskFactory(
        project=membership.project, number=1, title="Secret plan", reporter=membership.user
    )
    membership.url = f"/api/v1/organizations/{membership.organization.slug}"
    return membership


def test_lists_never_mix_tenants(world, other, client_for):
    # This user belongs to both tenants, so only the URL separates the data.
    MembershipFactory(organization=other.organization, user=world.admin, role=Role.ADMIN)
    client = client_for(world.admin)
    for path in ("tasks", "projects/WEB/tasks"):
        response = client.get(f"{world.url}/{path}/", {"search": "Secret"})
        assert response.status_code == 200
        assert response.data["count"] == 0
        assert client.get(f"{other.url}/{path}/").data["count"] == 1


def test_a_role_does_not_carry_over_to_another_tenant(world, other, client_for):
    MembershipFactory(organization=other.organization, user=world.admin, role=Role.MEMBER)
    client = client_for(world.admin)
    assert client.patch(f"{other.url}/", {"name": "Mine now"}).status_code == 403
    assert client.get(f"{other.url}/projects/WEB/").status_code == 404


def test_ids_from_another_tenant_are_not_found(world, other, client_for):
    client = client_for(world.admin)
    comment = Comment.objects.create(task=other.task, author=other.user, body="Hidden")
    foreign_member = ProjectMemberFactory(project=other.project, user=other.user)
    membership = Membership.objects.get(pk=other.pk)
    for url in (
        f"{world.url}/members/{membership.pk}/",
        f"{world.project_url}/members/{foreign_member.pk}/",
        f"{world.task_url}/comments/{comment.pk}/",
    ):
        assert client.delete(url).status_code == 404


def test_outsiders_cannot_be_added_or_assigned(world, other, client_for):
    client = client_for(world.admin)
    response = client.post(f"{world.project_url}/members/", {"user_id": other.user.pk})
    assert response.status_code == 404

    for user in (other.user, world.idle_member):
        response = client.patch(f"{world.task_url}/", {"assignee_id": user.pk})
        assert response.status_code == 400
        assert "assignee_id" in response.data["fields"]


def test_activity_is_limited_to_visible_projects(world, client_for):
    admin = client_for(world.admin)
    admin.patch(f"{world.task_url}/", {"title": "Changed"})
    admin.post(f"{world.url}/invitations/", {"email": "x@example.com"})

    def verbs(user):
        response = client_for(user).get(f"{world.url}/activity/")
        return {row["verb"] for row in response.data["results"]}

    assert verbs(world.admin) == {"task_updated", "member_invited"}
    assert verbs(world.member) == {"task_updated"}
    assert verbs(world.idle_manager) == set()
