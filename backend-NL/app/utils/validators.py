import re


def validate_email(email):
    """Validate email format"""
    pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
    return bool(re.match(pattern, email))


def validate_phone(phone):
    """Validate phone number format"""
    pattern = r"^\+?[0-9]{10,15}$"
    return bool(re.match(pattern, phone))


def validate_nigerian_phone(phone):
    """Validate Nigerian phone number format"""
    # Remove any spaces or dashes
    phone = re.sub(r"[\s-]", "", phone)

    # Nigerian phone patterns: 080..., 070..., 090..., 081..., 091...
    pattern = r"^(?:\+234|0)[7-9][0-9]{9}$"
    return bool(re.match(pattern, phone))
