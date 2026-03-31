# backend/app/routes/nrs.py
from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.calculation import Calculation
from app.models.credit import CreditBalance
from app.models.user import User
from app.services.nrs_service import (
    generate_nrs_form,
    generate_pit_form,
    generate_cit_form,
)
from app.utils.rate_limit import nrs_limits

bp = Blueprint("nrs", __name__, url_prefix="/api/nrs")


@bp.route("/form/prefill", methods=["POST"])
@jwt_required()
@limiter.limit(nrs_limits["prefill"])
def prefill_nrs_form():
    """Generate NRS form prefilled with calculation data"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        calculation_id = data.get("calculation_id")
        form_type = data.get("form_type", "pit")  # pit, cit

        if not calculation_id:
            return jsonify({"error": "Calculation ID required"}), 400

        # Check credit balance
        credit_cost = current_app.config["CREDIT_COSTS"]["form_prefill"]
        credit = CreditBalance.query.filter_by(user_id=user_id).first()

        if not credit or credit.balance < credit_cost:
            return (
                jsonify({"error": f"Need {credit_cost} credits for form prefill"}),
                400,
            )

        # Get calculation
        calc = Calculation.query.filter_by(id=calculation_id, user_id=user_id).first()
        if not calc:
            return jsonify({"error": "Calculation not found"}), 404

        # Get user
        user = User.query.get(user_id)

        # Generate form based on type
        if form_type == "pit":
            form_html = generate_pit_form(calc, user)
        elif form_type == "cit":
            form_html = generate_cit_form(calc, user)
        else:
            form_html = generate_nrs_form(calc, user, form_type)

        # Deduct credits
        credit.balance -= credit_cost
        db.session.commit()

        return (
            jsonify(
                {
                    "success": True,
                    "form_html": form_html,
                    "form_data": {
                        "calculation_id": calc.id,
                        "form_type": form_type,
                        "generated_at": datetime.utcnow().isoformat(),
                    },
                    "new_balance": credit.balance,
                }
            ),
            200,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"NRS form generation error: {str(e)}")
        return jsonify({"error": "Failed to generate form"}), 500


@bp.route("/deadlines", methods=["GET"])
@limiter.limit(nrs_limits["deadlines"])
def get_deadlines():
    """Get NRS filing deadlines"""
    current_year = datetime.utcnow().year

    deadlines = [
        {
            "item": "Personal Income Tax – Annual Returns",
            "deadline": f"March 31st, {current_year}",
            "penalty": "₦25,000 – ₦50,000",
            "note": "For employed & self-employed individuals",
        },
        {
            "item": "PAYE Remittance",
            "deadline": "10th of following month",
            "penalty": "10% + interest at CBN rate",
            "note": "Employers must remit monthly",
        },
        {
            "item": "VAT – Monthly Returns",
            "deadline": "21st of following month",
            "penalty": "₦50,000 + 5% per month",
            "note": "For businesses registered for VAT",
        },
        {
            "item": "Companies Income Tax – Annual",
            "deadline": f"6 months after year-end (usually Sept 30th, {current_year})",
            "penalty": "₦100,000 + 10% of tax due",
            "note": "For all registered companies",
        },
    ]

    return jsonify({"success": True, "deadlines": deadlines, "year": current_year}), 200


@bp.route("/rates", methods=["GET"])
@limiter.limit(nrs_limits["rates"])
def get_tax_rates():
    """Get current NTA 2025 tax rates"""
    rates = {
        "pit_bands": [
            {"from": 0, "to": 800000, "rate": 0},
            {"from": 800001, "to": 3000000, "rate": 15},
            {"from": 3000001, "to": 12000000, "rate": 18},
            {"from": 12000001, "to": 25000000, "rate": 21},
            {"from": 25000001, "to": 50000000, "rate": 23},
            {"from": 50000001, "to": None, "rate": 25},
        ],
        "cit_rates": {"small": 0, "large": 30, "development_levy": 4},
        "vat_rate": 7.5,
        "wht_rates": {
            "contract": 5,
            "rent": 10,
            "interest": 10,
            "dividend": 10,
            "royalty": 10,
            "professional": 5,
        },
        "rent_relief_max": 500000,
        "minimum_wage_annual": 840000,
    }

    return (
        jsonify({"success": True, "rates": rates, "year": 2025, "act": "NTA 2025"}),
        200,
    )
