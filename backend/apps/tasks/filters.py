import django_filters
from django.utils import timezone

from .models import Task

OPEN_STATUSES = [status for status in Task.Status.values if status != Task.Status.DONE]


class TaskFilter(django_filters.FilterSet):
    status = django_filters.MultipleChoiceFilter(choices=Task.Status.choices)
    priority = django_filters.MultipleChoiceFilter(choices=Task.Priority.choices)
    assignee = django_filters.CharFilter(
        method="filter_assignee", help_text='A user id, "me" or "none".'
    )
    overdue = django_filters.BooleanFilter(method="filter_overdue")
    due_after = django_filters.DateFilter(field_name="due_date", lookup_expr="gte")
    due_before = django_filters.DateFilter(field_name="due_date", lookup_expr="lte")

    class Meta:
        model = Task
        fields = ["status", "priority", "assignee", "overdue", "due_after", "due_before"]

    def filter_assignee(self, queryset, name, value):
        if value == "me":
            return queryset.filter(assignee=self.request.user)
        if value == "none":
            return queryset.filter(assignee=None)
        return queryset.filter(assignee=value) if value.isdecimal() else queryset.none()

    def filter_overdue(self, queryset, name, value):
        overdue = {"due_date__lt": timezone.localdate()}
        if value:
            return queryset.filter(**overdue).exclude(status=Task.Status.DONE)
        return queryset.exclude(**overdue, status__in=OPEN_STATUSES)
