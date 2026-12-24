from .models import Activity


def activity_record(
    *, organization, actor, verb, target, project=None, task=None, changes=None
) -> Activity:
    """Call inside the transaction that makes the change, so both commit or neither does."""
    return Activity.objects.create(
        organization=organization,
        project=project,
        task=task,
        actor=actor,
        verb=verb,
        target=target[:255],
        changes=changes or {},
    )
