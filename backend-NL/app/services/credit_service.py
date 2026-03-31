from app.models.credit import CreditBalance, CreditTransaction
from app.extensions import db
from sqlalchemy import func
import uuid


def get_credit_balance(user_id):
    """Get current credit balance for user"""
    balance = CreditBalance.query.filter_by(user_id=user_id).first()
    return balance.balance if balance else 0


def deduct_credits(user_id, amount, description=None):
    """Deduct credits from user balance atomically"""
    try:
        # Get balance with row lock
        balance = (
            CreditBalance.query.filter_by(user_id=user_id).with_for_update().first()
        )

        if not balance or balance.balance < amount:
            return False, "Insufficient credits"

        # Update balance
        balance.balance -= amount
        balance.version_id += 1

        # Create transaction record
        transaction = CreditTransaction(
            user_id=user_id,
            amount=-amount,
            transaction_type="deduction",
            description=description or f"Deducted {amount} credits",
            reference=f"DED_{uuid.uuid4().hex[:12].upper()}",
        )

        db.session.add(transaction)
        db.session.commit()

        return True, "Credits deducted successfully"
    except Exception as e:
        db.session.rollback()
        return False, str(e)


def add_credits(user_id, amount, description=None):
    """Add credits to user balance"""
    try:
        balance = (
            CreditBalance.query.filter_by(user_id=user_id).with_for_update().first()
        )

        if not balance:
            # Create new balance record
            balance = CreditBalance(user_id=user_id, balance=amount, version_id=1)
            db.session.add(balance)
        else:
            # Update existing balance
            balance.balance += amount
            balance.version_id += 1

        # Create transaction record
        transaction = CreditTransaction(
            user_id=user_id,
            amount=amount,
            transaction_type="addition",
            description=description or f"Added {amount} credits",
            reference=f"ADD_{uuid.uuid4().hex[:12].upper()}",
        )

        db.session.add(transaction)
        db.session.commit()

        return True, "Credits added successfully"
    except Exception as e:
        db.session.rollback()
        return False, str(e)


def get_credit_history(user_id, limit=50):
    """Get credit transaction history for user"""
    transactions = (
        CreditTransaction.query.filter_by(user_id=user_id)
        .order_by(CreditTransaction.created_at.desc())
        .limit(limit)
        .all()
    )

    return [
        {
            "id": t.id,
            "amount": t.amount,
            "type": t.transaction_type,
            "description": t.description,
            "reference": t.reference,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t in transactions
    ]
