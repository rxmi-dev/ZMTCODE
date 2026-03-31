import random
import string
from datetime import datetime


def format_currency(amount, currency="NGN"):
    """Format amount as currency"""
    if currency == "NGN":
        return f"₦{amount:,.2f}"
    elif currency == "USD":
        return f"${amount:,.2f}"
    elif currency == "GBP":
        return f"£{amount:,.2f}"
    elif currency == "EUR":
        return f"€{amount:,.2f}"
    else:
        return f"{currency} {amount:,.2f}"


def calculate_percentage(value, total, decimal_places=2):
    """Calculate percentage"""
    if total == 0:
        return 0
    return round((value / total) * 100, decimal_places)


def generate_reference(prefix="REF", length=12):
    """Generate unique reference"""
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    random_part = "".join(
        random.choices(string.ascii_uppercase + string.digits, k=length)
    )
    return f"{prefix}-{timestamp}-{random_part}"


def generate_otp(length=6):
    """Generate OTP code"""
    return "".join(random.choices(string.digits, k=length))


def slugify(text):
    """Convert text to slug"""
    # Convert to lowercase and replace spaces with hyphens
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    text = re.sub(r"^-+|-+$", "", text)
    return text


def safe_divide(numerator, denominator, default=0):
    """Safe division to avoid ZeroDivisionError"""
    if denominator == 0:
        return default
    return numerator / denominator
