# backend-NL/tests/test_credits.py
import pytest
from app.models.credit import CreditBalance, CreditTransaction


def test_initial_credit_balance(client, auth_headers, test_user):
    """Test new user has 10 credits"""
    response = client.get("/api/credits/balance", headers=auth_headers)
    assert response.status_code == 200
    assert response.json["balance"] == 10


def test_credit_history_empty(client, auth_headers):
    """Test credit history initially empty"""
    response = client.get("/api/credits/history", headers=auth_headers)
    assert response.status_code == 200
    assert len(response.json["history"]) == 0


def test_atomic_deduction_success(client, auth_headers, test_user):
    """Test atomic credit deduction works"""
    from app.models.credit import CreditBalance

    # Deduct 3 credits
    success, result = CreditBalance.atomic_deduct(
        user_id=test_user.id,
        amount=3,
        description="Test deduction",
        transaction_type="test",
        reference="test_ref_123",
    )

    assert success == True
    assert result == 7  # 10 - 3 = 7

    # Check transaction was created
    transaction = CreditTransaction.query.filter_by(reference="test_ref_123").first()
    assert transaction is not None
    assert transaction.amount == -3


def test_atomic_deduction_insufficient(client, auth_headers, test_user):
    """Test deduction fails when balance insufficient"""
    from app.models.credit import CreditBalance

    # Try to deduct 20 credits when only 10 available
    success, result = CreditBalance.atomic_deduct(
        user_id=test_user.id,
        amount=20,
        description="Test deduction",
        transaction_type="test",
    )

    assert success == False
    assert "Insufficient" in result


def test_atomic_add_credits(client, auth_headers, test_user):
    """Test adding credits atomically"""
    from app.models.credit import CreditBalance

    success, result = CreditBalance.atomic_add(
        user_id=test_user.id,
        amount=5,
        description="Test addition",
        transaction_type="purchase",
        reference="test_add_ref",
    )

    assert success == True
    assert result == 15  # 10 + 5 = 15

    # Check transaction
    transaction = CreditTransaction.query.filter_by(reference="test_add_ref").first()
    assert transaction is not None
    assert transaction.amount == 5
