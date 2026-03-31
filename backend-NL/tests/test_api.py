# backend-NL/tests/test_api.py
import pytest
from datetime import datetime
from app import create_app
from app.extensions import db


def test_health_check(client):
    """Test health check endpoint"""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "healthy"


def test_get_current_user_no_token(client):
    """Test /me endpoint without token"""
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_get_current_user_with_token(client, auth_headers):
    """Test /me endpoint with valid token"""
    response = client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] == True
    assert "user" in data


def test_pit_calculation(client):
    """Test PIT calculator"""
    data = {
        "employment_salary": 5000000,
        "employment_basic": 3000000,
        "rent_paid": 1500000,
        "pension_rsa": 240000,
    }
    response = client.post("/api/v1/calculate/pit", json=data)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] == True
    assert "data" in data


def test_cit_calculation(client):
    """Test CIT calculator"""
    data = {
        "business_name": "Test Ltd",
        "turnover": 50000000,
        "total_assets": 20000000,
        "trading_profit": 10000000,
    }
    response = client.post("/api/v1/calculate/cit", json=data)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] == True


def test_vat_calculation(client):
    """Test VAT calculator"""
    data = {"amount": 100000, "calc_type": "net_to_gross"}
    response = client.post("/api/v1/calculate/vat", json=data)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] == True


def test_wht_calculation(client):
    """Test WHT calculator"""
    data = {
        "payer_type": "company_to_company",
        "transaction_type": "contract",
        "amount": 1000000,
    }
    response = client.post("/api/v1/calculate/wht", json=data)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] == True


def test_rent_calculation(client):
    """Test Rent Relief calculator"""
    data = {"rent": 2000000}
    response = client.post("/api/v1/calculate/rent", json=data)
    assert response.status_code == 200
    data = response.get_json()
    assert data["success"] == True
