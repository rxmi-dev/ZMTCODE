# backend-NL/app/config.py
import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()


class Config:
    # Security
    SECRET_KEY = os.getenv("SECRET_KEY", os.urandom(24).hex())
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", os.urandom(24).hex())
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=15)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=7)

    # JWT Settings
    JWT_ACCESS_COOKIE_NAME = "access_token_cookie"
    JWT_REFRESH_COOKIE_NAME = "refresh_token_cookie"
    JWT_ACCESS_CSRF_HEADER_NAME = "X-CSRF-TOKEN"
    JWT_REFRESH_CSRF_HEADER_NAME = "X-CSRF-TOKEN"
    JWT_CSRF_IN_COOKIES = False
    JWT_COOKIE_SAMESITE = "Lax"
    JWT_IDENTITY_CLAIM = "sub"

    # Blacklist settings
    JWT_BLACKLIST_ENABLED = True
    JWT_BLACKLIST_TOKEN_CHECKS = ["access", "refresh"]

    # Session Settings
    SESSION_COOKIE_NAME = "zmt_session"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    REMEMBER_COOKIE_SECURE = True
    REMEMBER_COOKIE_HTTPONLY = True

    # CSRF Settings
    WTF_CSRF_ENABLED = True
    WTF_CSRF_TIME_LIMIT = 3600
    WTF_CSRF_SSL_STRICT = True

    # Environment-based settings
    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = FLASK_ENV == "development"

    # ===== DATABASE CONFIGURATION =====
    if FLASK_ENV == "production":
        DATABASE_URL = os.getenv("DATABASE_URL", "").replace(
            "postgres://", "postgresql://", 1
        )
        SQLALCHEMY_DATABASE_URI = DATABASE_URL
        SQLALCHEMY_ENGINE_OPTIONS = {
            "pool_size": 20,
            "pool_recycle": 3600,
            "pool_pre_ping": True,
            "max_overflow": 10,
        }
    else:
        SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///tax_app_dev.db")
        SQLALCHEMY_ENGINE_OPTIONS = {}

    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ECHO = DEBUG

    # ===== COOKIE SECURITY (Environment-based) =====
    if FLASK_ENV == "production":
        JWT_COOKIE_SECURE = True
        JWT_COOKIE_CSRF_PROTECT = True
        SESSION_COOKIE_SECURE = True
        PREFERRED_URL_SCHEME = "https"
    else:
        JWT_COOKIE_SECURE = False
        JWT_COOKIE_CSRF_PROTECT = False
        SESSION_COOKIE_SECURE = False
        PREFERRED_URL_SCHEME = "http"

    # ===== GOOGLE OAUTH =====
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
    GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")

    # ===== CORS =====
    CORS_ORIGINS_STR = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173",
    )
    CORS_ORIGINS = [origin.strip() for origin in CORS_ORIGINS_STR.split(",")]
    CORS_SUPPORTS_CREDENTIALS = True

    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

    # ===== RATE LIMITING =====
    if FLASK_ENV == "production":
        RATELIMIT_DEFAULT = "200 per day, 100 per hour"
        RATELIMIT_STORAGE_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    else:
        RATELIMIT_DEFAULT = "1000 per day, 200 per hour"
        RATELIMIT_STORAGE_URL = "memory://"

    RATELIMIT_STRATEGY = "fixed-window"
    RATELIMIT_HEADERS_ENABLED = True
    RATELIMIT_SWALLOW_ERRORS = not DEBUG

    # ===== CACHE =====
    if FLASK_ENV == "production":
        CACHE_TYPE = "RedisCache"
        CACHE_REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
        CACHE_DEFAULT_TIMEOUT = 600
    else:
        CACHE_TYPE = "SimpleCache"
        CACHE_DEFAULT_TIMEOUT = 300

    CACHE_KEY_PREFIX = "zmt_"
    CACHE_OPTIONS = {}

    # ===== REDIS =====
    REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # ===== FILE UPLOAD =====
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024
    UPLOAD_EXTENSIONS = [".xlsx", ".xls", ".csv"]
    UPLOAD_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")

    # ===== BULK UPLOAD =====
    BULK_MAX_RECORDS = 1000
    BULK_CHUNK_SIZE = 100

    # ===== PAYMENT GATEWAYS =====
    PAYSTACK_PUBLIC_KEY = os.getenv("PAYSTACK_PUBLIC_KEY")
    PAYSTACK_SECRET_KEY = os.getenv("PAYSTACK_SECRET_KEY")
    PAYSTACK_WEBHOOK_SECRET = os.getenv("PAYSTACK_WEBHOOK_SECRET")

    FLUTTERWAVE_PUBLIC_KEY = os.getenv("FLUTTERWAVE_PUBLIC_KEY")
    FLUTTERWAVE_SECRET_KEY = os.getenv("FLUTTERWAVE_SECRET_KEY")
    FLUTTERWAVE_WEBHOOK_SECRET = os.getenv("FLUTTERWAVE_WEBHOOK_SECRET")
    FLUTTERWAVE_ENCRYPTION_KEY = os.getenv("FLUTTERWAVE_ENCRYPTION_KEY")

    # ===== CREDIT PACKS =====
    CREDIT_PACKS = {
        50: {"price": 750, "popular": True},
        150: {"price": 2000, "popular": False},
        500: {"price": 6000, "popular": False},
        1000: {"price": 10000, "popular": False},
    }

    # ===== LOGGING =====
    LOG_LEVEL = "INFO" if FLASK_ENV == "production" else "DEBUG"
    LOG_FILE = "logs/tax_app.log"
    LOG_MAX_BYTES = 10 * 1024 * 1024
    LOG_BACKUP_COUNT = 30

    # ===== MONITORING =====
    SENTRY_DSN = None
    SENTRY_ENVIRONMENT = None
    SENTRY_TRACES_SAMPLE_RATE = None

    # ===== NTA 2025 CONSTANTS =====
    MINIMUM_WAGE = 70000 * 12
    SMALL_COMPANY_TURNOVER_THRESHOLD = 100000000
    SMALL_COMPANY_ASSET_THRESHOLD = 250000000
    MICRO_COMPANY_TURNOVER_THRESHOLD = 25000000
    MICRO_CIT_RATE = 0.0
    SMALL_CIT_RATE = 0.0
    LARGE_CIT_RATE = 0.30
    DEVELOPMENT_LEVY_RATE = 0.04
    TERTIARY_EDUCATION_TAX_RATE = 0.03

    PROFESSIONAL_SERVICES = [
        "law_firm",
        "accounting_firm",
        "medical_practice",
        "consulting",
        "engineering_services",
        "architectural_services",
    ]

    PIT_TAX_BANDS = [
        {"from": 0, "to": 800000, "rate": 0.00, "description": "First ₦800,000"},
        {"from": 800001, "to": 3000000, "rate": 0.15, "description": "Next ₦2,200,000"},
        {
            "from": 3000001,
            "to": 12000000,
            "rate": 0.18,
            "description": "Next ₦9,000,000",
        },
        {
            "from": 12000001,
            "to": 25000000,
            "rate": 0.21,
            "description": "Next ₦13,000,000",
        },
        {
            "from": 25000001,
            "to": 50000000,
            "rate": 0.23,
            "description": "Next ₦25,000,000",
        },
        {
            "from": 50000001,
            "to": None,
            "rate": 0.25,
            "description": "Above ₦50,000,000",
        },
    ]

    TAX_FREE_THRESHOLD = 800000
    VAT_RATE = 0.075

    WHT_RATES = {
        "contract": 0.05,
        "rent": 0.10,
        "interest": 0.10,
        "dividend": 0.10,
        "royalty": 0.10,
        "professional": 0.05,
        "directors_fees": 0.10,
        "management_fees": 0.10,
        "technical_fees": 0.10,
        "commission": 0.05,
        "construction": 0.05,
    }

    RENT_RELIEF_RATE = 0.20
    RENT_RELIEF_MAX = 500000

    PENSION_CONTRIBUTION_RATE = 0.08
    PENSION_MAX_ANNUAL = 2000000

    NHIS_CONTRIBUTION_RATE = 0.05
    NHF_CONTRIBUTION_RATE = 0.025

    CREDIT_COSTS = {
        "pit_save": 3,
        "cit_save": 4,
        "vat_save": 3,
        "wht_save": 3,
        "rent_save": 3,
        "daily_save": 2,
        "daily_review": 3,
        "comparison": 4,
        "report": 5,
        "optimization": 5,
        "unlock_year": 7,
        "export": 4,
        "bulk_upload": 22,
        "form_prefill": 3,
        "nrs_guidance": 0,
    }

    CAPITAL_ALLOWANCE_RATES = {
        "industrial_building": 0.10,
        "non_industrial_building": 0.05,
        "plant_machinery": 0.20,
        "furniture_fittings": 0.20,
        "motor_vehicle": 0.20,
        "computer_equipment": 0.50,
        "research_development": 0.95,
    }

    FILING_DEADLINES = {
        "pit_annual": "March 31",
        "cit_annual": "6 months after year end",
        "vat_monthly": "21st of following month",
        "paye_monthly": "10th of following month",
        "wht_monthly": "21st of following month",
    }

    PENALTY_RATES = {
        "late_filing_individual": 25000,
        "late_filing_company": 50000,
        "late_payment_rate": 0.10,
        "default_penalty_rate": 0.10,
    }


