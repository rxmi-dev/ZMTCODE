# backend/app/schemas/credit.py
from marshmallow import Schema, fields, validate, validates, ValidationError


class CreditPurchaseSchema(Schema):
    """Credit purchase schema"""

    credits = fields.Int(required=True)
    payment_method = fields.Str(
        load_default="paystack", validate=validate.OneOf(["paystack", "flutterwave"])
    )

    @validates("credits")
    def validate_credits(self, value):
        """Validate credit pack exists"""
        from flask import current_app

        credit_packs = current_app.config.get("CREDIT_PACKS", {})
        if value not in credit_packs:
            raise ValidationError(
                f"Invalid credit pack. Available: {list(credit_packs.keys())}"
            )
        return value


class CreditHistorySchema(Schema):
    """Credit history response schema"""

    date = fields.DateTime()
    description = fields.Str()
    amount = fields.Int()
    type = fields.Str()
    price = fields.Float(allow_none=True)
    reference = fields.Str()


class CreditBalanceSchema(Schema):
    """Credit balance response schema"""

    balance = fields.Int()
    updated_at = fields.DateTime()
