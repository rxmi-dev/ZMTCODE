from app.extensions import db
from datetime import datetime


class Referral(db.Model):
    __tablename__ = "referrals"

    id = db.Column(db.Integer, primary_key=True)
    referrer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    referred_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    referral_code = db.Column(db.String(20), unique=True, nullable=False)
    used = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    used_at = db.Column(db.DateTime, nullable=True)

    referrer = db.relationship(
        "User", foreign_keys=[referrer_id], back_populates="referrals_made"
    )
    referred = db.relationship(
        "User", foreign_keys=[referred_id], back_populates="referrals_received"
    )
