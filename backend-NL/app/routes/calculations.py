# backend/app/routes/calculations.py
from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
import uuid
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.calculation import Calculation
from app.models.credit import CreditBalance
from app.schemas.calculation import CalculationSaveSchema, CalculationCompareSchema
from app.utils.validation import validate_json
from app.utils.errors import ResourceNotFound, CreditError
from app.utils.rate_limit import calculation_limits

bp = Blueprint("calculations", __name__, url_prefix="/api/calculations")


@bp.route("/", methods=["GET"])
@jwt_required()
@limiter.limit(calculation_limits["list"])
def get_calculations():
    """Get all saved calculations for the current user"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Use pagination for large result sets
        page = request.args.get("page", 1, type=int)
        per_page = min(request.args.get("per_page", 20, type=int), 100)

        pagination = (
            Calculation.query.filter_by(user_id=user_id, is_saved=True)
            .order_by(Calculation.created_at.desc())
            .paginate(page=page, per_page=per_page, error_out=False)
        )

        calcs = pagination.items

        return (
            jsonify(
                {
                    "success": True,
                    "calculations": [c.to_dict() for c in calcs],
                    "pagination": {
                        "page": page,
                        "per_page": per_page,
                        "total": pagination.total,
                        "pages": pagination.pages,
                    },
                }
            ),
            200,
        )

    except Exception as e:
        current_app.logger.error(f"Error fetching calculations: {str(e)}")
        return jsonify({"error": "Failed to fetch calculations"}), 500


@bp.route("/save", methods=["POST"])
@jwt_required()
@limiter.limit(calculation_limits["save"])
@validate_json(CalculationSaveSchema)
def save_calculation():
    """Save a calculation with atomic credit deduction"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()

        # Get credit cost from config
        calculator_type = data.get("calculator_type", "")

        credit_cost = current_app.config["CREDIT_COSTS"].get(
            f"{calculator_type}_save", 3
        )

        # Atomic credit deduction
        description = f"Saved {calculator_type} calculation"
        success, result = CreditBalance.atomic_deduct(
            user_id=user_id,
            amount=credit_cost,
            description=description,
            transaction_type="spend",
        )

        if not success:
            return jsonify({"error": result}), 400  # result is error message

        # Create calculation
        calc = Calculation(
            user_id=user_id,
            calculator_type=calculator_type,
            input_data=data["input_data"],
            result_data=data["result_data"],
            tax_year=data.get("tax_year", datetime.utcnow().year),
            ip_address=request.remote_addr,
            device_info=request.headers.get("User-Agent"),
        )
        db.session.add(calc)
        db.session.commit()

        # Get updated balance
        credit = CreditBalance.query.filter_by(user_id=user_id).first()
        new_balance = credit.balance if credit else 0

        # Return success with message about benefits for daily entries
        message = None
        if calculator_type == "daily":
            message = "✅ Daily entry saved! This data will be used in your annual PIT/CIT calculations."

        return (
            jsonify(
                {
                    "success": True,
                    "calculation_id": calc.id,
                    "new_balance": new_balance,
                    "message": message,
                }
            ),
            201,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error saving calculation: {str(e)}")
        return jsonify({"error": "Failed to save calculation"}), 500


@bp.route("/<int:calc_id>", methods=["DELETE"])
@jwt_required()
@limiter.limit(calculation_limits["delete"])
def delete_calculation(calc_id):
    """Delete a saved calculation"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        calc = Calculation.query.filter_by(id=calc_id, user_id=user_id).first()
        if not calc:
            return jsonify({"error": "Calculation not found"}), 404

        db.session.delete(calc)
        db.session.commit()

        return jsonify({"success": True}), 200

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error deleting calculation: {str(e)}")
        return jsonify({"error": "Failed to delete calculation"}), 500


@bp.route("/compare", methods=["POST"])
@jwt_required()
@limiter.limit(calculation_limits["compare"])
@validate_json(CalculationCompareSchema)
def create_comparison():
    """Create a comparison between two scenarios"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        scenarios = data.get("scenarios", [])
        calculator_type = data.get("calculator_type", "pit")

        if len(scenarios) != 2:
            return jsonify({"error": "Need exactly 2 scenarios"}), 400

        # Atomic credit deduction for comparison
        from flask import current_app

        credit_cost = current_app.config["CREDIT_COSTS"]["comparison"]

        success, result = CreditBalance.atomic_deduct(
            user_id=user_id,
            amount=credit_cost,
            description=f"Comparison for {calculator_type}",
            transaction_type="spend",
        )

        if not success:
            return jsonify({"error": result}), 400

        # Import calculation functions
        from app.services.tax_calculations import calculate_pit, calculate_cit

        group_id = str(uuid.uuid4())
        results = []

        for i, scenario in enumerate(scenarios):
            if calculator_type == "pit":
                result = calculate_pit(scenario)
            elif calculator_type == "cit":
                result = calculate_cit(scenario)
            else:
                continue

            if not result["success"]:
                return jsonify({"error": f"Scenario {i+1} calculation failed"}), 400

            calc = Calculation(
                user_id=user_id,
                calculator_type=calculator_type,
                input_data=scenario,
                result_data=result["data"],
                is_comparison=True,
                comparison_group=group_id,
            )
            db.session.add(calc)
            results.append({"id": calc.id, "input": scenario, "result": result["data"]})

        db.session.commit()

        # Get updated balance
        credit = CreditBalance.query.filter_by(user_id=user_id).first()
        new_balance = credit.balance if credit else 0

        return (
            jsonify(
                {
                    "success": True,
                    "comparison_group": group_id,
                    "calculations": results,
                    "new_balance": new_balance,
                }
            ),
            201,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error creating comparison: {str(e)}")
        return jsonify({"error": "Failed to create comparison"}), 500


@bp.route("/<int:calc_id>", methods=["GET"])
@jwt_required()
@limiter.limit(calculation_limits["get_one"])
def get_calculation(calc_id):
    """Get a single calculation by ID"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        calc = Calculation.query.filter_by(id=calc_id, user_id=user_id).first()
        if not calc:
            return jsonify({"error": "Calculation not found"}), 404

        return jsonify({"success": True, "calculation": calc.to_dict()}), 200

    except Exception as e:
        current_app.logger.error(f"Error fetching calculation: {str(e)}")
        return jsonify({"error": "Failed to fetch calculation"}), 500
