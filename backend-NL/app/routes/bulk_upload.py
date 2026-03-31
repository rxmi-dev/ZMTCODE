# backend/app/routes/bulk_upload.py
from flask import Blueprint, request, jsonify, current_app
import pandas as pd
import io
import csv
from datetime import datetime
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.calculation import Calculation
from app.models.credit import CreditBalance
from app.models.bulk_upload import BulkUploadJob
from app.services.bulk_service import process_bulk_file, validate_bulk_data
from app.services.tax_calculations import calculate_pit, calculate_cit
from app.utils.rate_limit import bulk_limits
import uuid
import os

bp = Blueprint("bulk_upload", __name__, url_prefix="/api/bulk-upload")


@bp.route("/", methods=["POST"])
@jwt_required()
@limiter.limit(bulk_limits["upload"])
def bulk_upload():
    """Upload and process bulk calculations"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Check file in request
        if "file" not in request.files:
            return jsonify({"error": "No file provided"}), 400

        file = request.files["file"]
        if file.filename == "":
            return jsonify({"error": "No file selected"}), 400

        # Validate file type
        allowed_extensions = current_app.config["UPLOAD_EXTENSIONS"]
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext not in allowed_extensions:
            return (
                jsonify(
                    {
                        "error": f"Invalid file type. Allowed: {', '.join(allowed_extensions)}"
                    }
                ),
                400,
            )

        calculator_type = request.form.get("calculator_type", "pit")

        # Check credit balance
        credit_cost = current_app.config["CREDIT_COSTS"]["bulk_upload"]
        credit = CreditBalance.query.filter_by(user_id=user_id).first()

        if not credit or credit.balance < credit_cost:
            return (
                jsonify({"error": f"Need {credit_cost} credits for bulk upload"}),
                400,
            )

        # Create job record
        job = BulkUploadJob(
            user_id=user_id,
            filename=file.filename,
            status="pending",
            created_at=datetime.utcnow(),
        )
        db.session.add(job)
        db.session.commit()

        # Read file
        if file_ext == ".csv":
            content = file.read().decode("utf-8")
            df = pd.read_csv(io.StringIO(content))
        else:  # Excel
            df = pd.read_excel(file)

        # Validate data
        is_valid, errors, validated_data = validate_bulk_data(df, calculator_type)

        if not is_valid:
            job.status = "failed"
            job.error_log = str(errors)
            job.completed_at = datetime.utcnow()
            db.session.commit()

            return (
                jsonify(
                    {"success": False, "error": "Validation failed", "errors": errors}
                ),
                400,
            )

        # Process records
        job.status = "processing"
        job.total_records = len(validated_data)
        db.session.commit()

        results = []
        failed_records = []

        for idx, record in enumerate(validated_data):
            try:
                if calculator_type == "pit":
                    result = calculate_pit(record)
                elif calculator_type == "cit":
                    result = calculate_cit(record)
                else:
                    result = {"success": False, "error": "Invalid calculator type"}

                if result["success"]:
                    # Save calculation
                    calc = Calculation(
                        user_id=user_id,
                        calculator_type=calculator_type,
                        input_data=record,
                        result_data=result["data"],
                        tax_year=record.get("tax_year", datetime.utcnow().year),
                        is_saved=True,
                    )
                    db.session.add(calc)
                    results.append({"row": idx + 2, "success": True, "id": calc.id})
                else:
                    failed_records.append(
                        {
                            "row": idx + 2,
                            "error": result.get("error", "Calculation failed"),
                        }
                    )

                job.processed_records = idx + 1
                db.session.commit()

            except Exception as e:
                failed_records.append({"row": idx + 2, "error": str(e)})

        # Deduct credits only if at least one record succeeded
        if results:
            credit.balance -= credit_cost
            db.session.commit()

        job.status = "completed" if not failed_records else "completed_with_errors"
        job.completed_at = datetime.utcnow()
        db.session.commit()

        return (
            jsonify(
                {
                    "success": True,
                    "job_id": job.id,
                    "total": len(validated_data),
                    "successful": len(results),
                    "failed": len(failed_records),
                    "results": results,
                    "errors": failed_records,
                    "new_balance": credit.balance,
                }
            ),
            200,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Bulk upload error: {str(e)}")
        return jsonify({"error": "Failed to process bulk upload"}), 500


@bp.route("/template/<calculator_type>", methods=["GET"])
@jwt_required()
@limiter.limit(bulk_limits["template"])
def download_template(calculator_type):
    """Download template CSV for bulk upload"""
    try:
        # Create template based on calculator type
        if calculator_type == "pit":
            template = {
                "full_name": "John Doe",
                "email": "john@example.com",
                "phone": "08012345678",
                "employment_salary": "5000000",
                "employment_basic": "3000000",
                "employment_housing": "1000000",
                "employment_transport": "600000",
                "business_profit": "2000000",
                "rent_paid": "1500000",
                "pension_rsa": "240000",
                "nhis": "150000",
                "nhf": "75000",
                "paye_deducted": "900000",
                "wht_credits": "50000",
            }
        elif calculator_type == "cit":
            template = {
                "business_name": "Deolu's Supermarket Ltd",
                "business_type": "trading",
                "turnover": "50000000",
                "total_assets": "20000000",
                "trading_profit": "10000000",
                "rental_income": "0",
                "operating_expenses": "6000000",
                "industrial_building": "0",
                "plant_machinery": "5000000",
                "furniture_fittings": "2000000",
                "motor_vehicle": "3000000",
                "losses_brought_forward": "0",
                "wht_credits": "200000",
            }
        else:
            return jsonify({"error": "Invalid calculator type"}), 400

        # Create CSV
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=template.keys())
        writer.writeheader()
        writer.writerow(template)
        output.seek(0)

        filename = f"template_{calculator_type}.csv"

        from flask import send_file

        return send_file(
            io.BytesIO(output.getvalue().encode()),
            mimetype="text/csv",
            as_attachment=True,
            download_name=filename,
        )

    except Exception as e:
        current_app.logger.error(f"Template download error: {str(e)}")
        return jsonify({"error": "Failed to generate template"}), 500


@bp.route("/jobs", methods=["GET"])
@jwt_required()
@limiter.limit(bulk_limits["jobs"])
def get_job_history():
    """Get bulk upload job history"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        jobs = (
            BulkUploadJob.query.filter_by(user_id=user_id)
            .order_by(BulkUploadJob.created_at.desc())
            .limit(20)
            .all()
        )

        return jsonify({"success": True, "jobs": [job.to_dict() for job in jobs]}), 200

    except Exception as e:
        current_app.logger.error(f"Job history error: {str(e)}")
        return jsonify({"error": "Failed to fetch job history"}), 500


@bp.route("/jobs/<int:job_id>", methods=["GET"])
@jwt_required()
@limiter.limit(bulk_limits["job_detail"])
def get_job_detail(job_id):
    """Get detailed job information"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        job = BulkUploadJob.query.filter_by(id=job_id, user_id=user_id).first()
        if not job:
            return jsonify({"error": "Job not found"}), 404

        return jsonify({"success": True, "job": job.to_dict()}), 200

    except Exception as e:
        current_app.logger.error(f"Job detail error: {str(e)}")
        return jsonify({"error": "Failed to fetch job details"}), 500
