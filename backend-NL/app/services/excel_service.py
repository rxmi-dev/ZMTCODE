# backend/app/services/excel_service.py
import pandas as pd
import io
from datetime import datetime
from typing import List, Dict, Any
import xlsxwriter


def generate_excel_report(calculations: List, user_id: int) -> io.BytesIO:
    """Generate Excel report from calculations"""
    output = io.BytesIO()

    # Create Excel writer with xlsxwriter engine
    with pd.ExcelWriter(output, engine="xlsxwriter") as writer:
        workbook = writer.book

        # Add formats
        header_format = workbook.add_format(
            {
                "bold": True,
                "bg_color": "#008751",
                "font_color": "white",
                "border": 1,
                "align": "center",
                "valign": "vcenter",
            }
        )

        currency_format = workbook.add_format({"num_format": "₦#,##0"})
        date_format = workbook.add_format({"num_format": "yyyy-mm-dd hh:mm:ss"})

        # Summary Sheet
        summary_data = []
        for calc in calculations:
            summary_data.append(
                {
                    "ID": calc.id,
                    "Type": calc.calculator_type.upper(),
                    "Tax Year": calc.tax_year,
                    "Created At": calc.created_at,
                    "Result Summary": _get_result_summary(calc),
                }
            )

        if summary_data:
            df_summary = pd.DataFrame(summary_data)
            df_summary.to_excel(writer, sheet_name="Summary", index=False)

            # Format Summary sheet
            worksheet = writer.sheets["Summary"]
            for col_num, value in enumerate(df_summary.columns.values):
                worksheet.write(0, col_num, value, header_format)
                worksheet.set_column(col_num, col_num, 20)

        # Individual sheets by calculator type
        pit_calcs = [c for c in calculations if c.calculator_type == "pit"]
        if pit_calcs:
            _create_pit_sheet(
                writer, pit_calcs, header_format, currency_format, date_format
            )

        cit_calcs = [c for c in calculations if c.calculator_type == "cit"]
        if cit_calcs:
            _create_cit_sheet(
                writer, cit_calcs, header_format, currency_format, date_format
            )

        daily_calcs = [c for c in calculations if c.calculator_type == "daily"]
        if daily_calcs:
            _create_daily_sheet(
                writer, daily_calcs, header_format, currency_format, date_format
            )

        # Add metadata sheet
        _create_metadata_sheet(writer, workbook, user_id, len(calculations))

    output.seek(0)
    return output


def _get_result_summary(calc) -> str:
    """Get a brief summary of calculation result"""
    if calc.calculator_type == "pit":
        data = calc.result_data or {}
        if data.get("exempt"):
            return "Tax Exempt"
        result_type = data.get("result_type", "")
        amount = data.get("tax_payable", 0)
        return f"{result_type.title()}: ₦{amount:,.0f}"
    elif calc.calculator_type == "cit":
        data = calc.result_data or {}
        tier = data.get("company_tier", "")
        tax = data.get("total_tax_payable", 0)
        return f"{tier.title()}: ₦{tax:,.0f}"
    elif calc.calculator_type == "daily":
        data = calc.result_data or {}
        profit = data.get("profit", 0)
        return f"Profit: ₦{profit:,.0f}"
    return "N/A"


def _create_pit_sheet(
    writer, calculations, header_format, currency_format, date_format
):
    """Create PIT details sheet"""
    rows = []
    for calc in calculations:
        input_data = calc.input_data or {}
        result_data = calc.result_data or {}

        rows.append(
            {
                "ID": calc.id,
                "Created At": calc.created_at,
                "Employment Salary": input_data.get("employment_salary", 0),
                "Business Profit": input_data.get("business_profit", 0),
                "Pension Income": input_data.get("pension_income", 0),
                "Rent Paid": input_data.get("rent_paid", 0),
                "Pension RSA": input_data.get("pension_rsa", 0),
                "NHIS": input_data.get("nhis", 0),
                "NHF": input_data.get("nhf", 0),
                "PAYE Deducted": input_data.get("paye_deducted", 0),
                "Total Income": result_data.get("total_income", 0),
                "Chargeable Income": result_data.get("chargeable_income", 0),
                "Tax Payable": result_data.get("tax_payable", 0),
                "Result Type": result_data.get("result_type", ""),
                "Refund Amount": result_data.get("refund_amount", 0),
                "Effective Rate": result_data.get("effective_rate", 0),
            }
        )

    df = pd.DataFrame(rows)
    df.to_excel(writer, sheet_name="PIT Details", index=False)

    worksheet = writer.sheets["PIT Details"]
    for col_num, value in enumerate(df.columns.values):
        worksheet.write(0, col_num, value, header_format)

        # Apply currency format to numeric columns
        if (
            value not in ["ID", "Result Type", "Effective Rate"]
            and value != "Created At"
        ):
            worksheet.set_column(col_num, col_num, 15, currency_format)
        elif value == "Created At":
            worksheet.set_column(col_num, col_num, 20, date_format)
        else:
            worksheet.set_column(col_num, col_num, 15)


