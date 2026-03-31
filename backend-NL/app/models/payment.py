# backend/app/models/payment.py
from app.extensions import db
from datetime import datetime
from sqlalchemy import Index, Enum
import enum


class PaymentStatus(enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"
    CANCELLED = "cancelled"


class PaymentGateway(enum.Enum):
    PAYSTACK = "paystack"
    FLUTTERWAVE = "flutterwave"


class Payment(db.Model):
    __tablename__ = "payments"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    # Add reference column (matches what create_indexes expects)
    reference = db.Column(db.String(100), unique=True, nullable=True)

    amount = db.Column(db.Numeric(10, 2), nullable=False)
    currency = db.Column(db.String(3), default="NGN")
    credits = db.Column(db.Integer, nullable=False)

    gateway = db.Column(db.Enum(PaymentGateway), nullable=False)
    gateway_reference = db.Column(db.String(100), unique=True, nullable=False)
    gateway_response = db.Column(db.JSON, nullable=True)

    status = db.Column(db.Enum(PaymentStatus), default=PaymentStatus.PENDING)

    payment_metadata = db.Column(db.JSON, nullable=True)
    ip_address = db.Column(db.String(45), nullable=True)
    user_agent = db.Column(db.String(200), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )
    completed_at = db.Column(db.DateTime, nullable=True)

    # Relationship
    user = db.relationship("User", back_populates="payments")

    __table_args__ = (
        Index("ix_payments_user_id", "user_id"),
        Index("ix_payments_status", "status"),
        Index("ix_payments_user_id_status", "user_id", "status"),
        Index("ix_payments_gateway_reference", "gateway_reference"),
        Index(
            "ix_payments_reference", "reference"
        ),  # This matches the create_indexes call
        Index("ix_payments_created_at", "created_at"),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "amount": float(self.amount),
            "currency": self.currency,
            "credits": self.credits,
            "gateway": self.gateway.value if self.gateway else None,
            "gateway_reference": self.gateway_reference,
            "status": self.status.value if self.status else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "completed_at": (
                self.completed_at.isoformat() if self.completed_at else None
            ),
        }


class PaymentTransaction(db.Model):
    __tablename__ = "payment_transactions"

    id = db.Column(db.Integer, primary_key=True)
    payment_id = db.Column(db.Integer, db.ForeignKey("payments.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    transaction_type = db.Column(db.String(50))
    amount = db.Column(db.Numeric(10, 2), nullable=False)
    status = db.Column(db.String(20))

    gateway_transaction_id = db.Column(db.String(100), unique=True)
    gateway_response = db.Column(db.JSON, nullable=True)

    transaction_metadata = db.Column(db.JSON, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    payment = db.relationship("Payment", backref="transactions")
    user = db.relationship("User", back_populates="payment_transactions")

    __table_args__ = (
        Index("ix_payment_transactions_user_id", "user_id"),
        Index("ix_payment_transactions_payment_id", "payment_id"),
        Index("ix_payment_transactions_created_at", "created_at"),
        Index(
            "ix_payment_transactions_gateway_transaction_id", "gateway_transaction_id"
        ),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "transaction_type": self.transaction_type,
            "amount": float(self.amount),
            "status": self.status,
            "gateway_transaction_id": self.gateway_transaction_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


__all__ = ["Payment", "PaymentTransaction", "PaymentStatus", "PaymentGateway"]
