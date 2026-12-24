from django.contrib import admin

from .models import Project, ProjectMember


class ProjectMemberInline(admin.TabularInline):
    model = ProjectMember
    raw_id_fields = ["user"]
    extra = 0


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ["key", "name", "organization", "status", "due_date"]
    list_filter = ["status"]
    list_select_related = ["organization"]
    search_fields = ["key", "name"]
    raw_id_fields = ["organization", "created_by"]
    inlines = [ProjectMemberInline]
