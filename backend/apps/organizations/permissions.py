from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsOrganizationAdmin(BasePermission):
    def has_permission(self, request, view):
        return view.membership.is_admin


class IsOrganizationAdminOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        return view.membership.is_admin or request.method in SAFE_METHODS


class IsManagerOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        return view.membership.is_manager or request.method in SAFE_METHODS
