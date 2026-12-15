from fastapi.testclient import TestClient
from src.models import User
from tests.conftest import auth_header


def test_register_login_and_me(client: TestClient):
    res = client.post(
        "/users",
        json={
            "username": "alice",
            "email": "alice@example.com",
            "password": "AlicePassword123!",
        },
    )
    assert res.status_code == 201
    assert res.json()["role"] == "user"

    login_res = client.post(
        "/token",
        json={"email": "alice@example.com", "password": "AlicePassword123!"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    assert token

    me_res = client.get("/users/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["username"] == "alice"


def test_duplicate_user_returns_409(client: TestClient, regular_user: User):
    res = client.post(
        "/users",
        json={
            "username": regular_user.username,
            "email": "other@example.com",
            "password": "AnotherPassword123!",
        },
    )
    assert res.status_code == 409


def test_forgot_password_handles_missing_smtp_gracefully(client: TestClient, regular_user: User):
    res = client.post("/auth/forgot-password", json={"email": regular_user.email})
    assert res.status_code == 200
    assert "detail" in res.json()

    unknown_res = client.post("/auth/forgot-password", json={"email": "nobody@example.com"})
    assert unknown_res.status_code == 200


def test_admin_only_routes_reject_non_admin_and_anon(client: TestClient, regular_user: User):
    payload = {
        "title": "SQLi Lab",
        "slug": "sqli-lab",
        "summary": "Union-based SQLi walkthrough",
        "content": {"type": "doc", "content": []},
        "category": "Web",
        "difficulty": "Easy",
        "tags": ["sqli"],
        "is_published": True,
    }

    assert client.post("/posts", json=payload).status_code == 401
    assert client.post("/posts", json=payload, headers=auth_header(regular_user)).status_code == 403
    assert client.get("/users", headers=auth_header(regular_user)).status_code == 403