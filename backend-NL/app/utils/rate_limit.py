# backend/app/utils/rate_limit.py
"""
Rate limit configurations for different endpoints
All values are in requests per [time unit]
"""

# Auth endpoints
auth_limits = {
    "google": "10 per minute",
    "refresh": "20 per hour",
    "logout": "10 per hour",
    "me": "30 per minute",
    "profile": "10 per minute",
    "delete": "2 per day",
}

# Calculation endpoints
calculation_limits = {
    "list": "30 per minute",
    "save": "20 per hour",
    "delete": "20 per hour",
    "compare": "10 per hour",
    "get_one": "30 per minute",
}

# Credit endpoints
credit_limits = {
    "purchase": "5 per hour",
    "verify": "10 per minute",
    "history": "20 per minute",
    "balance": "30 per minute",
}

# Daily tracking endpoints
daily_limits = {
    "save": "2 per minute, 5 per hour, 20 per day",      
    "review": "1 per minute, 2 per hour, 10 per day",    
    "profile": "30 per hour, 100 per day",
    "dashboard": "30 per hour, 100 per day",
    "month": "20 per hour, 50 per day",
    "delete": "5 per hour, 20 per day",
    "bulk_upload": "2 per day",
    "export": "5 per day",
}

# Export endpoints
export_limits = {"excel": "5 per hour", "csv": "5 per hour", "pdf": "5 per hour"}

# NRS endpoints
nrs_limits = {
    "prefill": "10 per hour",
    "deadlines": "30 per minute",
    "rates": "30 per minute",
}

# Bulk upload endpoints
bulk_limits = {
    "upload": "3 per hour",
    "template": "10 per hour",
    "jobs": "20 per minute",
    "job_detail": "20 per minute",
}

# Report endpoints
report_limits = {
    "monthly": "5 per hour",
    "annual": "5 per hour",
    "summary": "20 per minute",
}

# Teaser endpoints (public)
teaser_limits = {
    "estimate": "5 per minute",
    "features": "20 per minute",
    "popular": "20 per minute",
}

# Payment endpoints
payment_limits = {
    "initialize": "5 per hour",
    "verify": "10 per minute",
    "history": "20 per minute",
    "methods": "30 per minute",
}

# Optimization endpoints
optimization_limits = {
    "get": "5 per hour",
    "implement": "20 per hour",
    "history": "20 per minute",
}

# Tax year endpoints
tax_year_limits = {
    "list": "30 per minute",
    "detail": "30 per minute",
    "unlock": "5 per hour",
    "calculate": "10 per hour",
}
