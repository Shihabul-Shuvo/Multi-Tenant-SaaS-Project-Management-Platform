import pytest
from django.core.management import call_command

from apps.accounts.models import User
from apps.organizations.models import Organization
from apps.tasks.models import Task


@pytest.mark.django_db
def test_health(client):
    assert client.get("/api/health/").json() == {"status": "ok"}


def test_schema_is_generated_without_warnings(tmp_path):
    call_command(
        "spectacular", "--validate", "--fail-on-warn", "--file", str(tmp_path / "schema.yaml")
    )


@pytest.mark.django_db
def test_demo_data_can_be_loaded_twice():
    call_command("seed_demo")
    call_command("seed_demo")
    assert User.objects.count() == 4
    assert Task.objects.count() == 12


def test_reset_restores_the_demo_and_leaves_other_data_alone(world):
    call_command("seed_demo")
    admin = User.objects.get(email="admin@demo.example")
    admin.set_password("changed by a visitor")
    admin.save()
    Organization.objects.get(slug="northwind-studio").delete()

    call_command("seed_demo", "--migrate", "--reset")

    admin = User.objects.get(email="admin@demo.example")
    assert admin.check_password("demo-pass-2026")
    assert Organization.objects.filter(slug="northwind-studio").exists()
    assert Organization.objects.filter(slug="acme").exists()
