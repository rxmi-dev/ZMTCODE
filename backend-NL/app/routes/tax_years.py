# backend/app/routes/tax_years.py
from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.tax_year import TaxYear
from app.models.calculation import Calculation
from app.models.credit import CreditBalance
from app.utils.rate_limit import tax_year_limits

bp = Blueprint("tax_years", __name__, url_prefix="/api/tax-years")


@bp.route("/", methods=["GET"])
@jwt_required()
@limiter.limit(tax_year_limits["list"])
def get_tax_years():
    """Get all tax years for the current user"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Get all tax years for this user
        tax_years = (
            TaxYear.query.filter_by(user_id=user_id).order_by(TaxYear.year.desc()).all()
        )

        return (
            jsonify({"success": True, "years": [year.to_dict() for year in tax_years]}),
            200,
        )

    except Exception as e:
        current_app.logger.error(f"Tax years error: {str(e)}")
        return jsonify({"error": "Failed to fetch tax years"}), 500


@bp.route("/<int:year>", methods=["GET"])
@jwt_required()
@limiter.limit(tax_year_limits["detail"])
def get_year_details(year):
    """Get detailed data for a specific year"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Check if user has access to this year
        tax_year = TaxYear.query.filter_by(user_id=user_id, year=year).first()

        if not tax_year:
            return jsonify({"error": "Year not found"}), 404

        # Get all calculations from this year
        calculations = (
            Calculation.query.filter(
                Calculation.user_id == user_id,
                Calculation.tax_year == year,
                Calculation.is_saved == True,
            )
            .order_by(Calculation.created_at.desc())
            .all()
        )

        return (
            jsonify(
                {
                    "success": True,
                    "year": tax_year.to_dict(),
                    "calculations": [calc.to_dict() for calc in calculations],
                }
            ),
            200,
        )

    except Exception as e:
        current_app.logger.error(f"Year details error: {str(e)}")
        return jsonify({"error": "Failed to fetch year details"}), 500


@bp.route("/unlock", methods=["POST"])
@jwt_required()
@limiter.limit(tax_year_limits["unlock"])
def unlock_year():
    """Unlock a tax year with atomic credit deduction"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json() or {}
        year = data.get("year")

        if not year:
            return jsonify({"error": "Year is required"}), 400

        # Check if already unlocked
        existing = TaxYear.query.filter_by(user_id=user_id, year=year).first()
        if existing:
            return (
                jsonify(
                    {
                        "success": True,
                        "message": "Year already unlocked",
                        "year": existing.to_dict(),
                    }
                ),
                200,
            )

        # Atomic credit deduction
        credit_cost = current_app.config["CREDIT_COSTS"]["unlock_year"]

        success, result = CreditBalance.atomic_deduct(
            user_id=user_id,
            amount=credit_cost,
            description=f"Unlocked tax year {year}",
            transaction_type="spend",
        )

        if not success:
            return jsonify({"error": result}), 400

        # Get calculations for this year to pre-fill data
        calculations = Calculation.query.filter(
            Calculation.user_id == user_id,
            Calculation.tax_year == year,
            Calculation.is_saved == True,
        ).all()

        # Calculate totals
        total_income = 0
        total_tax_paid = 0

        for calc in calculations:
            if calc.calculator_type == "pit":
                total_income += calc.result_data.get("total_income", 0)
                total_tax_paid += calc.result_data.get("tax_payable", 0)
            elif calc.calculator_type == "cit":
                total_income += calc.result_data.get("assessable_profit", 0)
                total_tax_paid += calc.result_data.get("total_tax_payable", 0)

        effective_rate = (
            (total_tax_paid / total_income * 100) if total_income > 0 else 0
        )

        # Create tax year record
        tax_year = TaxYear(
            user_id=user_id,
            year=year,
            total_income=total_income,
            total_tax_paid=total_tax_paid,
            effective_rate=effective_rate,
        )
        db.session.add(tax_year)
        db.session.commit()

        return (
            jsonify(
                {
                    "success": True,
                    "message": f"Year {year} unlocked successfully",
                    "year": tax_year.to_dict(),
                    "new_balance": result,
                }
            ),
            200,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Unlock year error: {str(e)}")
        return jsonify({"error": "Failed to unlock year"}), 500


@bp.route("/calculate", methods=["POST"])
@jwt_required()
@limiter.limit(tax_year_limits["calculate"])
def calculate_year_data():
    """Calculate or update year data based on saved calculations"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json() or {}
        year = data.get("year")

        if not year:
            return jsonify({"error": "Year is required"}), 400

        # Get all calculations for this year
        calculations = Calculation.query.filter(
            Calculation.user_id == user_id,
            Calculation.tax_year == year,
            Calculation.is_saved == True,
        ).all()

        total_income = 0
        total_tax_paid = 0

        for calc in calculations:
            if calc.calculator_type == "pit":
                total_income += calc.result_data.get("total_income", 0)
                total_tax_paid += calc.result_data.get("tax_payable", 0)
            elif calc.calculator_type == "cit":
                total_income += calc.result_data.get("assessable_profit", 0)
                total_tax_paid += calc.result_data.get("total_tax_payable", 0)

        effective_rate = (
            (total_tax_paid / total_income * 100) if total_income > 0 else 0
        )

        # Find or create tax year record
        tax_year = TaxYear.query.filter_by(user_id=user_id, year=year).first()

        if tax_year:
            tax_year.total_income = total_income
            tax_year.total_tax_paid = total_tax_paid
            tax_year.effective_rate = effective_rate
            tax_year.updated_at = datetime.utcnow()
        else:
            tax_year = TaxYear(
                user_id=user_id,
                year=year,
                total_income=total_income,
                total_tax_paid=total_tax_paid,
                effective_rate=effective_rate,
            )
            db.session.add(tax_year)

        db.session.commit()

        return (
            jsonify(
                {
                    "success": True,
                    "year": tax_year.to_dict(),
                    "calculations_count": len(calculations),
                }
            ),
            200,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Calculate year error: {str(e)}")
        return jsonify({"error": "Failed to calculate year data"}), 500
