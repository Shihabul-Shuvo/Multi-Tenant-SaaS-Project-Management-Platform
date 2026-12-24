from rest_framework.routers import SimpleRouter

from .views import NotificationViewSet

router = SimpleRouter()
router.register(
    r"organizations/(?P<org_slug>[-\w]+)/notifications",
    NotificationViewSet,
    basename="notification",
)

urlpatterns = router.urls
