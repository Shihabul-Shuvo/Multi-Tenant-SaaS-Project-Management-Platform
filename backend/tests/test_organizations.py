import re
from datetime import timedelta

import pytest
from django.core import mail
from django.utils import timezone

from apps.organizations.models import Invitation, Membership, Organization, Role
from apps.organizations.services import invitation_create
from apps.organizations.tasks import delete_expired_invitations
from apps.projects.models import ProjectMember
from apps.tasks.models import Task

from .factories import MembershipFactory, TaskFactory, UserFactory

pytestmark = pytest.mark.django_db

ACCEPT = "/api/v1/invitations/accept/"


def membership_url(world, user):
    membership = Membership.objects.get(organization=world.organization, user=user)
    return f"{world.url}/members/{membership.pk}/"


def test_creator_becomes_admin_and_slugs_do_not_collide(client_for):
    client = client_for(UserFactory())
    first = client.post("/api/v1/organizations/", {"name": "Blue Sky"})
    second = client.post("/api/v1/organizations/", {"name": "Blue Sky"})

    assert first.status_code == second.status_code == 201
    assert first.data["role"] == Role.ADMIN
    assert first.data["slug"] == "blue-sky"
    assert second.data["slug"].startswith("blue-sky-")


def test_names_without_latin_letters_still_get_a_slug(client_for):
    response = client_for(UserFactory()).post("/api/v1/organizations/", {"name": "ঢাকা"})
    assert response.data["slug"] == "team"


def test_slugs_do_not_shadow_frontend_routes(client_for):
    response = client_for(UserFactory()).post("/api/v1/organizations/", {"name": "Login"})
    assert response.data["slug"] == "login-team"


def test_list_shows_only_my_organizations(world, client_for):
    response = client_for(world.member).get("/api/v1/organizations/")
    assert [(o["slug"], o["role"]) for o in response.data["results"]] == [("acme", "member")]


class TestInvitations:
    def invite(self, client, world, email="new@example.com", role="manager"):
        return client.post(f"{world.url}/invitations/", {"email": email, "role": role})

    def test_invited_person_joins_with_the_given_role(
        self, world, client_for, django_capture_on_commit_callbacks
    ):
        with django_capture_on_commit_callbacks(execute=True):
            response = self.invite(client_for(world.admin), world)
        assert response.status_code == 201
        assert mail.outbox[0].to == ["new@example.com"]
        token = re.search(r"/invitations/(\S+)", mail.outbox[0].body).group(1)
        assert response.data["url"].endswith(token)

        guest = UserFactory(email="new@example.com")
        response = client_for(guest).post(ACCEPT, {"token": token})
        assert response.status_code == 200
        assert response.data["slug"] == "acme"
        assert world.organization.memberships.get(user=guest).role == Role.MANAGER
        assert client_for(guest).post(ACCEPT, {"token": token}).status_code == 409

    def test_token_is_not_stored_or_listed(self, world, client_for):
        client = client_for(world.admin)
        token = self.invite(client, world).data["url"].rsplit("/", 1)[1]
        assert Invitation.objects.get().token_hash != token
        assert token not in str(client.get(f"{world.url}/invitations/").data)

    def test_someone_else_cannot_use_the_link(self, world, client_for):
        token = self.invite(client_for(world.admin), world).data["url"].rsplit("/", 1)[1]
        response = client_for(world.stranger).post(ACCEPT, {"token": token})
        assert response.status_code == 409
        assert response.data["code"] == "wrong_account"

    def test_expired_links_do_not_work(self, world, client_for):
        guest = UserFactory()
        invitation, token = invitation_create(
            organization=world.organization, email=guest.email, invited_by=world.admin
        )
        invitation.expires_at = timezone.now() - timedelta(seconds=1)
        invitation.save()
        response = client_for(guest).post(ACCEPT, {"token": token})
        assert response.data["code"] == "invalid_invitation"

        delete_expired_invitations()
        assert not Invitation.objects.exists()

    def test_inviting_again_replaces_the_link(self, world, client_for):
        client, guest = client_for(world.admin), UserFactory(email="new@example.com")
        old = self.invite(client, world).data["url"].rsplit("/", 1)[1]
        new = self.invite(client, world).data["url"].rsplit("/", 1)[1]
        assert client_for(guest).post(ACCEPT, {"token": old}).status_code == 409
        assert client_for(guest).post(ACCEPT, {"token": new}).status_code == 200

    def test_members_cannot_be_invited(self, world, client_for):
        response = self.invite(client_for(world.admin), world, email=world.member.email.upper())
        assert response.data["code"] == "already_member"


class TestMembers:
    def test_the_last_admin_can_neither_leave_nor_step_down(self, world, client_for):
        client, url = client_for(world.admin), membership_url(world, world.admin)
        assert client.delete(url).data["code"] == "last_admin"
        assert client.patch(url, {"role": "member"}).data["code"] == "last_admin"

    def test_an_admin_can_leave_when_another_remains(self, world, client_for):
        MembershipFactory(organization=world.organization, role=Role.ADMIN)
        response = client_for(world.admin).delete(membership_url(world, world.admin))
        assert response.status_code == 204

    def test_a_member_can_leave(self, world, client_for):
        client = client_for(world.member)
        assert client.delete(membership_url(world, world.member)).status_code == 204
        assert client.get(f"{world.url}/").status_code == 404

    def test_removal_frees_open_tasks_but_keeps_history(self, world, client_for):
        finished = TaskFactory(
            project=world.project, assignee=world.member, status=Task.Status.DONE
        )
        elsewhere = TaskFactory(assignee=world.member)

        client_for(world.admin).delete(membership_url(world, world.member))

        for task in (world.task, finished, elsewhere):
            task.refresh_from_db()
        assert world.task.assignee is None
        assert finished.assignee == world.member
        assert elsewhere.assignee == world.member
        assert not ProjectMember.objects.filter(user=world.member).exists()


def test_deleting_an_organization_takes_its_data_along(world, client_for):
    client_for(world.admin).delete(f"{world.url}/")
    assert not Organization.objects.filter(slug="acme").exists()
    assert not Task.objects.exists()
