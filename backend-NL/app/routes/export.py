# backend/app/routes/export.py
from flask import Blueprint, request, jsonify, send_file, current_app
import io
import pandas as pd
from datetime import datetime
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.calculation import Calculation
from app.models.credit import CreditBalance
from app.services.excel_service import generate_excel_report
from app.utils.rate_limit import export_limits
import tempfile
import os

bp = Blueprint("export", __name__, url_prefix="/api/export")


@bp.route("/excel", methods=["POST"])
@jwt_required()
@limiter.limit(export_limits["excel"])
def export_to_excel():
    """Export calculations to Excel file"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        calculation_ids = data.get("calculation_ids", [])

        if not calculation_ids:
            return jsonify({"error": "No calculations selected"}), 400

        # Check credit balance
        credit_cost = current_app.config["CREDIT_COSTS"]["export"]
        credit = CreditBalance.query.filter_by(user_id=user_id).first()

        if not credit or credit.balance < credit_cost:
            return jsonify({"error": f"Need {credit_cost} credits for export"}), 400

        # Get calculations
        calculations = Calculation.query.filter(
            Calculation.id.in_(calculation_ids), Calculation.user_id == user_id
        ).all()

        if not calculations:
            return jsonify({"error": "Calculations not found"}), 404

        # Generate Excel file
        excel_data = generate_excel_report(calculations, user_id)

        # Deduct credits
        credit.balance -= credit_cost
        db.session.commit()

        # Create in-memory file
        output = io.BytesIO()
        excel_data.save(output)
        output.seek(0)

        filename = f"tax_calculations_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"

        return send_file(
            output,
            mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            as_attachment=True,
            download_name=filename,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Export error: {str(e)}")
        return jsonify({"error": "Failed to export data"}), 500


@bp.route("/csv", methods=["POST"])
@jwt_required()
@limiter.limit(export_limits["csv"])
def export_to_csv():
    """Export calculations to CSV file"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        calculation_ids = data.get("calculation_ids", [])

        if not calculation_ids:
            return jsonify({"error": "No calculations selected"}), 400

        # Check credit balance
        credit_cost = current_app.config["CREDIT_COSTS"]["export"]
        credit = CreditBalance.query.filter_by(user_id=user_id).first()

        if not credit or credit.balance < credit_cost:
            return jsonify({"error": f"Need {credit_cost} credits for export"}), 400

        # Get calculations
        calculations = Calculation.query.filter(
            Calculation.id.in_(calculation_ids), Calculation.user_id == user_id
        ).all()

        if not calculations:
            return jsonify({"error": "Calculations not found"}), 404

        # Prepare data for CSV
        rows = []
        for calc in calculations:
            row = {
                "ID": calc.id,
                "Type": calc.calculator_type,
                "Tax Year": calc.tax_year,
                "Created At": calc.created_at.isoformat(),
            }

            # Add result summary
            if calc.calculator_type == "pit":
                row["Total Income"] = calc.result_data.get("total_income", 0)
                row["Tax Payable"] = calc.result_data.get("tax_payable", 0)
                row["Result Type"] = calc.result_data.get("result_type", "")
            elif calc.calculator_type == "cit":
                row["Assessable Profit"] = calc.result_data.get("assessable_profit", 0)
                row["Total Tax"] = calc.result_data.get("total_tax_payable", 0)
                row["Company Tier"] = calc.result_data.get("company_tier", "")

            rows.append(row)

        # Create DataFrame
        df = pd.DataFrame(rows)

        # Create CSV
        output = io.StringIO()
        df.to_csv(output, index=False)
        output.seek(0)

        # Deduct credits
        credit.balance -= credit_cost
        db.session.commit()

        filename = f"tax_calculations_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"

        return send_file(
            io.BytesIO(output.getvalue().encode()),
            mimetype="text/csv",
            as_attachment=True,
            download_name=filename,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"CSV export error: {str(e)}")
        return jsonify({"error": "Failed to export data"}), 500


@bp.route("/pdf/<int:calc_id>", methods=["GET"])
@jwt_required()
@limiter.limit(export_limits["pdf"])
def export_to_pdf(calc_id):
    """Export single calculation to PDF"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Get calculation
        calc = Calculation.query.filter_by(id=calc_id, user_id=user_id).first()
        if not calc:
            return jsonify({"error": "Calculation not found"}), 404

        # Check credit balance
        credit_cost = current_app.config["CREDIT_COSTS"]["report"]  # Report cost
        credit = CreditBalance.query.filter_by(user_id=user_id).first()

        if not credit or credit.balance < credit_cost:
            return jsonify({"error": f"Need {credit_cost} credits for PDF export"}), 400

        # Generate PDF (simplified - in production use weasyprint or pdfkit)
        from app.services.report_service import generate_pdf_report

        pdf_data = generate_pdf_report(calc)

        # Deduct credits
        credit.balance -= credit_cost
        db.session.commit()

        filename = f"tax_report_{calc.calculator_type}_{calc.id}.pdf"

        return send_file(
            io.BytesIO(pdf_data),
            mimetype="application/pdf",
            as_attachment=True,
            download_name=filename,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"PDF export error: {str(e)}")
        return jsonify({"error": "Failed to export PDF"}), 500
