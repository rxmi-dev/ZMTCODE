# backend/app/models/token.py
from app.extensions import db
from datetime import datetime
from sqlalchemy import Index


class TokenBlacklist(db.Model):
    __tablename__ = "token_blacklist"

    id = db.Column(db.Integer, primary_key=True)
    token_hash = db.Column(db.String(64), unique=True, nullable=False)
    jti = db.Column(db.String(36), unique=True, nullable=False)
    token_type = db.Column(db.String(10), nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    blacklisted_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("ix_token_blacklist_jti_expires", "jti", "expires_at"),
        Index("ix_token_blacklist_cleanup", "expires_at", "blacklisted_at"),
        Index("ix_token_blacklist_expires_at", "expires_at"),
        Index("ix_token_blacklist_token_type", "token_type"),
    )

    @classmethod
    def clean_expired(cls):
        """Remove expired tokens from blacklist"""
        now = datetime.utcnow()
        return cls.query.filter(cls.expires_at < now).delete()

    def __repr__(self):
        return f"<TokenBlacklist {self.jti[:10]}...>"
