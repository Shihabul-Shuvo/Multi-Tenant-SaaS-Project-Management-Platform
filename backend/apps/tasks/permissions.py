from collections.abc import Mapping

from rest_framework.permissions import SAFE_METHODS, BasePermission

# What an ordinary member may change on a task assigned to them.
ASSIGNEE_EDITABLE_FIELDS = {"status", "description"}


class TaskPermission(BasePermission):
    """Managers run the board. Members move their own work along."""

    def has_permission(self, request, view):
        if view.membership.is_manager or request.method in SAFE_METHODS:
            return True
        return request.method == "PATCH"

    def has_object_permission(self, request, view, task):
        if view.membership.is_manager or request.method in SAFE_METHODS:
            return True
        if task.assignee_id != request.user.pk:
            self.message = "You can only update tasks assigned to you."
            return False
        if not isinstance(request.data, Mapping):
            return True  # malformed, which the serializer reports properly
        if set(request.data) - ASSIGNEE_EDITABLE_FIELDS:
            self.message = "You can only change the status and description of your tasks."
            return False
        return True


class CommentPermission(BasePermission):
    """Authors edit their own comments. Managers can also remove any comment."""

    def has_object_permission(self, request, view, comment):
        if request.method in SAFE_METHODS or comment.author_id == request.user.pk:
            return True
        return request.method == "DELETE" and view.membership.is_manager
