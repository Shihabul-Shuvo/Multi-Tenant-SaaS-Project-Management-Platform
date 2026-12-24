import django_filters
from rest_framework import generics

from apps.organizations.mixins import OrganizationScopedMixin

from .models import Activity
from .selectors import activities_visible_to
from .serializers import ActivitySerializer


class ActivityFilter(django_filters.FilterSet):
    project = django_filters.CharFilter(field_name="project__key", lookup_expr="iexact")
    task = django_filters.NumberFilter(field_name="task__number")

    class Meta:
        model = Activity
        fields = ["project", "task", "verb"]


class ActivityListView(OrganizationScopedMixin, generics.ListAPIView):
    serializer_class = ActivitySerializer
    filterset_class = ActivityFilter
    queryset = Activity.objects.none()

    def get_queryset(self):
        return activities_visible_to(self.membership)
