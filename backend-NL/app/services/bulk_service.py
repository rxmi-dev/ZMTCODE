# backend/app/services/bulk_service.py
import pandas as pd
import io
import csv
from typing import List, Dict, Any, Tuple
from app.services.tax_calculations import safe_float
import logging

logger = logging.getLogger(__name__)


def validate_bulk_data(
    df: pd.DataFrame, calculator_type: str
) -> Tuple[bool, List[Dict], List[Dict]]:
    """
    Validate bulk upload data
    Returns: (is_valid, errors_list, validated_data_list)
    """
    errors = []
    validated_data = []

    if calculator_type == "pit":
        required_fields = ["full_name", "email", "employment_salary"]
        optional_fields = [
            "employment_basic",
            "employment_housing",
            "employment_transport",
            "employment_bonus",
            "business_profit",
            "pension_income",
            "rental_income",
            "dividend_income",
            "interest_income",
            "pension_rsa",
            "nhis",
            "nhf",
            "rent_paid",
            "paye_deducted",
            "wht_credits",
        ]
    elif calculator_type == "cit":
        required_fields = ["business_name", "turnover"]
        optional_fields = [
            "business_type",
            "total_assets",
            "trading_profit",
            "rental_income",
            "operating_expenses",
            "interest_expense",
            "industrial_building",
            "plant_machinery",
            "furniture_fittings",
            "motor_vehicle",
            "losses_brought_forward",
            "wht_credits",
        ]
    else:
        return False, [{"error": f"Unsupported calculator type: {calculator_type}"}], []

    # Check required fields
    for field in required_fields:
        if field not in df.columns:
            errors.append({"row": 0, "error": f"Missing required field: {field}"})
            return False, errors, []

    # Validate each row
    for idx, row in df.iterrows():
        row_errors = []
        row_data = {}

        # Check required fields have values
        for field in required_fields:
            value = row.get(field)
            if pd.isna(value) or value == "" or value is None:
                row_errors.append(f"{field} is required")
            else:
                row_data[field] = str(value).strip()

        # Process optional fields
        all_fields = required_fields + optional_fields
        for field in all_fields:
            if field in row and not pd.isna(row.get(field)) and row.get(field) != "":
                try:
                    # Try to convert to float for numeric fields
                    if field not in [
                        "full_name",
                        "email",
                        "business_name",
                        "business_type",
                    ]:
                        val = safe_float(row.get(field))
                        row_data[field] = val
                    else:
                        row_data[field] = str(row.get(field)).strip()
                except:
                    row_errors.append(f"Invalid value for {field}")

        if row_errors:
            errors.append(
                {
                    "row": idx + 2,  # +2 because Excel rows start at 1 + header
                    "errors": row_errors,
                    "data": row_data,
                }
            )
        else:
            validated_data.append(row_data)

    return len(errors) == 0, errors, validated_data


def process_bulk_file(
    file_content: bytes, filename: str, calculator_type: str
) -> Tuple[List[Dict], List[Dict]]:
    """
    Process uploaded file and extract data
    Returns: (successful_records, failed_records)
    """
    successful = []
    failed = []

    try:
        # Determine file type
        if filename.endswith(".csv"):
            # Parse CSV
            content = file_content.decode("utf-8")
            df = pd.read_csv(io.StringIO(content))
        elif filename.endswith((".xls", ".xlsx")):
            # Parse Excel
            df = pd.read_excel(io.BytesIO(file_content))
        else:
            failed.append({"row": 0, "error": f"Unsupported file type: {filename}"})
            return successful, failed

        # Validate data
        is_valid, errors, validated_data = validate_bulk_data(df, calculator_type)

        if not is_valid:
            return successful, errors

        # Process each record
        from app.services.tax_calculations import calculate_pit, calculate_cit

        for idx, record in enumerate(validated_data):
            try:
                if calculator_type == "pit":
                    result = calculate_pit(record)
                elif calculator_type == "cit":
                    result = calculate_cit(record)
                else:
                    result = {"success": False, "error": "Invalid calculator type"}

                if result["success"]:
                    successful.append(
                        {"row": idx + 2, "data": record, "result": result["data"]}
                    )
                else:
                    failed.append(
                        {
                            "row": idx + 2,
                            "data": record,
                            "error": result.get("error", "Calculation failed"),
                        }
                    )
            except Exception as e:
                logger.error(f"Bulk processing error at row {idx+2}: {str(e)}")
                failed.append({"row": idx + 2, "data": record, "error": str(e)})

        return successful, failed

    except Exception as e:
        logger.error(f"Bulk file processing error: {str(e)}")
        failed.append({"row": 0, "error": f"File processing failed: {str(e)}"})
        return successful, failed


def generate_error_report(errors: List[Dict]) -> str:
    """Generate CSV error report"""
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["Row", "Error", "Data"])

    for error in errors:
        row_num = error.get("row", 0)
        error_msg = error.get("error", error.get("errors", "Unknown error"))
        data = str(error.get("data", ""))

        writer.writerow([row_num, error_msg, data])

    output.seek(0)
    return output.getvalue()


def validate_row_data(row_data: Dict, calculator_type: str) -> List[str]:
    """Validate individual row data"""
    errors = []

    if calculator_type == "pit":
        # Validate email
        if "email" in row_data:
            email = row_data["email"]
            if "@" not in email or "." not in email:
                errors.append("Invalid email format")

        # Validate phone (if present)
        if "phone" in row_data and row_data["phone"]:
            phone = str(row_data["phone"])
            digits = "".join(filter(str.isdigit, phone))
            if len(digits) < 10 or len(digits) > 11:
                errors.append("Phone number must be 10-11 digits")

        # Validate income values
        income_fields = [
            "employment_salary",
            "employment_basic",
            "employment_housing",
            "employment_transport",
            "employment_bonus",
            "business_profit",
            "pension_income",
            "rental_income",
            "dividend_income",
            "interest_income",
        ]

        for field in income_fields:
            if field in row_data and row_data[field] < 0:
                errors.append(f"{field} cannot be negative")

    elif calculator_type == "cit":
        # Validate business values
        if "turnover" in row_data and row_data["turnover"] < 0:
            errors.append("Turnover cannot be negative")

        if "total_assets" in row_data and row_data["total_assets"] < 0:
            errors.append("Total assets cannot be negative")

    return errors
