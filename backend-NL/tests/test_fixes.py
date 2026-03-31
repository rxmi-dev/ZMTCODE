# backend/tests/test_fixes.py
import pytest
from app import create_app
from app.extensions import db, limiter
from app.services.tax_calculations import calculate_pit, calculate_cit
import sys

# Fix for Windows console encoding - set at module level
if sys.platform == "win32":
    import io

    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")


@pytest.fixture
def app():
    """Create app fixture for testing"""
    app = create_app("testing")
    return app


@pytest.fixture
def client(app):
    """Create test client"""
    return app.test_client()


def test_imports():
    """Test all critical imports work"""
    from flask import Flask
    from flask_jwt_extended import JWTManager
    from app.models.user import User
    from app.models.credit import CreditBalance

    assert True


def test_database_creation(app):
    """Test database creates without errors"""
    with app.app_context():
        # Drop all tables first to ensure clean state
        db.drop_all()
        # Create all tables
        db.create_all()
        # Check if tables were created
        from sqlalchemy import inspect

        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        assert len(tables) > 0
        # Use ascii-safe characters
        print("Database tables created successfully. Count:", len(tables))


def test_basic_calculations(app):
    """Test calculations work"""
    with app.app_context():
        data = {"employment_salary": 5000000}
        result = calculate_pit(data)
        assert result["success"] == True
        assert "data" in result
