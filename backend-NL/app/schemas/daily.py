# backend/app/schemas/daily.py
from marshmallow import Schema, fields, validate, validates, ValidationError, pre_load
from datetime import date


class DailyEntrySchema(Schema):
    """Daily entry schema for save requests"""
    date = fields.Date(load_default=date.today)
    sales = fields.Float(load_default=0, validate=validate.Range(min=0))
    other_income = fields.Float(load_default=0, validate=validate.Range(min=0))
    other_income_source = fields.Str(allow_none=True)
    cost_of_goods = fields.Float(load_default=0, validate=validate.Range(min=0))
    transport = fields.Float(load_default=0, validate=validate.Range(min=0))
    rent = fields.Float(load_default=0, validate=validate.Range(min=0))
    wages = fields.Float(load_default=0, validate=validate.Range(min=0))
    utilities = fields.Float(load_default=0, validate=validate.Range(min=0))
    ajo = fields.Float(load_default=0, validate=validate.Range(min=0))
    other_expenses = fields.Float(load_default=0, validate=validate.Range(min=0))
    personal_expenses = fields.Float(load_default=0, validate=validate.Range(min=0))
    notes = fields.Str(allow_none=True)
    location = fields.Str(allow_none=True)
    review_only = fields.Bool(load_default=False)

    @validates("date")
    def validate_date(self, value):
        """Validate date is not in future"""
        if value > date.today():
            raise ValidationError("Date cannot be in the future")
        return value

    @pre_load
    def strip_commas(self, data, **kwargs):
        """Remove commas from string numbers"""
        if isinstance(data, dict):
            for key, value in data.items():
                if isinstance(value, str) and "," in value:
                    try:
                        data[key] = float(value.replace(",", ""))
                    except ValueError:
                        pass
        return data


class DailyEntryUpdateSchema(Schema):
    """Daily entry update schema"""

    sales = fields.Float(validate=validate.Range(min=0))
    other_income = fields.Float(validate=validate.Range(min=0))
    other_income_source = fields.Str(allow_none=True)
    cost_of_goods = fields.Float(validate=validate.Range(min=0))
    transport = fields.Float(validate=validate.Range(min=0))
    rent = fields.Float(validate=validate.Range(min=0))
    wages = fields.Float(validate=validate.Range(min=0))
    utilities = fields.Float(validate=validate.Range(min=0))
    ajo = fields.Float(validate=validate.Range(min=0))
    other_expenses = fields.Float(validate=validate.Range(min=0))
    personal_expenses = fields.Float(validate=validate.Range(min=0))
    notes = fields.Str(allow_none=True)
    location = fields.Str(allow_none=True)


class DailyEntryBulkSchema(Schema):
    """Bulk daily entry import schema"""

    entries = fields.List(fields.Nested(DailyEntrySchema), required=True)

    @validates("entries")
    def validate_entries(self, value):
        if len(value) > 100:
            raise ValidationError("Maximum 100 entries per bulk upload")
        return value
