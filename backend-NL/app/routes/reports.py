# backend/app/routes/reports.py
from flask import Blueprint, request, jsonify, send_file, current_app
from datetime import datetime, date
import io
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.calculation import Calculation
from app.models.daily_entry import DailyEntry
from app.models.credit import CreditBalance
from app.services.report_service import generate_monthly_report, generate_annual_report
from app.utils.rate_limit import report_limits

bp = Blueprint("reports", __name__, url_prefix="/api/reports")


@bp.route("/monthly", methods=["POST"])
@jwt_required()
@limiter.limit(report_limits["monthly"])
def generate_monthly():
    """Generate monthly tax report"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        month = data.get("month")  # Format: YYYY-MM

        if not month:
            return jsonify({"error": "Month parameter required"}), 400

        try:
            year, month_num = map(int, month.split("-"))
        except ValueError:
            return jsonify({"error": "Invalid month format. Use YYYY-MM"}), 400

        # Check credit balance
        credit_cost = current_app.config["CREDIT_COSTS"]["report"]
        credit = CreditBalance.query.filter_by(user_id=user_id).first()

        if not credit or credit.balance < credit_cost:
            return jsonify({"error": f"Need {credit_cost} credits for report"}), 400

        # Get daily entries for the month
        month_start = date(year, month_num, 1)
        if month_num == 12:
            month_end = date(year + 1, 1, 1)
        else:
            month_end = date(year, month_num + 1, 1)

        entries = (
            DailyEntry.query.filter(
                DailyEntry.user_id == user_id,
                DailyEntry.entry_date >= month_start,
                DailyEntry.entry_date < month_end,
            )
            .order_by(DailyEntry.entry_date)
            .all()
        )

        # Get calculations for the month
        calculations = Calculation.query.filter(
            Calculation.user_id == user_id,
            Calculation.created_at >= month_start,
            Calculation.created_at < month_end,
            Calculation.is_saved == True,
        ).all()

        # Generate report
        report_html, report_data = generate_monthly_report(
            user_id, year, month_num, entries, calculations
        )

        # Deduct credits
        credit.balance -= credit_cost
        db.session.commit()

        # Save report temporarily or return as download
        filename = f"monthly_report_{year}_{month_num:02d}.html"

        return send_file(
            io.BytesIO(report_html.encode()),
            mimetype="text/html",
            as_attachment=True,
            download_name=filename,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Monthly report error: {str(e)}")
        return jsonify({"error": "Failed to generate report"}), 500


@bp.route("/annual/<int:year>", methods=["GET"])
@jwt_required()
@limiter.limit(report_limits["annual"])
def generate_annual(year):
    """Generate annual tax report"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Check credit balance
        credit_cost = current_app.config["CREDIT_COSTS"]["report"]
        credit = CreditBalance.query.filter_by(user_id=user_id).first()

        if not credit or credit.balance < credit_cost:
            return jsonify({"error": f"Need {credit_cost} credits for report"}), 400

        # Get all data for the year
        year_start = date(year, 1, 1)
        year_end = date(year + 1, 1, 1)

        entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= year_start,
            DailyEntry.entry_date < year_end,
        ).all()

        calculations = Calculation.query.filter(
            Calculation.user_id == user_id,
            Calculation.tax_year == year,
            Calculation.is_saved == True,
        ).all()

        # Generate report
        report_html, report_data = generate_annual_report(
            user_id, year, entries, calculations
        )

        # Deduct credits
        credit.balance -= credit_cost
        db.session.commit()

        filename = f"annual_report_{year}.html"

        return send_file(
            io.BytesIO(report_html.encode()),
            mimetype="text/html",
            as_attachment=True,
            download_name=filename,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Annual report error: {str(e)}")
        return jsonify({"error": "Failed to generate report"}), 500


@bp.route("/summary", methods=["GET"])
@jwt_required()
@limiter.limit(report_limits["summary"])
def get_report_summary():
    """Get summary data for reports (free preview)"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Get current year
        year = datetime.utcnow().year

        # Get monthly summaries
        monthly_data = []
        for month in range(1, 13):
            month_start = date(year, month, 1)
            if month == 12:
                month_end = date(year + 1, 1, 1)
            else:
                month_end = date(year, month + 1, 1)

            entries = DailyEntry.query.filter(
                DailyEntry.user_id == user_id,
                DailyEntry.entry_date >= month_start,
                DailyEntry.entry_date < month_end,
            ).all()

            month_name = datetime(year, month, 1).strftime("%B")

            monthly_data.append(
                {
                    "month": month_name,
                    "month_num": month,
                    "sales": sum((e.sales or 0) for e in entries),
                    "expenses": sum(e.total_business_expenses or 0 for e in entries),
                    "profit": sum(e.profit or 0 for e in entries),
                    "tax": sum(e.estimated_tax or 0 for e in entries),
                    "days": len(entries),
                }
            )

        # Get calculation counts by type
        calc_counts = {}
        for calc_type in ["pit", "cit", "vat", "wht", "rent", "daily"]:
            calc_counts[calc_type] = Calculation.query.filter_by(
                user_id=user_id, calculator_type=calc_type
            ).count()

        return (
            jsonify(
                {
                    "success": True,
                    "year": year,
                    "monthly": monthly_data,
                    "calculation_counts": calc_counts,
                    "total_calculations": sum(calc_counts.values()),
                }
            ),
            200,
        )

    except Exception as e:
        current_app.logger.error(f"Report summary error: {str(e)}")
        return jsonify({"error": "Failed to generate summary"}), 500
