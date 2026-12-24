from types import SimpleNamespace

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.organizations.models import Role

from .factories import (
    MembershipFactory,
    OrganizationFactory,
    ProjectFactory,
    ProjectMemberFactory,
    TaskFactory,
    UserFactory,
)


@pytest.fixture(autouse=True)
def _empty_cache():
    """Throttle counters and cached stats must not leak between tests."""
    cache.clear()


@pytest.fixture
def client_for():
    def make(user=None):
        client = APIClient()
        if user:
            client.force_authenticate(user)
        return client

    return make


@pytest.fixture
def world(db):
    """One tenant with a person in every position, plus a stranger from another tenant.

    ``manager`` and ``member`` are on the project. ``idle_manager`` and
    ``idle_member`` belong to the organization but not to the project.
    """
    organization = OrganizationFactory(slug="acme")
    users = {
        "admin": Role.ADMIN,
        "manager": Role.MANAGER,
        "member": Role.MEMBER,
        "idle_manager": Role.MANAGER,
        "idle_member": Role.MEMBER,
    }
    world = SimpleNamespace(
        organization=organization, stranger=MembershipFactory(role=Role.ADMIN).user, anonymous=None
    )
    for name, role in users.items():
        user = UserFactory(full_name=name.replace("_", " ").title())
        MembershipFactory(organization=organization, user=user, role=role)
        setattr(world, name, user)

    world.project = ProjectFactory(organization=organization, key="WEB")
    for user in (world.manager, world.member):
        ProjectMemberFactory(project=world.project, user=user)
    world.task = TaskFactory(
        project=world.project, number=1, assignee=world.member, reporter=world.manager
    )
    world.unassigned_task = TaskFactory(project=world.project, number=2, reporter=world.manager)
    world.project.last_task_number = 2
    world.project.save()

    world.url = f"/api/v1/organizations/{organization.slug}"
    world.project_url = f"{world.url}/projects/WEB"
    world.task_url = f"{world.project_url}/tasks/1"
    return world
