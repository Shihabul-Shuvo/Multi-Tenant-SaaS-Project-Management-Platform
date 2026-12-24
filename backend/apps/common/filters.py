from rest_framework.filters import OrderingFilter


class StableOrderingFilter(OrderingFilter):
    """Adds the id as a tie-breaker, so equal values cannot shuffle between pages."""

    def get_ordering(self, request, queryset, view):
        ordering = super().get_ordering(request, queryset, view)
        return [*ordering, "-id"] if ordering else ordering
