from app.extensions import db
from datetime import datetime
from sqlalchemy import Index


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    google_id = db.Column(db.String(100), unique=True, nullable=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    full_name = db.Column(db.String(100), nullable=False)
    profile_picture = db.Column(db.String(500), nullable=True)

    phone = db.Column(db.String(15), nullable=True)
    phone_verified = db.Column(db.Boolean, default=False)
    email_verified = db.Column(db.Boolean, default=True)

    date_of_birth = db.Column(db.Date, nullable=True)
    occupation = db.Column(db.String(100), nullable=True)
    state_of_origin = db.Column(db.String(50), nullable=True)
    state_of_residence = db.Column(db.String(50), nullable=True)

    fingerprint_hash = db.Column(db.String(64), nullable=True)
    last_login = db.Column(db.DateTime, nullable=True)
    last_ip = db.Column(db.String(45), nullable=True)
    login_count = db.Column(db.Integer, default=0)

    is_active = db.Column(db.Boolean, default=True)
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )
    deleted_at = db.Column(db.DateTime, nullable=True)

    # ----- RELATIONSHIPS (all using back_populates) -----
    credit_balance = db.relationship(
        "CreditBalance",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    credit_transactions = db.relationship(
        "CreditTransaction",
        back_populates="user",
        lazy="dynamic",
        cascade="all, delete-orphan",
    )
    badges = db.relationship(
        "Badge", back_populates="user", lazy="dynamic", cascade="all, delete-orphan"
    )
    daily_entries = db.relationship(
        "DailyEntry",
        back_populates="user",
        lazy="dynamic",
        cascade="all, delete-orphan",
    )
    calculations = db.relationship(
        "Calculation",
        back_populates="user",
        lazy="dynamic",
        cascade="all, delete-orphan",
    )
    tax_years = db.relationship(
        "TaxYear", back_populates="user", lazy="dynamic", cascade="all, delete-orphan"
    )
    optimization_tips = db.relationship(
        "OptimizationTip",
        back_populates="user",
        lazy="dynamic",
        cascade="all, delete-orphan",
    )
    events = db.relationship(
        "UserEvent", back_populates="user", lazy="dynamic", cascade="all, delete-orphan"
    )
    feature_usage = db.relationship(
        "FeatureUsage",
        back_populates="user",
        lazy="dynamic",
        cascade="all, delete-orphan",
    )
    payments = db.relationship(
        "Payment", back_populates="user", lazy="dynamic", cascade="all, delete-orphan"
    )
    payment_transactions = db.relationship(
        "PaymentTransaction",
        back_populates="user",
        lazy="dynamic",
        cascade="all, delete-orphan",
    )
    referrals_made = db.relationship(
        "Referral",
        foreign_keys="Referral.referrer_id",
        back_populates="referrer",
        lazy="dynamic",
    )
    referrals_received = db.relationship(
        "Referral",
        foreign_keys="Referral.referred_id",
        back_populates="referred",
        lazy="dynamic",
    )

    __table_args__ = (
        Index("ix_users_email_created_at", "email", "created_at"),
        Index("ix_users_last_login", "last_login"),
        Index("ix_users_is_active", "is_active"),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "full_name": self.full_name,
            "profile_picture": self.profile_picture,
            "phone": self.phone,
            "date_of_birth": (
                self.date_of_birth.isoformat() if self.date_of_birth else None
            ),
            "occupation": self.occupation,
            "state_of_origin": self.state_of_origin,
            "state_of_residence": self.state_of_residence,
            "email_verified": self.email_verified,
            "phone_verified": self.phone_verified,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "last_login": self.last_login.isoformat() if self.last_login else None,
            "login_count": self.login_count,
            "is_active": self.is_active,
            "credit_balance": self.credit_balance.balance if self.credit_balance else 0,
        }

    def __repr__(self):
        return f"<User {self.email}>"
