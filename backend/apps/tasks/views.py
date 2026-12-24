from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property
from rest_framework import generics, viewsets
from rest_framework.filters import SearchFilter
from rest_framework.permissions import IsAuthenticated

from apps.common.filters import StableOrderingFilter
from apps.organizations.mixins import OrganizationScopedMixin
from apps.projects.mixins import ProjectScopedMixin

from . import services
from .filters import TaskFilter
from .models import Comment, Task
from .permissions import CommentPermission, TaskPermission
from .selectors import tasks_visible_to
from .serializers import CommentSerializer, TaskSerializer


class TaskListMixin:
    serializer_class = TaskSerializer
    queryset = Task.objects.none()
    filter_backends = [*generics.GenericAPIView.filter_backends, SearchFilter, StableOrderingFilter]
    filterset_class = TaskFilter
    search_fields = ["title", "description"]
    ordering_fields = ["number", "priority", "due_date", "created_at", "updated_at"]


class OrganizationTaskListView(TaskListMixin, OrganizationScopedMixin, generics.ListAPIView):
    """Tasks across every project the user can see, for views such as "my tasks"."""

    def get_queryset(self):
        return tasks_visible_to(self.membership)


class TaskViewSet(TaskListMixin, ProjectScopedMixin, viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, TaskPermission]
    lookup_field = "number"
    lookup_value_regex = r"\d+"
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return tasks_visible_to(self.membership).filter(project=self.project)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        if not getattr(self, "swagger_fake_view", False):
            context["project"] = self.project
        return context

    def perform_create(self, serializer):
        serializer.instance = services.task_create(
            project=self.project, reporter=self.request.user, **serializer.validated_data
        )

    def perform_update(self, serializer):
        task = services.task_update(
            task=serializer.instance, actor=self.request.user, **serializer.validated_data
        )
        serializer.instance = self.get_queryset().get(pk=task.pk)

    def perform_destroy(self, instance):
        services.task_delete(task=instance, actor=self.request.user)


class CommentViewSet(ProjectScopedMixin, viewsets.ModelViewSet):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated, CommentPermission]
    queryset = Comment.objects.none()
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    @cached_property
    def task(self):
        return get_object_or_404(
            Task.objects.select_related("project__organization"),
            project=self.project,
            number=self.kwargs["task_number"],
        )

    def get_queryset(self):
        return self.task.comments.select_related("author")

    def perform_create(self, serializer):
        serializer.instance = services.comment_create(
            task=self.task, author=self.request.user, **serializer.validated_data
        )

    def perform_update(self, serializer):
        services.ensure_not_archived(self.project)
        serializer.save()

    def perform_destroy(self, instance):
        services.ensure_not_archived(self.project)
        instance.delete()
