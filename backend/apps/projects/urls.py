from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register(
    r"organizations/(?P<org_slug>[-\w]+)/projects", views.ProjectViewSet, basename="project"
)
router.register(
    r"organizations/(?P<org_slug>[-\w]+)/projects/(?P<project_key>[A-Z0-9]+)/members",
    views.ProjectMemberViewSet,
    basename="project-member",
)

urlpatterns = router.urls
