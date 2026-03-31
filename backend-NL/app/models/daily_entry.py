# backend-NL/app/models/daily_entry.py
from datetime import datetime, date
from app.extensions import db


class DailyEntry(db.Model):
    """Daily business entry model"""

    __tablename__ = "daily_entries"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    entry_date = db.Column(db.Date, nullable=False, default=date.today)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Income
    sales = db.Column(db.Float, nullable=False, default=0)
    other_income = db.Column(db.Float, nullable=False, default=0)
    other_income_source = db.Column(db.String(50))

    # Expenses
    cost_of_goods = db.Column(db.Float, nullable=False, default=0)
    transport = db.Column(db.Float, nullable=False, default=0)
    rent = db.Column(db.Float, nullable=False, default=0)
    wages = db.Column(db.Float, nullable=False, default=0)
    utilities = db.Column(db.Float, nullable=False, default=0)
    ajo = db.Column(db.Float, nullable=False, default=0)
    other_expenses = db.Column(db.Float, nullable=False, default=0)
    personal_expenses = db.Column(db.Float, nullable=False, default=0)

    # Calculated fields
    total_income = db.Column(db.Float, nullable=False, default=0)
    total_business_expenses = db.Column(db.Float, nullable=False, default=0)
    profit = db.Column(db.Float, nullable=False, default=0)
    estimated_tax = db.Column(db.Float, nullable=False, default=0)

    # Additional fields
    notes = db.Column(db.Text)
    location = db.Column(db.String(100))

    # Relationships
    user = db.relationship("User", back_populates="daily_entries")

    # Indexes
    __table_args__ = (
        db.UniqueConstraint("user_id", "entry_date", name="unique_user_date"),
        db.Index("ix_daily_entries_user_id_date", "user_id", "entry_date"),
        db.Index("ix_daily_entries_created_at", "created_at"),
        db.CheckConstraint("sales >= 0", name="check_sales_non_negative"),
        db.CheckConstraint("profit >= -1000000", name="check_profit_range"),
        {"extend_existing": True},
    )

    def calculate_totals(self):
        """Calculate derived fields"""
        self.total_income = self.sales + self.other_income
        self.total_business_expenses = (
            self.cost_of_goods
            + self.transport
            + self.rent
            + self.wages
            + self.utilities
            + self.ajo
            + self.other_expenses
        )
        self.profit = (
            self.total_income - self.total_business_expenses - self.personal_expenses
        )
        self.estimated_tax = max(0, self.profit * 0.1)

    def to_dict(self):
        """Convert model to dictionary"""
        return {
            "id": self.id,
            "date": self.entry_date.isoformat() if self.entry_date else None,
            "sales": self.sales,
            "other_income": self.other_income,
            "other_income_source": self.other_income_source,
            "cost_of_goods": self.cost_of_goods,
            "transport": self.transport,
            "rent": self.rent,
            "wages": self.wages,
            "utilities": self.utilities,
            "ajo": self.ajo,
            "other_expenses": self.other_expenses,
            "personal_expenses": self.personal_expenses,
            "total_income": self.total_income,
            "total_business_expenses": self.total_business_expenses,
            "profit": self.profit,
            "estimated_tax": self.estimated_tax,
            "notes": self.notes,
            "location": self.location,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }