from datetime import timedelta

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.organizations.models import Membership, Organization, Role
from apps.organizations.services import organization_create
from apps.projects.services import project_create, project_member_add
from apps.tasks.models import Task
from apps.tasks.services import comment_create, task_create, task_update

DEMO_PASSWORD = "demo-pass-2026"

PEOPLE = {
    "admin": ("admin@demo.example", "Nadia Rahman", Role.ADMIN),
    "manager": ("manager@demo.example", "Tomas Weber", Role.MANAGER),
    "member": ("member@demo.example", "Imran Hossain", Role.MEMBER),
    "designer": ("designer@demo.example", "Lucia Ortega", Role.MEMBER),
}

S, P = Task.Status, Task.Priority

# title, status, priority, assignee, due in days
WEBSITE_TASKS = [
    ("Audit the current page templates", S.DONE, P.MEDIUM, "designer", -12),
    ("Agree on the new navigation structure", S.DONE, P.HIGH, "manager", -8),
    ("Build the pricing page", S.IN_REVIEW, P.HIGH, "member", 1),
    ("Compress hero images for mobile", S.IN_PROGRESS, P.MEDIUM, "member", 3),
    ("Contact form drops messages with attachments", S.IN_PROGRESS, P.URGENT, "member", -1),
    ("Write redirects for the old blog URLs", S.TODO, P.HIGH, "member", 6),
    ("Illustrations for the empty states", S.TODO, P.LOW, "designer", 9),
    ("Pick a cookie banner that legal accepts", S.TODO, P.MEDIUM, None, None),
]
BILLING_TASKS = [
    ("Import customers from the old system", S.DONE, P.HIGH, "manager", -5),
    ("Retry failed card payments", S.IN_PROGRESS, P.URGENT, "manager", 2),
    ("Invoice PDF shows the wrong tax for Germany", S.TODO, P.URGENT, "admin", 0),
    ("Send a receipt after each payment", S.TODO, P.MEDIUM, None, 10),
]


class Command(BaseCommand):
    help = "Create the demo organizations. Does nothing if they already exist."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete the demo users and every organization they created, then start over.",
        )
        parser.add_argument(
            "--migrate",
            action="store_true",
            help="Run migrations first, in the same process, to start faster on a slow host.",
        )

    def handle(self, *args, **options):
        if options["migrate"]:
            call_command("migrate", interactive=False)
        self._seed(reset=options["reset"])

    @transaction.atomic
    def _seed(self, *, reset: bool):
        demo_users = User.objects.filter(email__in=[email for email, _, _ in PEOPLE.values()])
        if reset:
            Organization.objects.filter(created_by__in=demo_users).delete()
            demo_users.delete()
        elif demo_users.exists():
            self.stdout.write("Demo data already exists.")
            return

        people = {
            key: User.objects.create_user(email, DEMO_PASSWORD, full_name=name)
            for key, (email, name, _) in PEOPLE.items()
        }
        studio = self._organization("Northwind Studio", people)
        self._project(
            studio, people, "WEB", "Website relaunch", WEBSITE_TASKS, ["member", "designer"]
        )
        self._project(studio, people, "BILL", "Billing migration", BILLING_TASKS, ["admin"])

        # A second tenant, so signing in as the admin shows the organization switcher.
        organization_create(name="Riverside Labs", user=people["admin"])
        self.stdout.write(self.style.SUCCESS(f"Demo users created, password: {DEMO_PASSWORD}"))

    def _organization(self, name: str, people: dict[str, User]) -> Organization:
        organization = organization_create(name=name, user=people["admin"])
        Membership.objects.bulk_create(
            Membership(organization=organization, user=people[key], role=role)
            for key, (_, _, role) in PEOPLE.items()
            if key != "admin"
        )
        return organization

    def _project(self, organization, people, key, name, tasks, members):
        manager = people["manager"]
        today = timezone.localdate()
        project = project_create(
            organization=organization,
            created_by=manager,
            key=key,
            name=name,
            start_date=today - timedelta(days=21),
            due_date=today + timedelta(days=30),
        )
        for member in members:
            project_member_add(project=project, user=people[member], actor=manager)

        for title, status, priority, assignee, due_in in tasks:
            task = task_create(
                project=project,
                reporter=manager,
                title=title,
                priority=priority,
                assignee=people.get(assignee),
                due_date=None if due_in is None else today + timedelta(days=due_in),
            )
            if status != S.TODO:
                task_update(task=task, actor=task.assignee, status=status)
            if status == S.IN_REVIEW:
                comment_create(
                    task=task, author=task.assignee, body="Ready for a look, on staging now."
                )
