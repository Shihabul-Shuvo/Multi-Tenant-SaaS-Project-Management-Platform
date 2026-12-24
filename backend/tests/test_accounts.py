import pytest

from apps.accounts.models import User

from .factories import UserFactory

pytestmark = pytest.mark.django_db

AUTH = "/api/v1/auth"
PASSWORD = "a-strong-password"


def login(client, user, password=PASSWORD):
    return client.post(f"{AUTH}/login/", {"email": user.email, "password": password})


def test_register_then_log_in(client_for):
    client = client_for()
    response = client.post(
        f"{AUTH}/register/",
        {"email": "New.Person@Example.com", "full_name": "New Person", "password": PASSWORD},
    )
    assert response.status_code == 201
    assert "password" not in response.data

    response = client.post(
        f"{AUTH}/login/", {"email": "NEW.person@example.com", "password": PASSWORD}
    )
    assert response.status_code == 200
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
    assert client.get(f"{AUTH}/me/").data["email"] == "new.person@example.com"


def test_email_is_unique_regardless_of_case(client_for):
    UserFactory(email="taken@example.com")
    response = client_for().post(
        f"{AUTH}/register/",
        {"email": "Taken@Example.com", "full_name": "Copy", "password": PASSWORD},
    )
    assert response.status_code == 400
    assert response.data["code"] == "validation_error"
    assert "email" in response.data["fields"]


@pytest.mark.parametrize("password", ["short", "password123", "8273645190"])
def test_weak_passwords_are_rejected(client_for, password):
    response = client_for().post(
        f"{AUTH}/register/",
        {"email": "a@example.com", "full_name": "A", "password": password},
    )
    assert response.status_code == 400
    assert "password" in response.data["fields"]
    assert not User.objects.exists()


def test_wrong_password_uses_the_common_error_format(client_for):
    response = login(client_for(), UserFactory(), password="wrong")
    assert response.status_code == 401
    assert set(response.data) == {"code", "message"}


def test_refresh_token_works_only_once(client_for):
    client = client_for()
    refresh = login(client, UserFactory()).data["refresh"]
    assert client.post(f"{AUTH}/refresh/", {"refresh": refresh}).status_code == 200
    assert client.post(f"{AUTH}/refresh/", {"refresh": refresh}).status_code == 401


def test_logout_revokes_the_refresh_token(client_for):
    client = client_for()
    refresh = login(client, UserFactory()).data["refresh"]
    assert client.post(f"{AUTH}/logout/", {"refresh": refresh}).status_code == 200
    assert client.post(f"{AUTH}/refresh/", {"refresh": refresh}).status_code == 401


def test_changing_the_password_signs_out_other_devices(client_for):
    user = UserFactory()
    other_device = login(client_for(), user).data["refresh"]

    response = client_for(user).post(
        f"{AUTH}/change-password/",
        {"current_password": PASSWORD, "new_password": "another-strong-one"},
    )
    assert response.status_code == 204
    assert client_for().post(f"{AUTH}/refresh/", {"refresh": other_device}).status_code == 401
    user.refresh_from_db()
    assert user.check_password("another-strong-one")


def test_change_password_needs_the_current_one(client_for):
    response = client_for(UserFactory()).post(
        f"{AUTH}/change-password/",
        {"current_password": "guess", "new_password": "another-strong-one"},
    )
    assert response.status_code == 400
    assert "current_password" in response.data["fields"]


def test_login_attempts_are_throttled(client_for):
    client, user = client_for(), UserFactory()
    statuses = [login(client, user, password="wrong").status_code for _ in range(11)]
    assert statuses == [401] * 10 + [429]


def test_overlong_email_is_a_validation_error(client_for):
    response = client_for().post(
        f"{AUTH}/register/",
        {
            "email": f"{'a' * 60}@{'b' * 60}.{'c' * 60}.{'d' * 60}.{'e' * 20}.com",
            "full_name": "A",
            "password": PASSWORD,
        },
    )
    assert response.status_code == 400


def test_refresh_token_of_a_deleted_user_is_rejected(client_for):
    user = UserFactory()
    refresh = login(client_for(), user).data["refresh"]
    user.delete()
    assert client_for().post(f"{AUTH}/refresh/", {"refresh": refresh}).status_code == 401
