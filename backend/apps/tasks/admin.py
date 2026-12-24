from django.contrib import admin

from .models import Comment, Task


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ["reference", "title", "status", "priority", "assignee", "due_date"]
    list_filter = ["status", "priority"]
    list_select_related = ["project", "assignee"]
    search_fields = ["title"]
    raw_id_fields = ["project", "assignee", "reporter"]


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ["id", "task", "author", "created_at"]
    raw_id_fields = ["task", "author"]
