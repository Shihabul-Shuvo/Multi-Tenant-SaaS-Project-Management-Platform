"""Every kind of user against every endpoint.

404 means the resource stays hidden, 403 means it is visible but off limits.
"""

import pytest

from apps.organizations.models import Invitation
from apps.projects.models import ProjectMember
from apps.tasks.models import Comment

from .factories import MembershipFactory

ROLES = ["admin", "manager", "member", "idle_manager", "idle_member", "stranger", "anonymous"]

NEW_PROJECT = {"name": "New", "key": "NEW"}
NEW_TASK = {"title": "New task"}

# method, url, body, expected status for each of ROLES, in order
MATRIX = [
    ("get", "{org}/", None, [200, 200, 200, 200, 200, 404, 401]),
    ("patch", "{org}/", {"name": "Renamed"}, [200, 403, 403, 403, 403, 404, 401]),
    ("delete", "{org}/", None, [204, 403, 403, 403, 403, 404, 401]),
    ("get", "{org}/members/", None, [200, 200, 200, 200, 200, 404, 401]),
    ("patch", "{org}/members/{membership}/", {"role": "manager"}, [
        200, 403, 403, 403, 403, 404, 401,
    ]),
    ("delete", "{org}/members/{membership}/", None, [204, 403, 403, 403, 403, 404, 401]),
    ("get", "{org}/invitations/", None, [200, 403, 403, 403, 403, 404, 401]),
    ("post", "{org}/invitations/", {"email": "new@example.com", "role": "member"}, [
        201, 403, 403, 403, 403, 404, 401,
    ]),
    ("delete", "{org}/invitations/{invitation}/", None, [204, 403, 403, 403, 403, 404, 401]),
    ("get", "{org}/activity/", None, [200, 200, 200, 200, 200, 404, 401]),
    ("get", "{org}/notifications/", None, [200, 200, 200, 200, 200, 404, 401]),
    ("post", "{org}/notifications/read-all/", None, [204, 204, 204, 204, 204, 404, 401]),
    ("get", "{org}/tasks/", None, [200, 200, 200, 200, 200, 404, 401]),
    ("get", "{org}/projects/", None, [200, 200, 200, 200, 200, 404, 401]),
    ("post", "{org}/projects/", NEW_PROJECT, [201, 201, 403, 201, 403, 404, 401]),
    ("get", "{project}/", None, [200, 200, 200, 404, 404, 404, 401]),
    ("get", "{project}/stats/", None, [200, 200, 200, 404, 404, 404, 401]),
    ("patch", "{project}/", {"name": "Renamed"}, [200, 200, 403, 404, 403, 404, 401]),
    ("delete", "{project}/", None, [204, 403, 403, 403, 403, 404, 401]),
    ("get", "{project}/members/", None, [200, 200, 200, 404, 404, 404, 401]),
    ("post", "{project}/members/", {"user_id": "{idle_member}"}, [
        201, 201, 403, 404, 403, 404, 401,
    ]),
    ("delete", "{project}/members/{project_member}/", None, [
        204, 204, 403, 404, 403, 404, 401,
    ]),
    ("get", "{project}/tasks/", None, [200, 200, 200, 404, 404, 404, 401]),
    ("post", "{project}/tasks/", NEW_TASK, [201, 201, 403, 404, 403, 404, 401]),
    ("get", "{project}/tasks/1/", None, [200, 200, 200, 404, 404, 404, 401]),
    # Task 1 is assigned to "member", task 2 to nobody.
    ("patch", "{project}/tasks/1/", {"status": "done"}, [200, 200, 200, 404, 404, 404, 401]),
    ("patch", "{project}/tasks/2/", {"status": "done"}, [200, 200, 403, 404, 404, 404, 401]),
    ("patch", "{project}/tasks/1/", {"priority": 4}, [200, 200, 403, 404, 404, 404, 401]),
    ("delete", "{project}/tasks/1/", None, [204, 204, 403, 404, 403, 404, 401]),
    ("get", "{project}/tasks/1/comments/", None, [200, 200, 200, 404, 404, 404, 401]),
    ("post", "{project}/tasks/1/comments/", {"body": "Hi"}, [
        201, 201, 201, 404, 404, 404, 401,
    ]),
    # The comment was written by "manager".
    ("patch", "{project}/tasks/1/comments/{comment}/", {"body": "Edited"}, [
        403, 200, 403, 404, 404, 404, 401,
    ]),
    ("delete", "{project}/tasks/1/comments/{comment}/", None, [
        204, 204, 403, 404, 404, 404, 401,
    ]),
]  # fmt: skip

CASES = [
    pytest.param(method, url, body, role, expected, id=f"{method} {url} {body or ''} as {role}")
    for method, url, body, row in MATRIX
    for role, expected in zip(ROLES, row, strict=True)
]


@pytest.mark.parametrize(("method", "url", "body", "role", "expected"), CASES)
def test_access(world, client_for, method, url, body, role, expected):
    invitation = Invitation.objects.create(
        organization=world.organization,
        email="pending@example.com",
        invited_by=world.admin,
        token_hash="x",
        expires_at="2100-01-01T00:00Z",
    )
    comment = Comment.objects.create(task=world.task, author=world.manager, body="First")
    names = {
        "org": world.url,
        "project": world.project_url,
        "membership": MembershipFactory(organization=world.organization).pk,
        "invitation": invitation.pk,
        "project_member": ProjectMember.objects.get(project=world.project, user=world.member).pk,
        "comment": comment.pk,
        "idle_member": world.idle_member.pk,
    }
    if body:
        body = {k: v.format(**names) if isinstance(v, str) else v for k, v in body.items()}

    client = client_for(getattr(world, role))
    response = getattr(client, method)(url.format(**names), body)

    assert response.status_code == expected, response.data
