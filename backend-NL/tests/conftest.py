# backend-NL/tests/conftest.py
import pytest
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app
from app.extensions import db
from app.models.user import User
from app.models.credit import CreditBalance
from flask_jwt_extended import create_access_token
from datetime import datetime


@pytest.fixture(scope="session")
def app():
    """Create application for the tests."""
    app = create_app("testing")
    return app


@pytest.fixture(scope="function")
def client(app):
    """Create a test client."""
    return app.test_client()


@pytest.fixture(scope="function", autouse=True)
def clean_db(app):
    """Clean database before each test WITHOUT disposing engine."""
    with app.app_context():
        # Drop all tables and recreate them
        db.drop_all()
        db.create_all()
        yield
        db.session.remove()
        # CRITICAL: Do NOT call db.engine.dispose() here
        # This was causing the I/O errors with capture
        # db.engine.dispose()  ← REMOVED


@pytest.fixture
def test_user(app):
    """Create a test user."""
    with app.app_context():
        user = User(
            email="test@example.com",
            full_name="Test User",
            google_id="test_google_id_123",
            is_active=True,
        )
        db.session.add(user)
        db.session.flush()

        credit = CreditBalance(user_id=user.id, balance=10, version_id=1)
        db.session.add(credit)
        db.session.commit()

        yield user

        db.session.delete(credit)
        db.session.delete(user)
        db.session.commit()


@pytest.fixture
def auth_headers(test_user, app):
    """Get auth headers for test user."""
    with app.app_context():
        access_token = create_access_token(
            identity=str(test_user.id),
            additional_claims={"email": test_user.email, "type": "access"},
        )
        return {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        }
