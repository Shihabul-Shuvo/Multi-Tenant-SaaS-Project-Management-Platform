"""Races need real transactions, so these tests run in separate threads."""

from concurrent.futures import ThreadPoolExecutor

import pytest
from django.db import connection

from apps.common.exceptions import BusinessRuleViolation
from apps.organizations.models import Membership, Role
from apps.organizations.services import membership_change_role
from apps.tasks.models import Task
from apps.tasks.services import task_create

from .factories import MembershipFactory, OrganizationFactory, ProjectFactory, UserFactory

pytestmark = pytest.mark.django_db(transaction=True)


def run_in_threads(function, arguments):
    def call(argument):
        try:
            return function(argument)
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=len(arguments)) as pool:
        return list(pool.map(call, arguments))


def test_simultaneous_tasks_get_different_numbers():
    project, user = ProjectFactory(), UserFactory()
    run_in_threads(
        lambda n: task_create(project=project, reporter=user, title=f"Task {n}"), range(8)
    )
    numbers = Task.objects.order_by("number").values_list("number", flat=True)
    assert list(numbers) == list(range(1, 9))


def test_two_admins_cannot_demote_each_other_at_the_same_time():
    organization = OrganizationFactory()
    admins = MembershipFactory.create_batch(2, organization=organization, role=Role.ADMIN)

    def demote(membership):
        try:
            membership_change_role(membership=membership, role=Role.MEMBER, actor=membership.user)
        except BusinessRuleViolation as exc:
            return exc.get_codes()

    assert sorted(run_in_threads(demote, admins), key=str) == [None, "last_admin"]
    assert Membership.objects.filter(role=Role.ADMIN).count() == 1
