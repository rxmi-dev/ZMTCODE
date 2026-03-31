# backend/app/models/__init__.py
from app.models.user import User
from app.models.calculation import Calculation
from app.models.credit import CreditBalance, CreditTransaction
from app.models.referral import Referral
from app.models.badge import Badge
from app.models.tax_year import TaxYear
from app.models.optimization import OptimizationTip
from app.models.event import UserEvent, FeatureUsage
from app.models.bulk_upload import BulkUploadJob
from app.models.social import SocialProofStats
from app.models.verification import VerificationCode, PasswordResetToken
from app.models.daily_entry import DailyEntry
from app.models.token import TokenBlacklist
from app.models.payment import Payment, PaymentTransaction

# Export all models for easy importing
__all__ = [
    "User",
    "Calculation",
    "CreditBalance",
    "CreditTransaction",
    "Referral",
    "Badge",
    "TaxYear",
    "OptimizationTip",
    "UserEvent",
    "FeatureUsage",
    "BulkUploadJob",
    "SocialProofStats",
    "VerificationCode",
    "PasswordResetToken",
    "DailyEntry",
    "TokenBlacklist",
    "Payment",
    "PaymentTransaction",
]


def create_indexes():
    """Create additional indexes for performance"""
    from app.extensions import db
    from sqlalchemy import Index
    from app.models.payment import Payment

    # Calculations indexes
    Index(
        "ix_calculations_user_id_created_at",
        Calculation.user_id,
        Calculation.created_at.desc(),
    )
    Index("ix_calculations_calculator_type", Calculation.calculator_type)
    Index("ix_calculations_tax_year", Calculation.tax_year)

    # Token blacklist index
    Index("ix_token_blacklist_expires_at", TokenBlacklist.expires_at)
    Index("ix_token_blacklist_token_hash", TokenBlacklist.token_hash)

    # User events indexes
    Index(
        "ix_user_events_user_id_created_at",
        UserEvent.user_id,
        UserEvent.created_at.desc(),
    )
    Index("ix_user_events_event_type", UserEvent.event_type)

    # Credit transactions indexes
    Index(
        "ix_credit_transactions_user_id_created_at",
        CreditTransaction.user_id,
        CreditTransaction.created_at.desc(),
    )
    Index("ix_credit_transactions_transaction_type", CreditTransaction.transaction_type)
    Index("ix_credit_transactions_reference", CreditTransaction.reference)

    # Daily entries indexes
    Index(
        "ix_daily_entries_user_id_entry_date",
        DailyEntry.user_id,
        DailyEntry.entry_date.desc(),
    )
    Index("ix_daily_entries_created_at", DailyEntry.created_at)

    # Payments indexes
    Index("ix_payments_user_id_created_at", Payment.user_id, Payment.created_at.desc())
    Index("ix_payments_gateway_reference", Payment.gateway_reference)
    Index("ix_payments_status", Payment.status)

    print("✅ All database indexes created")
