from app.models.user import User
from app.extensions import db
from flask_jwt_extended import create_access_token, create_refresh_token
from datetime import timedelta
import hashlib
import hmac
import os


def generate_token(user_id):
    """Generate JWT token for user"""
    return create_access_token(identity=user_id)


def generate_refresh_token(user_id):
    """Generate refresh token for user"""
    return create_refresh_token(identity=user_id)


def verify_google_token(token):
    """Verify Google OAuth token"""
    # This is a mock for testing - implement actual Google verification
    try:
        # In production, verify with Google
        return {
            "email": "test@example.com",
            "name": "Test User",
            "sub": "google_id_123",
        }
    except Exception as e:
        return None


def create_or_update_user(google_info):
    """Create or update user from Google info"""
    email = google_info.get("email")
    google_id = google_info.get("sub")
    name = google_info.get("name")

    if not email or not google_id:
        return None

    user = User.query.filter_by(email=email).first()

    if not user:
        user = User(email=email, google_id=google_id, full_name=name, is_active=True)
        db.session.add(user)
        db.session.commit()
    else:
        user.google_id = google_id
        user.full_name = name
        db.session.commit()

    return user


def hash_token(token):
    """Hash token for blacklist"""
    return hashlib.sha256(token.encode()).hexdigest()
