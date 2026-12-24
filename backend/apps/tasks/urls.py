from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

PROJECT = r"organizations/(?P<org_slug>[-\w]+)/projects/(?P<project_key>[A-Z0-9]+)"

router = SimpleRouter()
router.register(rf"{PROJECT}/tasks", views.TaskViewSet, basename="task")
router.register(
    rf"{PROJECT}/tasks/(?P<task_number>\d+)/comments", views.CommentViewSet, basename="comment"
)

urlpatterns = [
    path(
        "organizations/<slug:org_slug>/tasks/",
        views.OrganizationTaskListView.as_view(),
        name="organization-task-list",
    ),
    path("", include(router.urls)),
]
