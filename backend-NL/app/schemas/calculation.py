# backend/app/schemas/calculation.py
from marshmallow import Schema, fields, validate, validates, ValidationError, pre_load
from datetime import datetime


class CalculationSchema(Schema):
    """Calculation schema for responses"""

    id = fields.Int(dump_only=True)
    calculator_type = fields.Str(
        required=True,
        validate=validate.OneOf(["pit", "cit", "vat", "wht", "rent", "daily"]),
    )
    input_data = fields.Dict(required=True)
    result_data = fields.Dict(required=True)
    tax_year = fields.Int(required=True)
    created_at = fields.DateTime(dump_only=True)
    is_saved = fields.Bool(dump_only=True)
    is_comparison = fields.Bool(dump_only=True)
    comparison_group = fields.Str(allow_none=True)


class CalculationSaveSchema(Schema):
    """Schema for saving calculations"""

    calculator_type = fields.Str(
        required=True,
        validate=validate.OneOf(["pit", "cit", "vat", "wht", "rent", "daily"]),
    )
    input_data = fields.Dict(required=True)
    result_data = fields.Dict(required=True)
    tax_year = fields.Int(load_default=lambda: datetime.utcnow().year)

    @validates("tax_year")
    def validate_tax_year(self, value):
        """Validate tax year is reasonable"""
        current_year = datetime.utcnow().year
        if value < 2000 or value > current_year + 1:
            raise ValidationError(f"Invalid tax year: {value}")
        return value


class CalculationCompareSchema(Schema):
    """Schema for comparison requests"""

    scenarios = fields.List(
        fields.Dict(), required=True, validate=validate.Length(equal=2)
    )
    calculator_type = fields.Str(
        load_default="pit", validate=validate.OneOf(["pit", "cit"])
    )


class PITInputSchema(Schema):
    """PIT calculator input validation"""

    employment_salary = fields.Float(load_default=0, validate=validate.Range(min=0))
    employment_basic = fields.Float(load_default=0, validate=validate.Range(min=0))
    employment_housing = fields.Float(load_default=0, validate=validate.Range(min=0))
    employment_transport = fields.Float(load_default=0, validate=validate.Range(min=0))
    employment_bonus = fields.Float(load_default=0, validate=validate.Range(min=0))
    business_profit = fields.Float(load_default=0, validate=validate.Range(min=0))
    pension_income = fields.Float(load_default=0, validate=validate.Range(min=0))
    rental_income = fields.Float(load_default=0, validate=validate.Range(min=0))
    dividend_income = fields.Float(load_default=0, validate=validate.Range(min=0))
    interest_income = fields.Float(load_default=0, validate=validate.Range(min=0))
    other_income_amount = fields.Float(load_default=0, validate=validate.Range(min=0))
    pension_rsa = fields.Float(load_default=0, validate=validate.Range(min=0))
    nhis = fields.Float(load_default=0, validate=validate.Range(min=0))
    nhf = fields.Float(load_default=0, validate=validate.Range(min=0))
    rent_paid = fields.Float(load_default=0, validate=validate.Range(min=0))
    paye_deducted = fields.Float(load_default=0, validate=validate.Range(min=0))
    wht_credits = fields.Float(load_default=0, validate=validate.Range(min=0))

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


class CITInputSchema(Schema):
    """CIT calculator input validation"""

    business_name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    business_type = fields.Str(load_default="trading")
    turnover = fields.Float(required=True, validate=validate.Range(min=0))
    total_assets = fields.Float(load_default=0, validate=validate.Range(min=0))
    trading_profit = fields.Float(load_default=0, validate=validate.Range(min=0))
    rental_income = fields.Float(load_default=0, validate=validate.Range(min=0))
    operating_expenses = fields.Float(load_default=0, validate=validate.Range(min=0))
    interest_expense = fields.Float(load_default=0, validate=validate.Range(min=0))
    industrial_building = fields.Float(load_default=0, validate=validate.Range(min=0))
    plant_machinery = fields.Float(load_default=0, validate=validate.Range(min=0))
    furniture_fittings = fields.Float(load_default=0, validate=validate.Range(min=0))
    motor_vehicle = fields.Float(load_default=0, validate=validate.Range(min=0))
    losses_brought_forward = fields.Float(
        load_default=0, validate=validate.Range(min=0)
    )
    wht_credits = fields.Float(load_default=0, validate=validate.Range(min=0))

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
