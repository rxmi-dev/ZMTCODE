# backend-NL/tests/test_auth.py
import pytest
from app.models.user import User
from app.models.credit import CreditBalance


def test_google_login_missing_credential(client):
    """Test Google login with no credential"""
    response = client.post("/api/auth/google", json={})
    assert response.status_code == 400
    assert "error" in response.json


def test_get_current_user_no_token(client):
    """Test /me endpoint without token"""
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_get_current_user_with_token(client, auth_headers):
    """Test /me endpoint with valid token"""
    response = client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    assert response.json["success"] == True
    assert "user" in response.json


def test_logout(client, auth_headers):
    """Test logout endpoint"""
    response = client.post("/api/auth/logout", headers=auth_headers)
    assert response.status_code == 200
    assert response.json["success"] == True


def test_update_profile(client, auth_headers, test_user):
    """Test updating user profile"""
    data = {
        "full_name": "Updated Name",
        "phone": "08012345678",
        "occupation": "Business Owner",
    }
    response = client.put("/api/auth/profile", json=data, headers=auth_headers)
    assert response.status_code == 200
    assert response.json["success"] == True
    assert response.json["user"]["full_name"] == "Updated Name"
    assert response.json["user"]["phone"] == "08012345678"


def test_delete_account(client, auth_headers, test_user):
    """Test account deletion"""
    response = client.delete("/api/auth/delete", headers=auth_headers)
    assert response.status_code == 200
    assert response.json["success"] == True

    # Try to get user after deletion
    response = client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 401
