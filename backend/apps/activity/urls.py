from django.urls import path

from .views import ActivityListView

urlpatterns = [
    path(
        "organizations/<slug:org_slug>/activity/", ActivityListView.as_view(), name="activity-list"
    ),
]
