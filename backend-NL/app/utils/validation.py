# backend/app/utils/validation.py
from functools import wraps
from flask import request, jsonify
from marshmallow import ValidationError as MarshmallowError
import logging

logger = logging.getLogger(__name__)


def validate_json(schema_class):
    """
    Decorator to validate JSON request body against a Marshmallow schema
    Usage: @validate_json(UserUpdateSchema)
    """

    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Skip validation for OPTIONS requests
            if request.method == "OPTIONS":
                return f(*args, **kwargs)

            # Get JSON data
            data = request.get_json()
            if data is None:
                return jsonify({"error": "Invalid JSON"}), 400

            try:
                # Validate against schema
                schema = schema_class()
                validated_data = schema.load(data)

                # Replace request.json with validated data
                request._cached_json = (
                    validated_data,
                    request._cached_json[1] if request._cached_json else None,
                )

            except MarshmallowError as e:
                logger.warning(f"Validation error: {e.messages}")
                return (
                    jsonify({"error": "Validation failed", "details": e.messages}),
                    400,
                )

            return f(*args, **kwargs)

        return decorated_function

    return decorator


def validate_query_params(schema_class):
    """
    Decorator to validate query parameters against a Marshmallow schema
    """

    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Get query params
            data = request.args.to_dict()

            try:
                # Validate against schema
                schema = schema_class()
                validated_data = schema.load(data)

                # Store validated params in request namespace
                request.validated_params = validated_data

            except MarshmallowError as e:
                logger.warning(f"Query param validation error: {e.messages}")
                return (
                    jsonify({"error": "Invalid parameters", "details": e.messages}),
                    400,
                )

            return f(*args, **kwargs)

        return decorated_function

    return decorator


def validate_nigerian_phone(phone):
    """Validate Nigerian phone number format"""
    import re

    if not phone:
        return None

    # Remove any non-digit characters
    cleaned = re.sub(r"\D", "", phone)

    # Check length
    if len(cleaned) not in [
        10,
        11,
        13,
        14,
    ]:  # 10-11 digits local, 13-14 with country code
        return False, "Phone number must be 10-11 digits or 13-14 with country code"

    # Check starting digits
    if cleaned.startswith("0"):
        if not cleaned[1] in ["7", "8", "9"]:
            return False, "Invalid Nigerian mobile number"
    elif cleaned.startswith("234"):
        if not cleaned[3] in ["7", "8", "9"]:
            return False, "Invalid Nigerian mobile number"
    elif cleaned.startswith("7") or cleaned.startswith("8") or cleaned.startswith("9"):
        # Assume it's a local number without leading 0
        if len(cleaned) != 10:
            return False, "Mobile number without leading 0 must be 10 digits"
    else:
        return False, "Invalid Nigerian phone number format"

    return True, cleaned


def validate_email(email):
    """Basic email validation"""
    import re

    pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
    if not re.match(pattern, email):
        return False, "Invalid email format"
    return True, email


def validate_date_range(start_date, end_date, max_days=365):
    """Validate date range is within limits"""
    from datetime import datetime

    if not start_date or not end_date:
        return False, "Start date and end date required"

    try:
        start = datetime.strptime(start_date, "%Y-%m-%d")
        end = datetime.strptime(end_date, "%Y-%m-%d")
    except ValueError:
        return False, "Invalid date format. Use YYYY-MM-DD"

    if end < start:
        return False, "End date cannot be before start date"

    days_diff = (end - start).days
    if days_diff > max_days:
        return False, f"Date range cannot exceed {max_days} days"

    return True, {"start": start, "end": end, "days": days_diff}
