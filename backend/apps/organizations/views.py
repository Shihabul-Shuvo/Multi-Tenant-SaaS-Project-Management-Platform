from django.db.models import F
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .mixins import OrganizationScopedMixin
from .models import Invitation, Membership, Organization
from .permissions import IsOrganizationAdmin, IsOrganizationAdminOrReadOnly
from .serializers import (
    AcceptInvitationSerializer,
    InvitationCreatedSerializer,
    InvitationSerializer,
    MembershipSerializer,
    OrganizationSerializer,
)
from .tasks import invitation_url


class OrganizationViewSet(OrganizationScopedMixin, viewsets.ModelViewSet):
    serializer_class = OrganizationSerializer
    queryset = Organization.objects.none()
    lookup_field = "slug"
    lookup_url_kwarg = "org_slug"
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_permissions(self):
        if self.action in {"partial_update", "destroy"}:
            return [IsAuthenticated(), IsOrganizationAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        return Organization.objects.filter(memberships__user=self.request.user).annotate(
            role=F("memberships__role")
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        organization = services.organization_create(
            name=serializer.validated_data["name"], user=request.user
        )
        created = self.get_queryset().get(pk=organization.pk)
        return Response(self.get_serializer(created).data, status=status.HTTP_201_CREATED)


class MembershipViewSet(
    OrganizationScopedMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = MembershipSerializer
    queryset = Membership.objects.none()
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_permissions(self):
        # Anyone may leave, so the admin check for DELETE lives in perform_destroy.
        if self.action == "destroy":
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsOrganizationAdminOrReadOnly()]

    def get_queryset(self):
        return self.organization.memberships.select_related("user", "organization")

    def perform_update(self, serializer):
        serializer.instance = services.membership_change_role(
            membership=serializer.instance,
            role=serializer.validated_data.get("role", serializer.instance.role),
            actor=self.request.user,
        )

    def perform_destroy(self, instance):
        if not self.membership.is_admin and instance.user_id != self.request.user.pk:
            raise PermissionDenied
        services.membership_remove(membership=instance, actor=self.request.user)


class InvitationViewSet(
    OrganizationScopedMixin,
    mixins.ListModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = InvitationSerializer
    permission_classes = [IsAuthenticated, IsOrganizationAdmin]
    queryset = Invitation.objects.none()

    def get_queryset(self):
        return self.organization.invitations.select_related("invited_by")

    @extend_schema(request=InvitationSerializer, responses={201: InvitationCreatedSerializer})
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        invitation, token = services.invitation_create(
            organization=self.organization, invited_by=request.user, **serializer.validated_data
        )
        invitation.url = invitation_url(token)
        return Response(
            InvitationCreatedSerializer(invitation).data, status=status.HTTP_201_CREATED
        )


class AcceptInvitationView(APIView):
    @extend_schema(request=AcceptInvitationSerializer, responses=OrganizationSerializer)
    def post(self, request):
        serializer = AcceptInvitationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        membership = services.invitation_accept(
            token=serializer.validated_data["token"], user=request.user
        )
        organization = membership.organization
        organization.role = membership.role
        return Response(OrganizationSerializer(organization).data)
