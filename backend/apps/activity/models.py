from django.conf import settings
from django.db import models


class Activity(models.Model):
    """An append-only record of something that happened in an organization."""

    class Verb(models.TextChoices):
        MEMBER_INVITED = "member_invited"
        MEMBER_JOINED = "member_joined"
        MEMBER_REMOVED = "member_removed"
        MEMBER_ROLE_CHANGED = "member_role_changed"
        PROJECT_CREATED = "project_created"
        PROJECT_UPDATED = "project_updated"
        PROJECT_DELETED = "project_deleted"
        PROJECT_MEMBER_ADDED = "project_member_added"
        PROJECT_MEMBER_REMOVED = "project_member_removed"
        TASK_CREATED = "task_created"
        TASK_UPDATED = "task_updated"
        TASK_DELETED = "task_deleted"
        TASK_COMMENTED = "task_commented"

    organization = models.ForeignKey(
        "organizations.Organization", on_delete=models.CASCADE, related_name="activities"
    )
    project = models.ForeignKey(
        "projects.Project", on_delete=models.SET_NULL, null=True, related_name="activities"
    )
    task = models.ForeignKey(
        "tasks.Task", on_delete=models.SET_NULL, null=True, related_name="activities"
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    verb = models.CharField(max_length=30, choices=Verb.choices)
    # A readable label that survives the deletion of whatever it describes.
    target = models.CharField(max_length=255)
    changes = models.JSONField(default=dict, help_text="Field name to [old, new].")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "activities"
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["organization", "-created_at"]),
            models.Index(fields=["project", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.verb}: {self.target}"
