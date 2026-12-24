from rest_framework import serializers

from apps.accounts.serializers import UserSerializer

from .models import Activity


class ActivitySerializer(serializers.ModelSerializer):
    actor = UserSerializer(read_only=True, allow_null=True)
    project_key = serializers.CharField(
        source="project.key", read_only=True, allow_null=True, default=None
    )
    task_number = serializers.IntegerField(
        source="task.number", read_only=True, allow_null=True, default=None
    )
    changes = serializers.DictField(
        child=serializers.ListField(child=serializers.JSONField(allow_null=True)),
        read_only=True,
        help_text="Field name to [old, new].",
    )

    class Meta:
        model = Activity
        fields = [
            "id",
            "verb",
            "actor",
            "target",
            "project_key",
            "task_number",
            "changes",
            "created_at",
        ]
