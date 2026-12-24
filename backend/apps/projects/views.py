from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import User
from apps.common.filters import StableOrderingFilter
from apps.organizations.mixins import OrganizationScopedMixin
from apps.organizations.permissions import IsManagerOrReadOnly, IsOrganizationAdmin

from . import services
from .mixins import ProjectScopedMixin
from .models import Project, ProjectMember
from .selectors import project_stats, projects_visible_to, with_task_counts
from .serializers import (
    ProjectMemberAddSerializer,
    ProjectMemberSerializer,
    ProjectSerializer,
    ProjectStatsSerializer,
)


class ProjectViewSet(OrganizationScopedMixin, viewsets.ModelViewSet):
    serializer_class = ProjectSerializer
    queryset = Project.objects.none()
    lookup_field = "key"
    lookup_url_kwarg = "project_key"
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    filter_backends = [*viewsets.ModelViewSet.filter_backends, SearchFilter, StableOrderingFilter]
    filterset_fields = ["status"]
    search_fields = ["name", "key"]
    ordering_fields = ["name", "due_date", "created_at"]

    def get_permissions(self):
        role = IsOrganizationAdmin if self.action == "destroy" else IsManagerOrReadOnly
        return [IsAuthenticated(), role()]

    def get_queryset(self):
        return with_task_counts(projects_visible_to(self.membership)).select_related("created_by")

    def perform_create(self, serializer):
        serializer.instance = services.project_create(
            organization=self.organization,
            created_by=self.request.user,
            **serializer.validated_data,
        )

    def perform_update(self, serializer):
        project = services.project_update(
            project=serializer.instance, actor=self.request.user, **serializer.validated_data
        )
        serializer.instance = self.get_queryset().get(pk=project.pk)

    def perform_destroy(self, instance):
        services.project_delete(project=instance, actor=self.request.user)

    @extend_schema(responses=ProjectStatsSerializer)
    @action(detail=True, filterset_fields=[], pagination_class=None)
    def stats(self, request, *args, **kwargs):
        project = get_object_or_404(projects_visible_to(self.membership), key=kwargs["project_key"])
        return Response(project_stats(project))


class ProjectMemberViewSet(
    ProjectScopedMixin,
    mixins.ListModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = ProjectMemberSerializer
    permission_classes = [IsAuthenticated, IsManagerOrReadOnly]
    queryset = ProjectMember.objects.none()

    def get_queryset(self):
        return self.project.project_members.select_related("user", "project__organization")

    @extend_schema(request=ProjectMemberAddSerializer, responses={201: ProjectMemberSerializer})
    def create(self, request, *args, **kwargs):
        serializer = ProjectMemberAddSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # Looking the user up inside the tenant keeps other accounts undiscoverable.
        colleagues = User.objects.filter(memberships__organization=self.organization)
        user = get_object_or_404(colleagues, pk=serializer.validated_data["user_id"])
        member = services.project_member_add(project=self.project, user=user, actor=request.user)
        return Response(self.get_serializer(member).data, status=status.HTTP_201_CREATED)

    def perform_destroy(self, instance):
        services.project_member_remove(member=instance, actor=self.request.user)
