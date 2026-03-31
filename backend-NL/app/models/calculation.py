from app.extensions import db
from datetime import datetime
from sqlalchemy import Index, JSON
from sqlalchemy.orm import validates


class Calculation(db.Model):
    __tablename__ = "calculations"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    calculator_type = db.Column(db.String(20), nullable=False)
    input_data = db.Column(JSON, nullable=False)
    result_data = db.Column(JSON, nullable=False)
    tax_year = db.Column(db.Integer, default=lambda: datetime.utcnow().year)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )
    is_saved = db.Column(db.Boolean, default=True)
    is_comparison = db.Column(db.Boolean, default=False)
    comparison_group = db.Column(db.String(50))

    version = db.Column(db.Integer, default=1)
    device_info = db.Column(JSON)
    ip_address = db.Column(db.String(45))

    user = db.relationship("User", back_populates="calculations")

    __table_args__ = (
        Index("ix_calculations_user_created", "user_id", created_at.desc()),
        Index("ix_calculations_user_type", "user_id", "calculator_type"),
        Index("ix_calculations_user_year", "user_id", "tax_year"),
        Index("ix_calculations_comparison_group", "comparison_group"),
    )

    @validates("tax_year")
    def validate_tax_year(self, key, value):
        current_year = datetime.utcnow().year
        if value < 2000 or value > current_year + 1:
            raise ValueError("Invalid tax year")
        return value
