from app.extensions import db
from datetime import datetime
from sqlalchemy import Index, UniqueConstraint
import uuid
import logging
from functools import wraps

logger = logging.getLogger(__name__)


def retry_on_deadlock(max_retries=3):
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            for attempt in range(max_retries):
                try:
                    return f(*args, **kwargs)
                except Exception as e:
                    if "deadlock" in str(e).lower() and attempt < max_retries - 1:
                        logger.warning(f"Deadlock, retrying ({attempt + 1})")
                        db.session.rollback()
                        continue
                    raise
            return f(*args, **kwargs)

        return decorated_function

    return decorator


class CreditBalance(db.Model):
    __tablename__ = "credit_balances"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    balance = db.Column(db.Integer, nullable=False, default=0)
    version_id = db.Column(db.Integer, nullable=False, default=1)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    user = db.relationship("User", back_populates="credit_balance")

    __table_args__ = (
        UniqueConstraint("user_id", name="uq_credit_balances_user_id"),
        Index("ix_credit_balances_user_balance", "user_id", "balance"),
        Index("ix_credit_balances_updated_at", "updated_at"),
    )

    @classmethod
    @retry_on_deadlock(max_retries=3)
    def atomic_deduct(
        cls, user_id, amount, description=None, transaction_type="spend", reference=None
    ):
        if amount <= 0:
            return False, "Invalid amount"
        try:
            balance = cls.query.filter_by(user_id=user_id).with_for_update().first()
            if not balance or balance.balance < amount:
                return False, f"Insufficient credits"
            old = balance.balance
            balance.balance -= amount
            balance.version_id += 1
            trans = CreditTransaction(
                user_id=user_id,
                amount=-amount,
                transaction_type=transaction_type,
                description=description or f"Deducted {amount}",
                reference=reference or f"DED-{uuid.uuid4().hex[:12].upper()}",
                metadata_json={"old": old, "new": balance.balance},
            )
            db.session.add(trans)
            db.session.commit()
            return True, balance.balance
        except Exception as e:
            db.session.rollback()
            logger.error(f"atomic_deduct error: {e}")
            return False, str(e)

    @classmethod
    @retry_on_deadlock(max_retries=3)
    def atomic_add(
        cls,
        user_id,
        amount,
        description=None,
        transaction_type="addition",
        reference=None,
    ):
        if amount <= 0:
            return False, "Invalid amount"
        try:
            balance = cls.query.filter_by(user_id=user_id).with_for_update().first()
            if not balance:
                balance = cls(user_id=user_id, balance=amount, version_id=1)
                db.session.add(balance)
                old = 0
            else:
                old = balance.balance
                balance.balance += amount
                balance.version_id += 1
            trans = CreditTransaction(
                user_id=user_id,
                amount=amount,
                transaction_type=transaction_type,
                description=description or f"Added {amount}",
                reference=reference or f"ADD-{uuid.uuid4().hex[:12].upper()}",
                metadata_json={"old": old, "new": balance.balance},
            )
            db.session.add(trans)
            db.session.commit()
            return True, balance.balance
        except Exception as e:
            db.session.rollback()
            logger.error(f"atomic_add error: {e}")
            return False, str(e)

    def to_dict(self):
        return {
            "user_id": self.user_id,
            "balance": self.balance,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class CreditTransaction(db.Model):
    __tablename__ = "credit_transactions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    amount = db.Column(db.Integer, nullable=False)
    transaction_type = db.Column(db.String(20), nullable=False)
    description = db.Column(db.String(200))
    reference = db.Column(db.String(100), nullable=False, unique=True)
    metadata_json = db.Column(db.JSON, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship("User", back_populates="credit_transactions")

    __table_args__ = (
        Index("ix_credit_transactions_user_created", "user_id", created_at.desc()),
        Index("ix_credit_transactions_user_type", "user_id", "transaction_type"),
        Index("ix_credit_transactions_created_at", "created_at"),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "amount": self.amount,
            "type": self.transaction_type,
            "description": self.description,
            "reference": self.reference,
            "metadata": self.metadata_json,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class CreditPack(db.Model):
    __tablename__ = "credit_packs"

    id = db.Column(db.Integer, primary_key=True)
    credits = db.Column(db.Integer, nullable=False, unique=True)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    popular = db.Column(db.Boolean, default=False)
    description = db.Column(db.String(200))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    def to_dict(self):
        return {
            "credits": self.credits,
            "price": float(self.price),
            "price_per_credit": round(float(self.price) / self.credits, 2),
            "popular": self.popular,
            "description": self.description,
        }