def _create_cit_sheet(
    writer, calculations, header_format, currency_format, date_format
):
    """Create CIT details sheet"""
    rows = []
    for calc in calculations:
        input_data = calc.input_data or {}
        result_data = calc.result_data or {}

        rows.append(
            {
                "ID": calc.id,
                "Created At": calc.created_at,
                "Business Name": input_data.get("business_name", ""),
                "Turnover": input_data.get("turnover", 0),
                "Total Assets": input_data.get("total_assets", 0),
                "Trading Profit": input_data.get("trading_profit", 0),
                "Operating Expenses": input_data.get("operating_expenses", 0),
                "PBT": result_data.get("pbt", 0),
                "Capital Allowances": result_data.get("capital_allowances", 0),
                "Assessable Profit": result_data.get("assessable_profit", 0),
                "Company Tier": result_data.get("company_tier", ""),
                "CIT Rate": result_data.get("cit_rate", 0),
                "CIT": result_data.get("cit", 0),
                "Development Levy": result_data.get("levy", 0),
                "Total Tax": result_data.get("total_tax_payable", 0),
            }
        )

    df = pd.DataFrame(rows)
    df.to_excel(writer, sheet_name="CIT Details", index=False)

    worksheet = writer.sheets["CIT Details"]
    for col_num, value in enumerate(df.columns.values):
        worksheet.write(0, col_num, value, header_format)
        if (
            value not in ["ID", "Business Name", "Company Tier", "CIT Rate"]
            and value != "Created At"
        ):
            worksheet.set_column(col_num, col_num, 15, currency_format)
        elif value == "Created At":
            worksheet.set_column(col_num, col_num, 20, date_format)
        else:
            worksheet.set_column(col_num, col_num, 15)


def _create_daily_sheet(
    writer, calculations, header_format, currency_format, date_format
):
    """Create Daily Entries sheet"""
    rows = []
    for calc in calculations:
        input_data = calc.input_data or {}
        result_data = calc.result_data or {}

        rows.append(
            {
                "ID": calc.id,
                "Date": calc.created_at,
                "Sales": input_data.get("sales", 0),
                "Other Income": input_data.get("other_income", 0),
                "Cost of Goods": input_data.get("cost_of_goods", 0),
                "Transport": input_data.get("transport", 0),
                "Rent": input_data.get("rent", 0),
                "Wages": input_data.get("wages", 0),
                "Utilities": input_data.get("utilities", 0),
                "Ajo": input_data.get("ajo", 0),
                "Other Expenses": input_data.get("other_expenses", 0),
                "Total Income": result_data.get("totalIncome", 0),
                "Total Expenses": result_data.get("totalBusinessExpenses", 0),
                "Profit": result_data.get("profit", 0),
                "Estimated Tax": result_data.get("estimatedTax", 0),
            }
        )

    df = pd.DataFrame(rows)
    df.to_excel(writer, sheet_name="Daily Entries", index=False)

    worksheet = writer.sheets["Daily Entries"]
    for col_num, value in enumerate(df.columns.values):
        worksheet.write(0, col_num, value, header_format)
        if value not in ["ID"] and value != "Date":
            worksheet.set_column(col_num, col_num, 15, currency_format)
        elif value == "Date":
            worksheet.set_column(col_num, col_num, 20, date_format)
        else:
            worksheet.set_column(col_num, col_num, 15)


def _create_metadata_sheet(writer, workbook, user_id: int, total_calcs: int):
    """Create metadata sheet with report information"""
    worksheet = workbook.add_worksheet("Report Info")

    info_format = workbook.add_format({"bold": True, "font_size": 12})
    value_format = workbook.add_format({"font_size": 12})

    metadata = [
        ["Report Generated", datetime.now().strftime("%Y-%m-%d %H:%M:%S")],
        ["User ID", user_id],
        ["Total Calculations", total_calcs],
        ["Generated By", "Zero Mumu Tax App"],
        ["NTA Version", "2025"],
        ["Disclaimer", "This report is for informational purposes only."],
    ]

    row = 0
    for key, value in metadata:
        worksheet.write(row, 0, key, info_format)
        worksheet.write(row, 1, value, value_format)
        row += 1

    worksheet.set_column(0, 0, 20)
    worksheet.set_column(1, 1, 30)
