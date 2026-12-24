from rest_framework import serializers

from apps.accounts.serializers import UserSerializer

from .models import Project, ProjectMember


class ProjectSerializer(serializers.ModelSerializer):
    created_by = UserSerializer(read_only=True, allow_null=True)
    task_count = serializers.IntegerField(read_only=True, default=0)
    done_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Project
        fields = [
            "id",
            "key",
            "name",
            "description",
            "status",
            "start_date",
            "due_date",
            "created_by",
            "task_count",
            "done_count",
            "created_at",
            "updated_at",
        ]

    def validate_key(self, value):
        if self.instance and value != self.instance.key:
            raise serializers.ValidationError("The key cannot change once a project exists.")
        return value

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        due = attrs.get("due_date", getattr(self.instance, "due_date", None))
        if start and due and due < start:
            raise serializers.ValidationError(
                {"due_date": "The due date must not be before the start date."}
            )
        return attrs


class ProjectMemberSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = ProjectMember
        fields = ["id", "user", "created_at"]


class ProjectMemberAddSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()


class StatusCountsSerializer(serializers.Serializer):
    todo = serializers.IntegerField()
    in_progress = serializers.IntegerField()
    in_review = serializers.IntegerField()
    done = serializers.IntegerField()


class ProjectStatsSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    overdue = serializers.IntegerField()
    unassigned = serializers.IntegerField()
    by_status = StatusCountsSerializer()
