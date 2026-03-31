# backend-NL/app/schemas/user.py
from marshmallow import Schema, fields, validate, validates, ValidationError
import re


class UserSchema(Schema):
    """User schema for responses"""
    id = fields.Int(dump_only=True)
    email = fields.Email(required=True)
    full_name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    profile_picture = fields.Url(allow_none=True)
    phone = fields.Str(allow_none=True)
    date_of_birth = fields.Date(allow_none=True)
    occupation = fields.Str(allow_none=True)
    state_of_origin = fields.Str(allow_none=True)
    state_of_residence = fields.Str(allow_none=True)
    email_verified = fields.Bool(dump_only=True)
    phone_verified = fields.Bool(dump_only=True)
    created_at = fields.DateTime(dump_only=True)
    last_login = fields.DateTime(dump_only=True)
    credit_balance = fields.Int(dump_only=True)
    badge_count = fields.Int(dump_only=True)


class UserUpdateSchema(Schema):
    """User update schema for requests"""
    full_name = fields.Str(validate=validate.Length(min=1, max=100), allow_none=True)
    phone = fields.Str(allow_none=True)
    date_of_birth = fields.Date(allow_none=True)
    occupation = fields.Str(allow_none=True)
    state_of_origin = fields.Str(allow_none=True)
    state_of_residence = fields.Str(allow_none=True)
    
    @validates('phone')
    def validate_phone(self, value):
        """Validate Nigerian phone numbers"""
        if value:
            # Remove any non-digit characters
            cleaned = re.sub(r'\D', '', value)
            if len(cleaned) < 10 or len(cleaned) > 11:
                raise ValidationError("Phone number must be 10-11 digits")
            if not cleaned.startswith(('0', '234', '7', '8', '9')):
                raise ValidationError("Invalid Nigerian phone number format")
            return cleaned
        return value


class UserPublicSchema(Schema):
    """Public user info for social features"""
    id = fields.Int()
    full_name = fields.Str()
    profile_picture = fields.Url(allow_none=True)
    badge_count = fields.Int()