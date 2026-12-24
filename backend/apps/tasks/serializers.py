from rest_framework import serializers

from apps.accounts.models import User
from apps.accounts.serializers import UserSerializer

from .models import Comment, Task


class TaskSerializer(serializers.ModelSerializer):
    reference = serializers.CharField(read_only=True)
    project_key = serializers.CharField(source="project.key", read_only=True)
    assignee = UserSerializer(read_only=True, allow_null=True)
    assignee_id = serializers.PrimaryKeyRelatedField(
        source="assignee",
        queryset=User.objects.none(),
        write_only=True,
        required=False,
        allow_null=True,
        help_text="Must be a member of the project.",
    )
    reporter = UserSerializer(read_only=True, allow_null=True)
    comment_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Task
        fields = [
            "id",
            "number",
            "reference",
            "project_key",
            "title",
            "description",
            "status",
            "priority",
            "assignee",
            "assignee_id",
            "reporter",
            "due_date",
            "completed_at",
            "comment_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["number", "completed_at"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        project = self.context.get("project")
        if project is not None:
            self.fields["assignee_id"].queryset = project.members.all()


class CommentSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True, allow_null=True)

    class Meta:
        model = Comment
        fields = ["id", "author", "body", "created_at", "updated_at"]
