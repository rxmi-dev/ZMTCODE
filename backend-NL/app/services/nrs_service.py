# backend/app/services/nrs_service.py
from datetime import datetime
from typing import Dict, Any, Optional
import html


def generate_nrs_form(calculation, user, form_type: str = "pit") -> str:
    """Generate NRS form based on calculation type"""
    if form_type == "pit":
        return generate_pit_form(calculation, user)
    elif form_type == "cit":
        return generate_cit_form(calculation, user)
    else:
        return generate_generic_form(calculation, user, form_type)


def generate_pit_form(calculation, user) -> str:
    """Generate PIT NRS form pre-filled with calculation data"""
    input_data = calculation.input_data or {}
    result_data = calculation.result_data or {}

    # Safely get values
    def safe_get(data, key, default=""):
        val = data.get(key, default)
        if val is None:
            return default
        return str(val)

    # Format currency
    def format_currency(val):
        try:
            num = float(val)
            return f"₦{num:,.0f}"
        except (ValueError, TypeError):
            return "₦0"

    # Get user info
    full_name = html.escape(user.full_name if user else "")
    email = html.escape(user.email if user else "")
    phone = html.escape(user.phone if user else "")
    tin = "____________________"  # User would fill this in

    # Get calculation values
    employment_salary = format_currency(input_data.get("employment_salary", 0))
    business_profit = format_currency(input_data.get("business_profit", 0))
    pension_income = format_currency(input_data.get("pension_income", 0))
    rental_income = format_currency(input_data.get("rental_income", 0))
    dividend_income = format_currency(input_data.get("dividend_income", 0))

    pension_rsa = format_currency(input_data.get("pension_rsa", 0))
    nhis = format_currency(input_data.get("nhis", 0))
    nhf = format_currency(input_data.get("nhf", 0))
    rent_paid = format_currency(input_data.get("rent_paid", 0))
    paye_deducted = format_currency(input_data.get("paye_deducted", 0))
    wht_credits = format_currency(input_data.get("wht_credits", 0))

    total_income = format_currency(result_data.get("total_income", 0))
    total_deductions = format_currency(result_data.get("total_deductions", 0))
    chargeable_income = format_currency(result_data.get("chargeable_income", 0))
    tax_payable = format_currency(result_data.get("tax_payable", 0))
    refund_amount = format_currency(result_data.get("refund_amount", 0))
    additional_tax = format_currency(result_data.get("additional_tax", 0))
    effective_rate = result_data.get("effective_rate", 0)

    result_type = result_data.get("result_type", "balanced")

    # Calculate rent relief
    rent_paid_val = float(input_data.get("rent_paid", 0) or 0)
    rent_relief = format_currency(min(rent_paid_val * 0.2, 500000))

    # Generate tax band breakdown
    tax_breakdown = ""
    if result_data.get("chargeable_income"):
        income = result_data["chargeable_income"]
        remaining = income
        bands = [
            {"limit": 800000, "rate": 0, "label": "First ₦800,000"},
            {"limit": 3000000, "rate": 0.15, "label": "Next ₦2,200,000"},
            {"limit": 12000000, "rate": 0.18, "label": "Next ₦9,000,000"},
            {"limit": 25000000, "rate": 0.21, "label": "Next ₦13,000,000"},
            {"limit": 50000000, "rate": 0.23, "label": "Next ₦25,000,000"},
            {"limit": float("inf"), "rate": 0.25, "label": "Above ₦50,000,000"},
        ]

        prev_limit = 0
        for band in bands:
            if remaining <= 0:
                break
            band_amount = min(remaining, band["limit"] - prev_limit)
            if band_amount > 0:
                tax = band_amount * band["rate"]
                tax_breakdown += f"""
                <tr>
                    <td>{band['label']}</td>
                    <td>{band['rate']*100:.0f}%</td>
                    <td class="amount">₦{band_amount:,.0f}</td>
                    <td class="amount">₦{tax:,.0f}</td>
                </tr>
                """
            remaining -= band_amount
            prev_limit = band["limit"]

    current_year = datetime.now().year
    tax_year = current_year - 1

    html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NRS Personal Income Tax Form - Zero Mumu Tax</title>
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{
            font-family: 'Times New Roman', Times, serif;
            background: #ffffff;
            color: #000000;
            line-height: 1.5;
            padding: 20px;
        }}
        .container {{
            max-width: 1100px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }}
        .header {{
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 3px solid #008751;
        }}
        .header h1 {{
            color: #008751;
            font-size: 28px;
            margin-bottom: 5px;
        }}
        .header h2 {{
            color: #0B4F6C;
            font-size: 20px;
            font-weight: normal;
        }}
        .header p {{
            color: #666;
            font-size: 14px;
        }}
        .section {{
            margin-bottom: 30px;
            padding: 20px;
            background: #f9f9f9;
            border: 1px solid #ddd;
            border-radius: 8px;
        }}
        .section h3 {{
            color: #008751;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid #ddd;
        }}
        .form-row {{
            display: flex;
            margin-bottom: 15px;
            border-bottom: 1px dashed #ccc;
            padding-bottom: 8px;
        }}
        .form-label {{
            width: 250px;
            font-weight: 600;
            color: #555;
        }}
        .form-value {{
            flex: 1;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
        }}
        th {{
            background: #e0e0e0;
            padding: 10px;
            text-align: left;
            border: 1px solid #ccc;
        }}
        td {{
            padding: 8px 10px;
            border: 1px solid #ccc;
        }}
        .amount {{
            text-align: right;
        }}
        .total-row {{
            font-weight: bold;
            background: #f0f0f0;
        }}
        .result-box {{
            margin: 20px 0;
            padding: 20px;
            border: 2px solid;
            text-align: center;
            border-radius: 8px;
        }}
        .result-box.refund {{ border-color: #2E7D32; background: #e8f5e9; }}
        .result-box.additional {{ border-color: #B22222; background: #ffebee; }}
        .result-box.balanced {{ border-color: #0B4F6C; background: #e3f2fd; }}
        .result-amount {{
            font-size: 32px;
            font-weight: bold;
            margin: 10px 0;
        }}
        .declaration {{
            margin-top: 30px;
            padding: 20px;
            border: 1px solid #000;
        }}
        .signature-line {{
            display: flex;
            justify-content: space-between;
            margin-top: 30px;
        }}
        .signature-box {{
            width: 200px;
        }}
        .signature-box div {{
            border-bottom: 1px solid #000;
            margin-top: 5px;
            height: 20px;
        }}
        .official-use {{
            margin-top: 30px;
            padding: 15px;
            background: #f0f0f0;
            border: 1px dashed #999;
        }}
        .footer {{
            margin-top: 40px;
            text-align: center;
            color: #666;
            font-size: 12px;
            border-top: 1px solid #ddd;
            padding-top: 20px;
        }}
        .print-btn {{
            position: fixed;
            top: 20px;
            right: 20px;
            background: #008751;
            color: white;
            border: none;
            border-radius: 4px;
            padding: 10px 20px;
            cursor: pointer;
            font-size: 14px;
            z-index: 1000;
        }}
        .print-btn:hover {{
            background: #006747;
        }}
        @media print {{
            .print-btn {{ display: none; }}
            body {{ padding: 0; }}
            .container {{ box-shadow: none; }}
        }}
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">🖨️ Print Form</button>
    
    <div class="container">
        <div class="header">
            <h1>NIGERIA REVENUE SERVICE</h1>
            <h2>PERSONAL INCOME TAX RETURN - FORM A</h2>
            <p>For the year of assessment {tax_year} (NTA 2025)</p>
        </div>
        
        <div class="section">
            <h3>SECTION A: PERSONAL INFORMATION</h3>
            <div class="form-row">
                <span class="form-label">Full Name:</span>
                <span class="form-value">{full_name}</span>
            </div>
            <div class="form-row">
                <span class="form-label">Email Address:</span>
                <span class="form-value">{email}</span>
            </div>
            <div class="form-row">
                <span class="form-label">Phone Number:</span>
                <span class="form-value">{phone}</span>
            </div>
            <div class="form-row">
                <span class="form-label">Tax Identification Number (TIN):</span>
                <span class="form-value">{tin}</span>
            </div>
            <div class="form-row">
                <span class="form-label">Assessment Year:</span>
                <span class="form-value">{tax_year}</span>
            </div>
        </div>
        
        <div class="section">
            <h3>SECTION B: INCOME (LAST 12 MONTHS)</h3>
            <table>
                <thead>
                    <tr>
                        <th>Source of Income</th>
                        <th class="amount">Amount (₦)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Employment Income (Salary, Wages, etc.)</td>
                        <td class="amount">{employment_salary}</td>
                    </tr>
                    <tr>
                        <td>Business / Trade Profit</td>
                        <td class="amount">{business_profit}</td>
                    </tr>
                    <tr>
                        <td>Pension Income</td>
                        <td class="amount">{pension_income}</td>
                    </tr>
                    <tr>
                        <td>Rental Income</td>
                        <td class="amount">{rental_income}</td>
                    </tr>
                    <tr>
                        <td>Dividend Income</td>
                        <td class="amount">{dividend_income}</td>
                    </tr>
                    <tr class="total-row">
                        <td><strong>TOTAL INCOME</strong></td>
                        <td class="amount"><strong>{total_income}</strong></td>
                    </tr>
                </tbody>
            </table>
        </div>
        
        <div class="section">
            <h3>SECTION C: ALLOWABLE DEDUCTIONS (NTA 2025)</h3>
            <table>
                <thead>
                    <tr>
                        <th>Description</th>
                        <th class="amount">Amount (₦)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>RSA Pension Contribution (max 8% of qualifying income)</td>
                        <td class="amount">{pension_rsa}</td>
                    </tr>
                    <tr>
                        <td>NHIS Contribution (max 5% of basic salary)</td>
                        <td class="amount">{nhis}</td>
                    </tr>
                    <tr>
                        <td>NHF Contribution (max 2.5% of basic salary)</td>
                        <td class="amount">{nhf}</td>
                    </tr>
                    <tr>
                        <td>Rent Relief (20% of rent paid, max ₦500,000)</td>
                        <td class="amount">{rent_relief}</td>
                    </tr>
                    <tr class="total-row">
                        <td><strong>TOTAL DEDUCTIONS</strong></td>
                        <td class="amount"><strong>{total_deductions}</strong></td>
                    </tr>
                </tbody>
            </table>
        </div>
        
        <div class="section">
            <h3>SECTION D: TAX COMPUTATION</h3>
            
            <div class="form-row">
                <span class="form-label">Gross Income:</span>
                <span class="form-value"><strong>{total_income}</strong></span>
            </div>
            <div class="form-row">
                <span class="form-label">Less: Total Deductions:</span>
                <span class="form-value"><strong>({total_deductions})</strong></span>
            </div>
            <div class="form-row">
                <span class="form-label"><strong>CHARGEABLE INCOME:</strong></span>
                <span class="form-value"><strong>{chargeable_income}</strong></span>
            </div>
            
            <h4 style="margin: 20px 0 10px;">NTA 2025 Tax Bands Applied:</h4>
            <table>
                <thead>
                    <tr>
                        <th>Income Band</th>
                        <th>Rate</th>
                        <th class="amount">Amount in Band</th>
                        <th class="amount">Tax</th>
                    </tr>
                </thead>
                <tbody>
                    {tax_breakdown}
                    <tr class="total-row">
                        <td colspan="3"><strong>TOTAL TAX PAYABLE</strong></td>
                        <td class="amount"><strong>{tax_payable}</strong></td>
                    </tr>
                </tbody>
            </table>
            
            <div class="result-box {result_type}">
                <h3>{'REFUND DUE' if result_type == 'refund' else 'TAX PAYABLE' if result_type == 'additional' else 'TAX BALANCED'}</h3>
                <div class="result-amount">
                    {refund_amount if result_type == 'refund' else additional_tax if result_type == 'additional' else '₦0'}
                </div>
                <p>Effective Tax Rate: {effective_rate:.1f}%</p>
            </div>
            
            <div class="form-row">
                <span class="form-label">PAYE Already Deducted:</span>
                <span class="form-value">{paye_deducted}</span>
            </div>
            <div class="form-row">
                <span class="form-label">WHT Credits Available:</span>
                <span class="form-value">{wht_credits}</span>
            </div>
        </div>
        
        <div class="declaration">
            <h3>DECLARATION</h3>
            <p>I declare that the information provided in this return is true, complete, and correct to the best of my knowledge and belief.</p>
            <p>I understand that giving false information may lead to prosecution under the Nigeria Tax Act 2025.</p>
            
            <div class="signature-line">
                <div class="signature-box">
                    <p>Taxpayer's Signature</p>
                    <div></div>
                </div>
                <div class="signature-box">
                    <p>Date</p>
                    <div></div>
                </div>
            </div>
        </div>
        
        <div class="official-use">
            <h4>FOR OFFICIAL USE ONLY - NRS</h4>
            <div style="display: flex; justify-content: space-between;">
                <div>
                    <p>Received by: ____________________</p>
                    <p>Date: ____________________</p>
                </div>
                <div>
                    <p>Payment Reference: ____________________</p>
                    <p>Verification Code: ____________________</p>
                </div>
            </div>
        </div>
        
        <div class="footer">
            <p>Generated by Zero Mumu Tax App • NTA 2025 Compliant</p>
            <p>This is a tax preparation tool. Please verify all information before submission.</p>
            <p>Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
        </div>
    </div>
</body>
</html>
"""

    return html_template


def generate_cit_form(calculation, user) -> str:
    """Generate CIT NRS form pre-filled with calculation data"""
    input_data = calculation.input_data or {}
    result_data = calculation.result_data or {}

    # Safely get values
    def safe_get(data, key, default=""):
        val = data.get(key, default)
        if val is None:
            return default
        return str(val)

    def format_currency(val):
        try:
            num = float(val)
            return f"₦{num:,.0f}"
        except (ValueError, TypeError):
            return "₦0"

    # Get user info
    business_name = html.escape(input_data.get("business_name", ""))
    business_type = html.escape(input_data.get("business_type", ""))
    email = html.escape(user.email if user else "")
    phone = html.escape(user.phone if user else "")
    tin = "____________________"
    rc_number = "____________________"

    # Get values
    turnover = format_currency(input_data.get("turnover", 0))
    total_assets = format_currency(input_data.get("total_assets", 0))
    trading_profit = format_currency(input_data.get("trading_profit", 0))
    rental_income = format_currency(input_data.get("rental_income", 0))
    operating_expenses = format_currency(input_data.get("operating_expenses", 0))
    interest_expense = format_currency(input_data.get("interest_expense", 0))
    losses_brought_forward = format_currency(
        input_data.get("losses_brought_forward", 0)
    )
    wht_credits = format_currency(input_data.get("wht_credits", 0))

    # Get capital allowances
    industrial_building = format_currency(input_data.get("industrial_building", 0))
    plant_machinery = format_currency(input_data.get("plant_machinery", 0))
    furniture_fittings = format_currency(input_data.get("furniture_fittings", 0))
    motor_vehicle = format_currency(input_data.get("motor_vehicle", 0))

    # Calculate capital allowances
    ib_allowance = float(input_data.get("industrial_building", 0) or 0) * 0.1
    pm_allowance = float(input_data.get("plant_machinery", 0) or 0) * 0.2
    ff_allowance = float(input_data.get("furniture_fittings", 0) or 0) * 0.2
    mv_allowance = float(input_data.get("motor_vehicle", 0) or 0) * 0.2
    total_allowance = ib_allowance + pm_allowance + ff_allowance + mv_allowance

    capital_allowances = format_currency(total_allowance)

    # Get results
    pbt = format_currency(result_data.get("pbt", 0))
    assessable_profit = format_currency(result_data.get("assessable_profit", 0))
    company_tier = result_data.get("company_tier", "large")
    cit_rate = result_data.get("cit_rate", 30)
    cit = format_currency(result_data.get("cit", 0))
    levy_rate = result_data.get("levy_rate", 4)
    levy = format_currency(result_data.get("levy", 0))
    total_tax = format_currency(result_data.get("total_tax_payable", 0))

    current_year = datetime.now().year
    tax_year = current_year - 1

    html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NRS Companies Income Tax Form - Zero Mumu Tax</title>
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{
            font-family: 'Times New Roman', Times, serif;
            background: #ffffff;
            color: #000000;
            line-height: 1.5;
            padding: 20px;
        }}
        .container {{
            max-width: 1100px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }}
        .header {{
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 3px solid #008751;
        }}
        .header h1 {{
            color: #008751;
            font-size: 28px;
            margin-bottom: 5px;
        }}
        .header h2 {{
            color: #0B4F6C;
            font-size: 20px;
            font-weight: normal;
        }}
        .section {{
            margin-bottom: 30px;
            padding: 20px;
            background: #f9f9f9;
            border: 1px solid #ddd;
            border-radius: 8px;
        }}
        .section h3 {{
            color: #008751;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid #ddd;
        }}
        .form-row {{
            display: flex;
            margin-bottom: 15px;
            border-bottom: 1px dashed #ccc;
            padding-bottom: 8px;
        }}
        .form-label {{
            width: 250px;
            font-weight: 600;
            color: #555;
        }}
        .form-value {{
            flex: 1;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
        }}
        th {{
            background: #e0e0e0;
            padding: 10px;
            text-align: left;
            border: 1px solid #ccc;
        }}
        td {{
            padding: 8px 10px;
            border: 1px solid #ccc;
        }}
        .amount {{
            text-align: right;
        }}
        .total-row {{
            font-weight: bold;
            background: #f0f0f0;
        }}
        .company-badge {{
            display: inline-block;
            padding: 5px 15px;
            border-radius: 20px;
            font-size: 14px;
            font-weight: 600;
        }}
        .badge-small {{ background: #e8f5e9; color: #2E7D32; }}
        .badge-large {{ background: #ffebee; color: #B22222; }}
        .declaration {{
            margin-top: 30px;
            padding: 20px;
            border: 1px solid #000;
        }}
        .signature-line {{
            display: flex;
            justify-content: space-between;
            margin-top: 30px;
        }}
        .signature-box {{
            width: 200px;
        }}
        .signature-box div {{
            border-bottom: 1px solid #000;
            margin-top: 5px;
            height: 20px;
        }}
        .official-use {{
            margin-top: 30px;
            padding: 15px;
            background: #f0f0f0;
            border: 1px dashed #999;
        }}
        .footer {{
            margin-top: 40px;
            text-align: center;
            color: #666;
            font-size: 12px;
            border-top: 1px solid #ddd;
            padding-top: 20px;
        }}
        .print-btn {{
            position: fixed;
            top: 20px;
            right: 20px;
            background: #008751;
            color: white;
            border: none;
            border-radius: 4px;
            padding: 10px 20px;
            cursor: pointer;
            font-size: 14px;
            z-index: 1000;
        }}
        .print-btn:hover {{
            background: #006747;
        }}
        @media print {{
            .print-btn {{ display: none; }}
            body {{ padding: 0; }}
            .container {{ box-shadow: none; }}
        }}
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">🖨️ Print Form</button>
    
    <div class="container">
        <div class="header">
            <h1>NIGERIA REVENUE SERVICE</h1>
            <h2>COMPANIES INCOME TAX RETURN - FORM C</h2>
            <p>For the year of assessment {tax_year} (NTA 2025)</p>
        </div>
        
        <div class="section">
            <h3>SECTION A: COMPANY INFORMATION</h3>
            <div class="form-row">
                <span class="form-label">Company Name:</span>
                <span class="form-value">{business_name}</span>
            </div>
            <div class="form-row">
                <span class="form-label">Business Type:</span>
                <span class="form-value">{business_type}</span>
            </div>
            <div class="form-row">
                <span class="form-label">RC Number:</span>
                <span class="form-value">{rc_number}</span>
            </div>
            <div class="form-row">
                <span class="form-label">Tax Identification Number (TIN):</span>
                <span class="form-value">{tin}</span>
            </div>
            <div class="form-row">
                <span class="form-label">Email Address:</span>
                <span class="form-value">{email}</span>
            </div>
            <div class="form-row">
                <span class="form-label">Phone Number:</span>
                <span class="form-value">{phone}</span>
            </div>
        </div>
        
        <div class="section">
            <h3>SECTION B: FINANCIAL HIGHLIGHTS</h3>
            <table>
                <thead>
                    <tr>
                        <th>Description</th>
                        <th class="amount">Amount (₦)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Annual Turnover / Gross Receipts</td>
                        <td class="amount">{turnover}</td>
                    </tr>
                    <tr>
                        <td>Total Assets as at year end</td>
                        <td class="amount">{total_assets}</td>
                    </tr>
                    <tr>
                        <td>Trading Profit</td>
                        <td class="amount">{trading_profit}</td>
                    </tr>
                    <tr>
                        <td>Rental Income</td>
                        <td class="amount">{rental_income}</td>
                    </tr>
                    <tr>
                        <td>Operating Expenses</td>
                        <td class="amount">({operating_expenses})</td>
                    </tr>
                    <tr>
                        <td>Interest Expense</td>
                        <td class="amount">({interest_expense})</td>
                    </tr>
                    <tr class="total-row">
                        <td><strong>Profit Before Tax (PBT)</strong></td>
                        <td class="amount"><strong>{pbt}</strong></td>
                    </tr>
                </tbody>
            </table>
        </div>
        
        <div class="section">
            <h3>SECTION C: CAPITAL ALLOWANCES (NTA 2025)</h3>
            <table>
                <thead>
                    <tr>
                        <th>Asset Class</th>
                        <th class="amount">Cost (₦)</th>
                        <th>Rate</th>
                        <th class="amount">Allowance (₦)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Industrial Building</td>
                        <td class="amount">{industrial_building}</td>
                        <td>10%</td>
                        <td class="amount">{format_currency(ib_allowance)}</td>
                    </tr>
                    <tr>
                        <td>Plant & Machinery</td>
                        <td class="amount">{plant_machinery}</td>
                        <td>20%</td>
                        <td class="amount">{format_currency(pm_allowance)}</td>
                    </tr>
                    <tr>
                        <td>Furniture & Fittings</td>
                        <td class="amount">{furniture_fittings}</td>
                        <td>20%</td>
                        <td class="amount">{format_currency(ff_allowance)}</td>
                    </tr>
                    <tr>
                        <td>Motor Vehicle</td>
                        <td class="amount">{motor_vehicle}</td>
                        <td>20%</td>
                        <td class="amount">{format_currency(mv_allowance)}</td>
                    </tr>
                    <tr class="total-row">
                        <td colspan="3"><strong>TOTAL CAPITAL ALLOWANCES</strong></td>
                        <td class="amount"><strong>{capital_allowances}</strong></td>
                    </tr>
                </tbody>
            </table>
            
            <div class="form-row">
                <span class="form-label">Losses Brought Forward:</span>
                <span class="form-value">{losses_brought_forward}</span>
            </div>
        </div>
        
        <div class="section">
            <h3>SECTION D: TAX COMPUTATION</h3>
            
            <div class="form-row">
                <span class="form-label">Profit Before Tax:</span>
                <span class="form-value"><strong>{pbt}</strong></span>
            </div>
            <div class="form-row">
                <span class="form-label">Less: Capital Allowances:</span>
                <span class="form-value"><strong>({capital_allowances})</strong></span>
            </div>
            <div class="form-row">
                <span class="form-label">Less: Losses Brought Forward:</span>
                <span class="form-value"><strong>({losses_brought_forward})</strong></span>
            </div>
            <div class="form-row">
                <span class="form-label"><strong>ASSESSABLE PROFIT:</strong></span>
                <span class="form-value"><strong>{assessable_profit}</strong></span>
            </div>
            
            <div style="margin: 20px 0; text-align: center;">
                <span class="company-badge badge-{company_tier}">
                    {company_tier.upper()} COMPANY - {cit_rate}% CIT + {levy_rate}% DEVELOPMENT LEVY
                </span>
            </div>
            
            <table>
                <tbody>
                    <tr>
                        <td>Companies Income Tax ({cit_rate:.1f}%)</td>
                        <td class="amount">{cit}</td>
                    </tr>
                    <tr>
                        <td>Development Levy ({levy_rate:.1f}%)</td>
                        <td class="amount">{levy}</td>
                    </tr>
                    <tr>
                        <td>Less: WHT Credits</td>
                        <td class="amount">({wht_credits})</td>
                    </tr>
                    <tr class="total-row">
                        <td><strong>TOTAL TAX PAYABLE</strong></td>
                        <td class="amount"><strong>{total_tax}</strong></td>
                    </tr>
                </tbody>
            </table>
        </div>
        
        <div class="declaration">
            <h3>DECLARATION</h3>
            <p>I declare that the information provided in this return is true, complete, and correct to the best of my knowledge and belief.</p>
            <p>I understand that giving false information may lead to prosecution under the Nigeria Tax Act 2025.</p>
            
            <div class="signature-line">
                <div class="signature-box">
                    <p>Director's Signature</p>
                    <div></div>
                </div>
                <div class="signature-box">
                    <p>Date</p>
                    <div></div>
                </div>
            </div>
            <div class="signature-line">
                <div class="signature-box">
                    <p>Company Seal</p>
                    <div></div>
                </div>
                <div class="signature-box">
                    <p>For Official Use</p>
                    <div></div>
                </div>
            </div>
        </div>
        
        <div class="official-use">
            <h4>FOR OFFICIAL USE ONLY - NRS</h4>
            <div style="display: flex; justify-content: space-between;">
                <div>
                    <p>Received by: ____________________</p>
                    <p>Date: ____________________</p>
                </div>
                <div>
                    <p>Payment Reference: ____________________</p>
                    <p>Verification Code: ____________________</p>
                </div>
            </div>
        </div>
        
        <div class="footer">
            <p>Generated by Zero Mumu Tax App • NTA 2025 Compliant</p>
            <p>This is a tax preparation tool. Please verify all information before submission.</p>
            <p>Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
        </div>
    </div>
</body>
</html>
"""

    return html_template


def generate_generic_form(calculation, user, form_type: str) -> str:
    """Generate generic form for other calculator types"""
    input_data = calculation.input_data or {}
    result_data = calculation.result_data or {}

    html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NRS Tax Form - Zero Mumu Tax</title>
    <style>
        body {{ font-family: Arial, sans-serif; padding: 20px; }}
        .container {{ max-width: 800px; margin: 0 auto; }}
        .header {{ text-align: center; margin-bottom: 30px; }}
        .section {{ margin-bottom: 20px; padding: 15px; border: 1px solid #ddd; }}
        .footer {{ margin-top: 30px; text-align: center; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>NIGERIA REVENUE SERVICE</h1>
            <h2>{form_type.upper()} TAX WORKSHEET</h2>
        </div>
        
        <div class="section">
            <h3>Calculation Details</h3>
            <p><strong>Type:</strong> {calculation.calculator_type}</p>
            <p><strong>Date:</strong> {calculation.created_at.strftime('%Y-%m-%d %H:%M:%S')}</p>
            <p><strong>Tax Year:</strong> {calculation.tax_year}</p>
        </div>
        
        <div class="section">
            <h3>Input Data</h3>
            <pre>{str(input_data)[:500]}...</pre>
        </div>
        
        <div class="section">
            <h3>Result</h3>
            <pre>{str(result_data)[:500]}...</pre>
        </div>
        
        <div class="footer">
            <p>Generated by Zero Mumu Tax App • NTA 2025 Compliant</p>
            <p>Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
        </div>
    </div>
</body>
</html>
"""

    return html_template
