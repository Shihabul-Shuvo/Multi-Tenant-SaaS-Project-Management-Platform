from django.core.cache import cache
from django.db import IntegrityError, transaction
from rest_framework.exceptions import ValidationError

from apps.accounts.models import User
from apps.activity.models import Activity
from apps.activity.services import activity_record
from apps.common.exceptions import BusinessRuleViolation
from apps.common.services import apply_changes
from apps.organizations.models import Organization
from apps.tasks.models import Task

from .models import Project, ProjectMember
from .selectors import stats_cache_key


def project_stats_invalidate(project_id: int) -> None:
    transaction.on_commit(lambda: cache.delete(stats_cache_key(project_id)), robust=True)


@transaction.atomic
def project_create(*, organization: Organization, created_by: User, **fields) -> Project:
    try:
        with transaction.atomic():
            project = Project.objects.create(
                organization=organization, created_by=created_by, **fields
            )
    except IntegrityError as exc:
        if "unique_project_key" not in str(exc):
            raise
        raise ValidationError({"key": ["Another project already uses this key."]}) from exc

    ProjectMember.objects.create(project=project, user=created_by)
    activity_record(
        organization=organization,
        project=project,
        actor=created_by,
        verb=Activity.Verb.PROJECT_CREATED,
        target=project.name,
    )
    return project


@transaction.atomic
def project_update(*, project: Project, actor: User, **fields) -> Project:
    project = Project.objects.select_for_update().get(pk=project.pk)
    changes = apply_changes(project, fields)
    if changes:
        project.save()
        activity_record(
            organization=project.organization,
            project=project,
            actor=actor,
            verb=Activity.Verb.PROJECT_UPDATED,
            target=project.name,
            changes=changes,
        )
    return project


@transaction.atomic
def project_delete(*, project: Project, actor: User) -> None:
    activity_record(
        organization=project.organization,
        actor=actor,
        verb=Activity.Verb.PROJECT_DELETED,
        target=project.name,
    )
    project.delete()


@transaction.atomic
def project_member_add(*, project: Project, user: User, actor: User) -> ProjectMember:
    # Removing someone from the organization takes the same lock.
    Organization.objects.select_for_update().get(pk=project.organization_id)
    if not project.organization.memberships.filter(user=user).exists():
        raise BusinessRuleViolation(
            "Only members of the organization can join its projects.", code="not_a_member"
        )
    member, created = ProjectMember.objects.get_or_create(project=project, user=user)
    if created:
        activity_record(
            organization=project.organization,
            project=project,
            actor=actor,
            verb=Activity.Verb.PROJECT_MEMBER_ADDED,
            target=user.full_name,
        )
    return member


@transaction.atomic
def project_member_remove(*, member: ProjectMember, actor: User) -> None:
    project = member.project
    _unassign_open_tasks(Task.objects.filter(project=project), member.user)
    member.delete()
    activity_record(
        organization=project.organization,
        project=project,
        actor=actor,
        verb=Activity.Verb.PROJECT_MEMBER_REMOVED,
        target=member.user.full_name,
    )
    project_stats_invalidate(project.pk)


def project_members_remove_user(*, organization: Organization, user: User) -> None:
    """Take someone off every project when they leave the organization."""
    members = ProjectMember.objects.filter(project__organization=organization, user=user)
    for project_id in members.values_list("project_id", flat=True):
        project_stats_invalidate(project_id)
    members.delete()
    _unassign_open_tasks(Task.objects.filter(project__organization=organization), user)


def _unassign_open_tasks(tasks, user: User) -> None:
    # Finished tasks keep their assignee: that is history, not outstanding work.
    tasks.filter(assignee=user).exclude(status=Task.Status.DONE).update(assignee=None)
