from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("organizations", views.OrganizationViewSet, basename="organization")
router.register(
    r"organizations/(?P<org_slug>[-\w]+)/members", views.MembershipViewSet, basename="membership"
)
router.register(
    r"organizations/(?P<org_slug>[-\w]+)/invitations",
    views.InvitationViewSet,
    basename="invitation",
)

urlpatterns = [
    path("invitations/accept/", views.AcceptInvitationView.as_view(), name="invitation-accept"),
    path("", include(router.urls)),
]
