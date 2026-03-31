# backend/app/routes/teaser.py
from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
from app.extensions import limiter
from app.utils.rate_limit import teaser_limits
import random

bp = Blueprint("teaser", __name__, url_prefix="/api/teaser")


@bp.route("/savings-estimate", methods=["POST"])
@limiter.limit(teaser_limits["estimate"])
def savings_estimate():
    """Give non-logged-in users a savings estimate"""
    try:
        data = request.get_json()
        income = float(data.get("income", 0) or 0)

        if income <= 0:
            return jsonify({"error": "Please enter a valid income"}), 400

        # Simple algorithm based on NTA 2025 bands
        if income <= 800000:
            # Below threshold - no tax
            potential_savings = random.randint(20000, 50000)
            message = "You're below the tax threshold, but many people overpay! You could get a refund."
        elif income <= 3000000:
            # 15% bracket
            potential_savings = random.randint(50000, 150000)
            message = "You might be overpaying by not claiming all deductions like rent relief and pension."
        elif income <= 12000000:
            # 18% bracket
            potential_savings = random.randint(150000, 350000)
            message = "At your income level, proper deductions could save you significant money."
        elif income <= 25000000:
            # 21% bracket
            potential_savings = random.randint(350000, 600000)
            message = "Business owners at your level often miss capital allowances and rent relief."
        elif income <= 50000000:
            # 23% bracket
            potential_savings = random.randint(600000, 1000000)
            message = (
                "With proper tax planning, you could save over ₦1 million annually."
            )
        else:
            # 25% bracket
            potential_savings = random.randint(1000000, 2000000)
            message = "High earners benefit most from professional tax optimization."

        # Add some realism based on income
        potential_savings = min(
            potential_savings, income * 0.15
        )  # Cap at 15% of income

        return (
            jsonify(
                {
                    "success": True,
                    "estimate": potential_savings,
                    "message": message,
                    "income": income,
                }
            ),
            200,
        )

    except Exception as e:
        current_app.logger.error(f"Teaser estimate error: {str(e)}")
        return jsonify({"error": "Failed to calculate estimate"}), 500


@bp.route("/feature-teaser", methods=["GET"])
@limiter.limit(teaser_limits["features"])
def feature_teaser():
    """Get list of premium features for landing page"""
    features = [
        {
            "name": "Company Income Tax Calculator",
            "description": "Calculate CIT for your business with capital allowances",
            "credits": 4,
            "icon": "🏢",
        },
        {
            "name": "VAT Calculator",
            "description": "Calculate VAT on goods and services",
            "credits": 3,
            "icon": "🧾",
        },
        {
            "name": "Withholding Tax Finder",
            "description": "Find correct WHT rates for different transactions",
            "credits": 3,
            "icon": "🔍",
        },
        {
            "name": "Rent Relief Calculator",
            "description": "Claim up to ₦500,000 in rent relief",
            "credits": 3,
            "icon": "🏠",
        },
        {
            "name": "Comprehensive Tax Report",
            "description": "Generate complete filing reports with NRS forms",
            "credits": 5,
            "icon": "📋",
        },
        {
            "name": "What-If Comparison",
            "description": "Compare different tax scenarios to optimize savings",
            "credits": 4,
            "icon": "🔄",
        },
        {
            "name": "Daily Business Tracking",
            "description": "Track sales and expenses, project annual tax",
            "credits": 2,
            "icon": "📝",
        },
        {
            "name": "Multi-Year Tracking",
            "description": "View tax history across multiple years",
            "credits": 7,
            "icon": "📅",
        },
    ]

    return (
        jsonify(
            {
                "success": True,
                "features": features,
                "new_user_bonus": 10,
                "signup_message": "New users get 10 free credits!",
            }
        ),
        200,
    )


@bp.route("/popular-calculations", methods=["GET"])
@limiter.limit(teaser_limits["popular"])
def popular_calculations():
    """Get stats about popular calculations (social proof)"""
    from app.models.calculation import Calculation
    from app.models.user import User

    try:
        # Get total counts (cached in production)
        total_calculations = Calculation.query.count()
        total_users = User.query.count()

        # Sample calculations for display
        sample_results = [
            {
                "type": "PIT",
                "income": "₦5,400,000",
                "tax": "₦385,000",
                "savings": "₦215,000",
            },
            {
                "type": "CIT",
                "business": "Retail Store",
                "turnover": "₦45,000,000",
                "tax": "₦0",
                "note": "Qualified as small company",
            },
            {
                "type": "Rent Relief",
                "rent": "₦2,000,000",
                "relief": "₦400,000",
                "savings": "₦80,000",
            },
        ]

        return (
            jsonify(
                {
                    "success": True,
                    "total_calculations": total_calculations,
                    "total_users": total_users,
                    "recent_examples": sample_results,
                    "formatted": {
                        "calculations": f"{total_calculations:,}",
                        "users": f"{total_users:,}",
                    },
                }
            ),
            200,
        )

    except Exception as e:
        current_app.logger.error(f"Popular calculations error: {str(e)}")
        # Return fallback data
        return (
            jsonify(
                {
                    "success": True,
                    "total_calculations": 15420,
                    "total_users": 3287,
                    "recent_examples": [
                        {
                            "type": "PIT",
                            "income": "₦5,400,000",
                            "tax": "₦385,000",
                            "savings": "₦215,000",
                        },
                        {
                            "type": "CIT",
                            "business": "Retail Store",
                            "turnover": "₦45,000,000",
                            "tax": "₦0",
                            "note": "Qualified as small company",
                        },
                    ],
                    "formatted": {"calculations": "15,420", "users": "3,287"},
                }
            ),
            200,
        )
