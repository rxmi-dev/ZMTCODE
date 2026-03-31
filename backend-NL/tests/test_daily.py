# backend-NL/tests/test_daily.py
import pytest
from app.models.daily_entry import DailyEntry
from datetime import date, timedelta


def test_save_daily_entry(client, auth_headers, test_user):
    """Test saving a daily entry"""
    data = {
        "date": date.today().isoformat(),
        "sales": 50000,
        "other_income": 0,
        "cost_of_goods": 20000,
        "transport": 5000,
        "rent": 0,
        "wages": 0,
        "utilities": 3000,
        "ajo": 2000,
        "other_expenses": 0,
    }

    response = client.post("/api/daily/summary", json=data, headers=auth_headers)

    assert response.status_code == 201
    assert response.json["success"] == True
    assert response.json["entry"]["sales"] == 50000


def test_get_dashboard_stats(client, auth_headers, test_user):
    """Test dashboard stats endpoint"""
    # First save an entry
    data = {"date": date.today().isoformat(), "sales": 50000, "cost_of_goods": 20000}
    client.post("/api/daily/summary", json=data, headers=auth_headers)

    # Then get dashboard
    response = client.get("/api/daily/dashboard", headers=auth_headers)
    assert response.status_code == 200
    assert response.json["stats"]["todaySales"] == 50000
    assert response.json["stats"]["daysTracked"] == 1


def test_daily_entry_unique_date(client, auth_headers, test_user):
    """Test can't have two entries same day (should update instead)"""
    data = {"date": date.today().isoformat(), "sales": 50000, "cost_of_goods": 20000}

    # First entry
    response1 = client.post("/api/daily/summary", json=data, headers=auth_headers)
    assert response1.status_code == 201

    # Second entry same day (should update, not create new)
    data["sales"] = 60000
    response2 = client.post("/api/daily/summary", json=data, headers=auth_headers)
    assert response2.status_code == 201

    # Check only one entry exists
    entries = DailyEntry.query.filter_by(
        user_id=test_user.id, entry_date=date.today()
    ).all()
    assert len(entries) == 1
    assert entries[0].sales == 60000


def test_get_month_data(client, auth_headers, test_user):
    """Test getting monthly data"""
    # Save entries for current month
    today = date.today()
    for i in range(3):
        entry_date = today - timedelta(days=i)
        data = {"date": entry_date.isoformat(), "sales": 50000, "cost_of_goods": 20000}
        client.post("/api/daily/summary", json=data, headers=auth_headers)

    # Get month data
    month_str = today.strftime("%Y-%m")
    response = client.get(f"/api/daily/month?month={month_str}", headers=auth_headers)

    assert response.status_code == 200
    assert response.json["data"]["summary"]["total_sales"] == 150000
    assert len(response.json["data"]["daily_breakdown"]) == 3


def test_delete_daily_entry(client, auth_headers, test_user):
    """Test deleting a daily entry"""
    # Save an entry
    data = {"date": date.today().isoformat(), "sales": 50000}
    post_response = client.post("/api/daily/summary", json=data, headers=auth_headers)
    assert post_response.status_code == 201

    # Delete it
    delete_response = client.delete(
        f"/api/daily/delete/{date.today().isoformat()}", headers=auth_headers
    )
    assert delete_response.status_code == 200

    # Check it's gone
    entries = DailyEntry.query.filter_by(
        user_id=test_user.id, entry_date=date.today()
    ).all()
    assert len(entries) == 0