# ===== CONFIGURATION CLASSES =====
class DevelopmentConfig(Config):
    DEBUG = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///tax_app_dev.db"
    SQLALCHEMY_ENGINE_OPTIONS = {}
    SQLALCHEMY_ECHO = False
    RATELIMIT_ENABLED = False

    # Header-based authentication for development
    JWT_TOKEN_LOCATION = ["headers"]
    JWT_ACCESS_COOKIE_NAME = None
    JWT_REFRESH_COOKIE_NAME = None
    JWT_CSRF_IN_COOKIES = False


class TestingConfig(Config):
    TESTING = True
    DEBUG = True
    FLASK_ENV = "testing"
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    SQLALCHEMY_ENGINE_OPTIONS = {}
    WTF_CSRF_ENABLED = False
    JWT_COOKIE_CSRF_PROTECT = False
    RATELIMIT_ENABLED = False
    CACHE_TYPE = "SimpleCache"
    REDIS_URL = None
    RATELIMIT_STORAGE_URL = "memory://"

    # Header-based authentication for testing
    JWT_TOKEN_LOCATION = ["headers"]
    JWT_ACCESS_COOKIE_NAME = None
    JWT_REFRESH_COOKIE_NAME = None


class ProductionConfig(Config):
    DEBUG = False
    TESTING = False


# ===== CONFIG DICTIONARY =====
config = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
    "default": DevelopmentConfig,
}
