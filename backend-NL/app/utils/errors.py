# backend/app/utils/errors.py
from flask import jsonify
import logging

logger = logging.getLogger(__name__)


class AppError(Exception):
    """Base application error"""

    def __init__(self, message, status_code=400, payload=None):
        super().__init__()
        self.message = message
        self.status_code = status_code
        self.payload = payload

    def to_dict(self):
        rv = {"error": self.message}
        if self.payload:
            rv["details"] = self.payload
        return rv


class ValidationError(AppError):
    """Validation error"""

    def __init__(self, message="Validation failed", payload=None):
        super().__init__(message, 400, payload)


class AuthError(AppError):
    """Authentication error"""

    def __init__(self, message="Authentication failed", status_code=401):
        super().__init__(message, status_code)


class ResourceNotFound(AppError):
    """Resource not found error"""

    def __init__(self, message="Resource not found"):
        super().__init__(message, 404)


class CreditError(AppError):
    """Credit-related error"""

    def __init__(self, message="Credit operation failed", payload=None):
        super().__init__(message, 400, payload)


class PaymentError(AppError):
    """Payment-related error"""

    def __init__(self, message="Payment failed", status_code=400, payload=None):
        super().__init__(message, status_code, payload)


class RateLimitError(AppError):
    """Rate limit error"""

    def __init__(self, message="Rate limit exceeded", retry_after=None):
        payload = {"retry_after": retry_after} if retry_after else None
        super().__init__(message, 429, payload)


class DatabaseError(AppError):
    """Database error"""

    def __init__(self, message="Database operation failed", status_code=500):
        super().__init__(message, status_code)


def register_error_handlers(app):
    """Register error handlers with Flask app"""

    @app.errorhandler(AppError)
    def handle_app_error(error):
        response = jsonify(error.to_dict())
        response.status_code = error.status_code
        return response

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"error": "Bad request"}), 400

    @app.errorhandler(401)
    def unauthorized(error):
        return jsonify({"error": "Unauthorized"}), 401

    @app.errorhandler(403)
    def forbidden(error):
        return jsonify({"error": "Forbidden"}), 403

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({"error": "Method not allowed"}), 405

    @app.errorhandler(429)
    def rate_limit_exceeded(error):
        return (
            jsonify({"error": "Rate limit exceeded", "retry_after": error.description}),
            429,
        )

    @app.errorhandler(500)
    def internal_error(error):
        logger.error(f"Internal server error: {error}")
        return jsonify({"error": "Internal server error"}), 500
