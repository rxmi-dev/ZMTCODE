# backend/app/services/tax_constants.py
"""Centralized tax constants to avoid import issues"""

# NTA 2025 Tax Bands
PIT_TAX_BANDS = [
    {"from": 0, "to": 800000, "rate": 0.00},
    {"from": 800001, "to": 3000000, "rate": 0.15},
    {"from": 3000001, "to": 12000000, "rate": 0.18},
    {"from": 12000001, "to": 25000000, "rate": 0.21},
    {"from": 25000001, "to": 50000000, "rate": 0.23},
    {"from": 50000001, "to": None, "rate": 0.25},
]

# CIT Thresholds
MICRO_COMPANY_TURNOVER_THRESHOLD = 25000000  # ₦25M
SMALL_COMPANY_TURNOVER_THRESHOLD = 100000000  # ₦100M
SMALL_COMPANY_ASSET_THRESHOLD = 250000000  # ₦250M

# CIT Rates
MICRO_CIT_RATE = 0.0
SMALL_CIT_RATE = 0.0
LARGE_CIT_RATE = 0.30
DEVELOPMENT_LEVY_RATE = 0.04
TERTIARY_EDUCATION_TAX_RATE = 0.03

# Professional services (cannot qualify as small companies)
PROFESSIONAL_SERVICES = [
    "law_firm",
    "accounting_firm",
    "medical_practice",
    "consulting",
    "engineering_services",
    "architectural_services",
]

# Other constants
MINIMUM_WAGE = 70000 * 12  # ₦840,000
VAT_RATE = 0.075
RENT_RELIEF_RATE = 0.20
RENT_RELIEF_MAX = 500000
