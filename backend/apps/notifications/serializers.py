from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    project_key = serializers.CharField(source="task.project.key", read_only=True)
    task_number = serializers.IntegerField(source="task.number", read_only=True)

    class Meta:
        model = Notification
        fields = [
            "id",
            "kind",
            "message",
            "project_key",
            "task_number",
            "read_at",
            "created_at",
        ]
