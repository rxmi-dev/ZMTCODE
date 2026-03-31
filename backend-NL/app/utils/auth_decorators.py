# backend/app/utils/auth_decorators.py
"""
Authentication decorators for route protection
"""

from functools import wraps
from flask import jsonify, g, request
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity, decode_token
from app.models.user import User
import logging

logger = logging.getLogger(__name__)


def token_required(f):
    """
    DEPRECATED: Use @jwt_required() instead.
    This decorator is maintained for backward compatibility.
    """

    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            # Verify JWT in request
            verify_jwt_in_request()
            user_id = get_jwt_identity()

            # Convert to int if string
            if isinstance(user_id, str):
                try:
                    user_id = int(user_id)
                except ValueError:
                    logger.error(f"Invalid user_id format: {user_id}")
                    return jsonify({"error": "Invalid token"}), 401

            # Fetch user
            user = User.query.get(user_id)

            if not user:
                logger.error(f"User not found for id {user_id}")
                return jsonify({"error": "User not found"}), 401

            if not user.is_active:
                logger.error(f"User {user_id} is inactive")
                return jsonify({"error": "Account is inactive"}), 401

            g.current_user = user
            return f(*args, **kwargs)

        except Exception as e:
            logger.error(f"token_required error: {str(e)}")
            return jsonify({"error": "Invalid or expired token"}), 401

    return decorated


def admin_required(f):
    """
    Decorator to require admin privileges
    """

    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            # Verify JWT in request
            verify_jwt_in_request()
            user_id = get_jwt_identity()

            # Convert to int if string
            if isinstance(user_id, str):
                try:
                    user_id = int(user_id)
                except ValueError:
                    logger.error(f"Invalid user_id format: {user_id}")
                    return jsonify({"error": "Invalid token"}), 401

            # Fetch user
            user = User.query.get(user_id)

            if not user:
                logger.error(f"User not found for id {user_id}")
                return jsonify({"error": "User not found"}), 401

            if not user.is_active:
                logger.error(f"User {user_id} is inactive")
                return jsonify({"error": "Account is inactive"}), 401

            # Check if user is admin
            if not user.is_admin:
                logger.error(f"User {user_id} is not an admin")
                return jsonify({"error": "Admin privileges required"}), 403

            g.current_user = user
            return f(*args, **kwargs)

        except Exception as e:
            logger.error(f"admin_required error: {str(e)}")
            return jsonify({"error": "Invalid or expired token"}), 401

    return decorated


def get_current_user():
    """Get current user from request context"""
    return getattr(g, "current_user", None)


def get_current_user_from_token():
    """
    Helper to get user from token without decorator
    """
    auth_header = request.headers.get("Authorization", "")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None

    token = auth_header.replace("Bearer ", "")
    try:
        decoded = decode_token(token)
        user_id = decoded["sub"]

        if isinstance(user_id, str):
            try:
                user_id = int(user_id)
            except ValueError:
                return None

        return User.query.get(user_id)
    except Exception as e:
        logger.error(f"get_current_user_from_token error: {str(e)}")
        return None
