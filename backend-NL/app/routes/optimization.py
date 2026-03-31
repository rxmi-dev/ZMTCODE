# backend/app/routes/optimization.py
from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.optimization import OptimizationTip
from app.models.credit import CreditBalance
from app.models.calculation import Calculation
from app.models.user import User
from app.utils.rate_limit import optimization_limits
import uuid
import random

bp = Blueprint("optimization", __name__, url_prefix="/api/optimization-tips")


@bp.route("/", methods=["GET"])
@jwt_required()
@limiter.limit(optimization_limits["get"])
def get_optimization_tips():
    """Get personalized tax optimization tips with atomic credit deduction"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Check credit balance and deduct atomically
        credit_cost = current_app.config["CREDIT_COSTS"]["optimization"]

        success, result = CreditBalance.atomic_deduct(
            user_id=user_id,
            amount=credit_cost,
            description="Tax optimization tips",
            transaction_type="spend",
        )

        if not success:
            return jsonify({"error": result}), 400

        # Get user's calculations to personalize tips
        calculations = (
            Calculation.query.filter_by(user_id=user_id)
            .order_by(Calculation.created_at.desc())
            .limit(20)
            .all()
        )

        # Get user for profile info
        user = User.query.get(user_id)

        tips = []

        # Analyze user's data to generate personalized tips
        has_rent = False
        has_pension = False
        has_business = False
        has_nhis = False
        has_nhf = False
        total_income = 0

        for calc in calculations:
            if calc.calculator_type == "pit":
                input_data = calc.input_data or {}
                if (
                    input_data.get("rent_paid")
                    and float(str(input_data.get("rent_paid", "0")).replace(",", ""))
                    > 0
                ):
                    has_rent = True
                if (
                    input_data.get("pension_rsa")
                    and float(str(input_data.get("pension_rsa", "0")).replace(",", ""))
                    > 0
                ):
                    has_pension = True
                if (
                    input_data.get("nhis")
                    and float(str(input_data.get("nhis", "0")).replace(",", "")) > 0
                ):
                    has_nhis = True
                if (
                    input_data.get("nhf")
                    and float(str(input_data.get("nhf", "0")).replace(",", "")) > 0
                ):
                    has_nhf = True
                total_income += (
                    calc.result_data.get("total_income", 0) if calc.result_data else 0
                )
            elif calc.calculator_type == "cit":
                has_business = True

        # Generate relevant tips based on user data
        if not has_rent and total_income > 0:
            tips.append(
                {
                    "type": "rent_relief",
                    "title": "Claim Rent Relief",
                    "description": "You can deduct up to ₦500,000 of your rent from taxable income. This could save you up to ₦125,000 in tax. Under NTA 2025 Section 34(2), rent relief is 20% of rent paid, capped at ₦500,000.",
                    "potential_savings": 125000,
                    "action": "Add rent paid to your profile",
                    "nta_reference": "NTA 2025 Section 34(2)",
                    "priority": 1,
                }
            )

        if not has_pension and total_income > 0:
            potential = min(total_income * 0.08, 2000000) * 0.2
            tips.append(
                {
                    "type": "pension",
                    "title": "Maximize Pension Contributions",
                    "description": "RSA pension contributions are tax-deductible up to 8% of your qualifying income (Basic + Housing + Transport). This reduces your taxable income dollar-for-dollar.",
                    "potential_savings": potential,
                    "action": "Set up or increase RSA contributions",
                    "nta_reference": "NTA 2025 Section 35(1)",
                    "priority": 2,
                }
            )

        if has_business:
            tips.append(
                {
                    "type": "business_expenses",
                    "title": "Track All Business Expenses",
                    "description": "Many business owners miss deductible expenses like transport, utilities, and office supplies. Track daily to maximize deductions. Keep receipts for 6 years as required by NTA 2025.",
                    "potential_savings": 50000,
                    "action": "Use daily tracking feature",
                    "nta_reference": "NTA 2025 Section 40",
                    "priority": 2,
                }
            )

        if not has_nhis and total_income > 0:
            tips.append(
                {
                    "type": "nhis",
                    "title": "NHIS Contributions",
                    "description": "NHIS premiums up to 5% of your basic salary are tax-deductible. Check if you're maximizing this benefit. Contributions must be to a registered health insurance scheme.",
                    "potential_savings": 30000,
                    "action": "Review your NHIS contributions",
                    "nta_reference": "NTA 2025 Section 36",
                    "priority": 3,
                }
            )

        if not has_nhf and total_income > 0:
            tips.append(
                {
                    "type": "nhf",
                    "title": "NHF Contributions",
                    "description": "NHF contributions up to 2.5% of your basic salary are tax-deductible. This is often overlooked by employees.",
                    "potential_savings": 15000,
                    "action": "Check your NHF deductions",
                    "nta_reference": "NTA 2025 Section 37",
                    "priority": 3,
                }
            )

        # Always include general tips
        general_tips = [
            {
                "type": "filing",
                "title": "File Early",
                "description": "Filing your taxes early helps you plan and avoid last-minute stress. The deadline for PIT is March 31st. Late filing attracts penalties of ₦25,000 - ₦50,000.",
                "potential_savings": 0,
                "action": "Start preparing your documents now",
                "nta_reference": "NTA 2025 Section 55",
                "priority": 4,
            },
            {
                "type": "documentation",
                "title": "Keep Records for 6 Years",
                "description": "NTA 2025 requires you to keep all tax documents for 6 years. This includes payslips, receipts, and WHT certificates.",
                "potential_savings": 0,
                "action": "Organize your documents",
                "nta_reference": "NTA 2025 Section 70",
                "priority": 4,
            },
            {
                "type": "wht",
                "title": "Track Your WHT Credits",
                "description": "If customers deduct WHT from your payments, you can claim these as credits against your final tax bill. Request WHT certificates for all qualifying transactions.",
                "potential_savings": 25000,
                "action": "Gather your WHT certificates",
                "nta_reference": "NTA 2025 Section 72",
                "priority": 3,
            },
        ]

        # Add 2-3 general tips, avoiding duplicates with personalized ones
        existing_types = [t["type"] for t in tips]
        for gen_tip in random.sample(general_tips, min(3, len(general_tips))):
            if gen_tip["type"] not in existing_types:
                tips.append(gen_tip)

        # Sort by priority
        tips.sort(key=lambda x: x.get("priority", 5))

        # Save tips to database for history
        for tip_data in tips[:5]:  # Save first 5 tips
            tip = OptimizationTip(
                user_id=user_id,
                tip_type=tip_data["type"],
                title=tip_data["title"],
                description=tip_data["description"],
                potential_savings=tip_data["potential_savings"],
                implemented=False,
            )
            db.session.add(tip)

        db.session.commit()

        return (
            jsonify(
                {
                    "success": True,
                    "tips": tips,
                    "new_balance": result,  # result is new_balance from atomic_deduct
                }
            ),
            200,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Optimization tips error: {str(e)}")
        return jsonify({"error": "Failed to generate optimization tips"}), 500


@bp.route("/<int:tip_id>/implement", methods=["POST"])
@jwt_required()
@limiter.limit(optimization_limits["implement"])
def mark_implemented(tip_id):
    """Mark a tip as implemented"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        tip = OptimizationTip.query.filter_by(id=tip_id, user_id=user_id).first()
        if not tip:
            return jsonify({"error": "Tip not found"}), 404

        tip.implemented = True
        db.session.commit()

        return jsonify({"success": True, "message": "Tip marked as implemented"}), 200

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Tip implementation error: {str(e)}")
        return jsonify({"error": "Failed to update tip"}), 500


@bp.route("/history", methods=["GET"])
@jwt_required()
@limiter.limit(optimization_limits["history"])
def get_tip_history():
    """Get user's optimization tip history"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        tips = (
            OptimizationTip.query.filter_by(user_id=user_id)
            .order_by(OptimizationTip.created_at.desc())
            .limit(50)
            .all()
        )

        return (
            jsonify(
                {
                    "success": True,
                    "tips": [t.to_dict() for t in tips],
                    "total_savings": sum(
                        t.potential_savings for t in tips if t.implemented
                    ),
                }
            ),
            200,
        )

    except Exception as e:
        current_app.logger.error(f"Tip history error: {str(e)}")
        return jsonify({"error": "Failed to fetch tip history"}), 500
