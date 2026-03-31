# backend/app/services/report_service.py
from datetime import datetime, date
from typing import List, Dict, Any, Tuple
import html
from app.services.tax_calculations import safe_float


def generate_monthly_report(
    user_id: int, year: int, month: int, entries: List, calculations: List
) -> Tuple[str, Dict]:
    """Generate monthly tax report HTML"""

    month_name = datetime(year, month, 1).strftime("%B")

    # Calculate totals
    total_sales = sum((e.sales or 0) + (e.other_income or 0) for e in entries)
    total_expenses = sum(e.total_business_expenses or 0 for e in entries)
    total_profit = sum(e.profit or 0 for e in entries)
    total_tax = sum(e.estimated_tax or 0 for e in entries)

    # Daily breakdown
    daily_data = []
    for entry in entries:
        daily_data.append(
            {
                "date": entry.entry_date.strftime("%Y-%m-%d"),
                "sales": (entry.sales or 0) + (entry.other_income or 0),
                "expenses": entry.total_business_expenses or 0,
                "profit": entry.profit or 0,
                "tax": entry.estimated_tax or 0,
            }
        )

    # Calculate VAT
    vat_collected = total_sales * 0.075
    vat_paid = total_expenses * 0.075
    vat_payable = max(0, vat_collected - vat_paid)

    # Calculate WHT
    wht_deducted = total_profit * 0.05 if total_profit > 0 else 0

    # Get calculation summary
    pit_count = len([c for c in calculations if c.calculator_type == "pit"])
    cit_count = len([c for c in calculations if c.calculator_type == "cit"])

    # Format currency
    def format_currency(val):
        return f"₦{val:,.0f}"

    # Build HTML
    html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Monthly Tax Report - {month_name} {year}</title>
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            background: #f5f5f5;
            color: #333;
            line-height: 1.6;
            padding: 20px;
        }}
        .container {{
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #008751, #00A36C);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            font-size: 28px;
            margin-bottom: 10px;
        }}
        .header h2 {{
            font-size: 20px;
            font-weight: normal;
            opacity: 0.9;
        }}
        .content {{
            padding: 30px;
        }}
        .summary-cards {{
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 20px;
            margin-bottom: 30px;
        }}
        .card {{
            background: #f8f9fa;
            border-radius: 12px;
            padding: 20px;
            text-align: center;
            border: 1px solid #e9ecef;
        }}
        .card .label {{
            color: #6c757d;
            font-size: 14px;
            margin-bottom: 10px;
        }}
        .card .value {{
            font-size: 24px;
            font-weight: 700;
            color: #008751;
        }}
        .section {{
            margin-bottom: 30px;
        }}
        .section h3 {{
            color: #008751;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 2px solid #e9ecef;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }}
        th {{
            background: #f8f9fa;
            padding: 12px;
            text-align: left;
            font-weight: 600;
            color: #495057;
            border-bottom: 2px solid #dee2e6;
        }}
        td {{
            padding: 10px 12px;
            border-bottom: 1px solid #e9ecef;
        }}
        .amount {{
            text-align: right;
            font-family: monospace;
        }}
        .total-row {{
            background: #f8f9fa;
            font-weight: 700;
        }}
        .tax-box {{
            background: #fff3cd;
            border: 1px solid #ffeeba;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }}
        .tax-box h4 {{
            color: #856404;
            margin-bottom: 10px;
        }}
        .tax-row {{
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px dashed #ffeeba;
        }}
        .footer {{
            text-align: center;
            padding: 20px;
            background: #f8f9fa;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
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
            body {{ background: white; padding: 0; }}
            .container {{ box-shadow: none; }}
        }}
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">🖨️ Print Report</button>
    
    <div class="container">
        <div class="header">
            <h1>Zero Mumu Tax</h1>
            <h2>Monthly Tax Report - {month_name} {year}</h2>
        </div>
        
        <div class="content">
            <div class="summary-cards">
                <div class="card">
                    <div class="label">Total Sales</div>
                    <div class="value">{format_currency(total_sales)}</div>
                </div>
                <div class="card">
                    <div class="label">Total Expenses</div>
                    <div class="value">{format_currency(total_expenses)}</div>
                </div>
                <div class="card">
                    <div class="label">Net Profit</div>
                    <div class="value">{format_currency(total_profit)}</div>
                </div>
                <div class="card">
                    <div class="label">Est. Tax</div>
                    <div class="value">{format_currency(total_tax)}</div>
                </div>
            </div>
            
            <div class="section">
                <h3>Daily Breakdown</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th class="amount">Sales</th>
                            <th class="amount">Expenses</th>
                            <th class="amount">Profit</th>
                            <th class="amount">Est. Tax</th>
                        </tr>
                    </thead>
                    <tbody>
"""

    # Add daily rows
    for day in daily_data:
        html_template += f"""
                        <tr>
                            <td>{day['date']}</td>
                            <td class="amount">{format_currency(day['sales'])}</td>
                            <td class="amount">{format_currency(day['expenses'])}</td>
                            <td class="amount">{format_currency(day['profit'])}</td>
                            <td class="amount">{format_currency(day['tax'])}</td>
                        </tr>"""

    html_template += f"""
                        <tr class="total-row">
                            <td><strong>TOTAL</strong></td>
                            <td class="amount"><strong>{format_currency(total_sales)}</strong></td>
                            <td class="amount"><strong>{format_currency(total_expenses)}</strong></td>
                            <td class="amount"><strong>{format_currency(total_profit)}</strong></td>
                            <td class="amount"><strong>{format_currency(total_tax)}</strong></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div class="section">
                <h3>Tax Summary</h3>
                
                <div class="tax-box">
                    <h4>Value Added Tax (VAT) - 7.5%</h4>
                    <div class="tax-row">
                        <span>VAT Collected on Sales:</span>
                        <span>{format_currency(vat_collected)}</span>
                    </div>
                    <div class="tax-row">
                        <span>VAT Paid on Expenses:</span>
                        <span>({format_currency(vat_paid)})</span>
                    </div>
                    <div class="tax-row" style="font-weight: 700;">
                        <span>VAT Payable (due 21st next month):</span>
                        <span>{format_currency(vat_payable)}</span>
                    </div>
                </div>
                
                <div class="tax-box">
                    <h4>Withholding Tax (WHT) - 5%</h4>
                    <div class="tax-row">
                        <span>WHT on Profit (approx):</span>
                        <span>{format_currency(wht_deducted)}</span>
                    </div>
                </div>
            </div>
            
            <div class="section">
                <h3>Calculations Summary</h3>
                <table>
                    <tr>
                        <td>PIT Calculations:</td>
                        <td class="amount">{pit_count}</td>
                    </tr>
                    <tr>
                        <td>CIT Calculations:</td>
                        <td class="amount">{cit_count}</td>
                    </tr>
                    <tr>
                        <td>Total Calculations:</td>
                        <td class="amount">{len(calculations)}</td>
                    </tr>
                </table>
            </div>
            
            <div class="section">
                <h3>Annual Projection</h3>
                <p>Based on {len(entries)} days of data ({len(entries)/30*100:.1f}% of month):</p>
                <table>
                    <tr>
                        <td>Projected Annual Profit:</td>
                        <td class="amount">{format_currency(total_profit * 12)}</td>
                    </tr>
                    <tr>
                        <td>Projected Annual Tax:</td>
                        <td class="amount">{format_currency(total_tax * 12)}</td>
                    </tr>
                </table>
            </div>
        </div>
        
        <div class="footer">
            <p>Generated by Zero Mumu Tax App • NTA 2025 Compliant</p>
            <p>Report generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
            <p>This is an estimate. Always consult a tax professional.</p>
        </div>
    </div>
</body>
</html>
"""

    report_data = {
        "total_sales": total_sales,
        "total_expenses": total_expenses,
        "total_profit": total_profit,
        "total_tax": total_tax,
        "vat_payable": vat_payable,
        "wht_deducted": wht_deducted,
        "days_recorded": len(entries),
    }

    return html_template, report_data


def generate_annual_report(
    user_id: int, year: int, entries: List, calculations: List
) -> Tuple[str, Dict]:
    """Generate annual tax report HTML"""

    # Calculate totals
    total_sales = sum((e.sales or 0) + (e.other_income or 0) for e in entries)
    total_expenses = sum(e.total_business_expenses or 0 for e in entries)
    total_profit = sum(e.profit or 0 for e in entries)
    total_tax = sum(e.estimated_tax or 0 for e in entries)

    # Monthly breakdown
    monthly_data = []
    for month in range(1, 13):
        month_entries = [e for e in entries if e.entry_date.month == month]
        if month_entries:
            month_sales = sum(
                (e.sales or 0) + (e.other_income or 0) for e in month_entries
            )
            month_profit = sum(e.profit or 0 for e in month_entries)
            month_tax = sum(e.estimated_tax or 0 for e in month_entries)
            monthly_data.append(
                {
                    "month": datetime(year, month, 1).strftime("%B"),
                    "sales": month_sales,
                    "profit": month_profit,
                    "tax": month_tax,
                    "days": len(month_entries),
                }
            )

    # Get PIT/CIT calculations for the year
    pit_calcs = [
        c for c in calculations if c.calculator_type == "pit" and c.tax_year == year
    ]
    cit_calcs = [
        c for c in calculations if c.calculator_type == "cit" and c.tax_year == year
    ]

    # Calculate tax efficiency
    tax_efficiency = (total_tax / total_profit * 100) if total_profit > 0 else 0

    def format_currency(val):
        return f"₦{val:,.0f}"

    html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Annual Tax Report - {year}</title>
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            background: #f5f5f5;
            color: #333;
            line-height: 1.6;
            padding: 20px;
        }}
        .container {{
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #008751, #00A36C);
            color: white;
            padding: 40px;
            text-align: center;
        }}
        .header h1 {{
            font-size: 32px;
            margin-bottom: 10px;
        }}
        .header h2 {{
            font-size: 24px;
            font-weight: normal;
            opacity: 0.9;
        }}
        .content {{
            padding: 40px;
        }}
        .year-summary {{
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin-bottom: 40px;
        }}
        .year-card {{
            background: linear-gradient(135deg, #f8f9fa, #e9ecef);
            border-radius: 12px;
            padding: 25px;
            text-align: center;
        }}
        .year-card .label {{
            color: #495057;
            font-size: 16px;
            margin-bottom: 10px;
        }}
        .year-card .value {{
            font-size: 32px;
            font-weight: 700;
            color: #008751;
        }}
        .section {{
            margin-bottom: 40px;
        }}
        .section h3 {{
            color: #008751;
            font-size: 24px;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #e9ecef;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
        }}
        th {{
            background: #f8f9fa;
            padding: 15px;
            text-align: left;
            font-weight: 600;
            color: #495057;
            border-bottom: 2px solid #dee2e6;
        }}
        td {{
            padding: 12px 15px;
            border-bottom: 1px solid #e9ecef;
        }}
        .amount {{
            text-align: right;
            font-family: monospace;
        }}
        .total-row {{
            background: #f8f9fa;
            font-weight: 700;
        }}
        .footer {{
            text-align: center;
            padding: 20px;
            background: #f8f9fa;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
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
        @media print {{
            .print-btn {{ display: none; }}
        }}
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">🖨️ Print Report</button>
    
    <div class="container">
        <div class="header">
            <h1>Zero Mumu Tax</h1>
            <h2>Annual Tax Report - {year}</h2>
        </div>
        
        <div class="content">
            <div class="year-summary">
                <div class="year-card">
                    <div class="label">Total Income</div>
                    <div class="value">{format_currency(total_sales)}</div>
                </div>
                <div class="year-card">
                    <div class="label">Total Expenses</div>
                    <div class="value">{format_currency(total_expenses)}</div>
                </div>
                <div class="year-card">
                    <div class="label">Net Profit</div>
                    <div class="value">{format_currency(total_profit)}</div>
                </div>
            </div>
            
            <div class="section">
                <h3>Monthly Breakdown</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Month</th>
                            <th class="amount">Sales</th>
                            <th class="amount">Profit</th>
                            <th class="amount">Est. Tax</th>
                            <th class="amount">Days Tracked</th>
                        </tr>
                    </thead>
                    <tbody>
"""

    for month in monthly_data:
        html_template += f"""
                        <tr>
                            <td>{month['month']}</td>
                            <td class="amount">{format_currency(month['sales'])}</td>
                            <td class="amount">{format_currency(month['profit'])}</td>
                            <td class="amount">{format_currency(month['tax'])}</td>
                            <td class="amount">{month['days']}</td>
                        </tr>"""

    html_template += f"""
                        <tr class="total-row">
                            <td><strong>TOTAL</strong></td>
                            <td class="amount"><strong>{format_currency(total_sales)}</strong></td>
                            <td class="amount"><strong>{format_currency(total_profit)}</strong></td>
                            <td class="amount"><strong>{format_currency(total_tax)}</strong></td>
                            <td class="amount"><strong>{len(entries)}</strong></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div class="section">
                <h3>Tax Analysis</h3>
                <table>
                    <tr>
                        <td>Total Estimated Tax:</td>
                        <td class="amount">{format_currency(total_tax)}</td>
                    </tr>
                    <tr>
                        <td>Effective Tax Rate:</td>
                        <td class="amount">{tax_efficiency:.1f}%</td>
                    </tr>
                    <tr>
                        <td>PIT Calculations:</td>
                        <td class="amount">{len(pit_calcs)}</td>
                    </tr>
                    <tr>
                        <td>CIT Calculations:</td>
                        <td class="amount">{len(cit_calcs)}</td>
                    </tr>
                </table>
            </div>
        </div>
        
        <div class="footer">
            <p>Generated by Zero Mumu Tax App • NTA 2025 Compliant</p>
            <p>Report generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
            <p>This is an estimate based on your daily entries and calculations.</p>
        </div>
    </div>
</body>
</html>
"""

    report_data = {
        "total_sales": total_sales,
        "total_expenses": total_expenses,
        "total_profit": total_profit,
        "total_tax": total_tax,
        "tax_efficiency": tax_efficiency,
        "days_tracked": len(entries),
    }

    return html_template, report_data


def generate_pdf_report(calculation) -> bytes:
    """
    Generate PDF report from calculation
    Note: This is a placeholder. In production, use weasyprint or pdfkit
    """
    # For now, return HTML as bytes
    from app.services.nrs_service import generate_pit_form, generate_cit_form

    if calculation.calculator_type == "pit":
        html = generate_pit_form(calculation, None)
    elif calculation.calculator_type == "cit":
        html = generate_cit_form(calculation, None)
    else:
        html = f"<html><body><h1>{calculation.calculator_type} Calculation</h1><pre>{calculation.result_data}</pre></body></html>"

    return html.encode("utf-8")
