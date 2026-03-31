# backend/app/monitoring/sentry.py
import sentry_sdk
from sentry_sdk.integrations.flask import FlaskIntegration
from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration
from sentry_sdk.integrations.redis import RedisIntegration
import logging

logger = logging.getLogger(__name__)


def init_sentry(app):
    """Initialize Sentry for error tracking"""
    dsn = app.config.get("SENTRY_DSN")

    if not dsn:
        logger.warning("Sentry DSN not configured - skipping initialization")
        return

    try:
        sentry_sdk.init(
            dsn=dsn,
            integrations=[
                FlaskIntegration(),
                SqlalchemyIntegration(),
                RedisIntegration(),
            ],
            environment=app.config.get(
                "SENTRY_ENVIRONMENT", app.config.get("FLASK_ENV", "development")
            ),
            traces_sample_rate=app.config.get("SENTRY_TRACES_SAMPLE_RATE", 0.1),
            send_default_pii=False,  # Don't send personal data
            attach_stacktrace=True,
            before_send=before_send_filter,
        )

        app.logger.info("✅ Sentry initialized")

    except Exception as e:
        app.logger.error(f"Failed to initialize Sentry: {str(e)}")


def before_send_filter(event, hint):
    """Filter sensitive data before sending to Sentry"""
    # Remove sensitive headers
    if "request" in event and "headers" in event["request"]:
        headers = event["request"]["headers"]
        sensitive_headers = ["authorization", "cookie", "x-csrf-token", "x-api-key"]

        for header in sensitive_headers:
            if header in headers:
                headers[header] = "[Filtered]"

    # Remove user email if present
    if "user" in event and "email" in event["user"]:
        event["user"]["email"] = "[Filtered]"

    return event


def capture_exception(error=None):
    """Capture exception with Sentry"""
    if error:
        sentry_sdk.capture_exception(error)
    else:
        sentry_sdk.capture_exception()


def set_user_context(user_id: int, email: str = None):
    """Set user context for Sentry"""
    user_context = {"id": user_id}
    if email:
        # Hash email to avoid sending PII
        import hashlib

        user_context["email_hash"] = hashlib.sha256(email.encode()).hexdigest()

    sentry_sdk.set_user(user_context)


def set_tags(tags: dict):
    """Set tags for current transaction"""
    for key, value in tags.items():
        sentry_sdk.set_tag(key, value)


def add_breadcrumb(message: str, category: str = "info", data: dict = None):
    """Add breadcrumb for debugging"""
    sentry_sdk.add_breadcrumb(message=message, category=category, data=data or {})


def monitor_performance(operation: str):
    """Decorator to monitor performance of functions"""
    from functools import wraps

    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            with sentry_sdk.start_transaction(op="function", name=operation):
                return f(*args, **kwargs)

        return decorated_function

    return decorator
