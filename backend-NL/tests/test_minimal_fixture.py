# backend-NL/tests/test_minimal_fixture.py
import pytest
from app import create_app
from app.extensions import db
from sqlalchemy import text  # Add this import


@pytest.fixture
def app():
    app = create_app("testing")
    return app


@pytest.fixture(autouse=True)
def clean_db(app):
    with app.app_context():
        db.drop_all()
        db.create_all()
        yield
        db.session.remove()


def test_minimal(app):
    with app.app_context():
        result = db.session.execute(text("SELECT 1")).scalar()  # Use text()
        assert result == 1
