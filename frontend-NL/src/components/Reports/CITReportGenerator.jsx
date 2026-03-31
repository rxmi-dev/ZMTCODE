// frontend/src/components/Reports/CITReportGenerator.jsx
import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

const CITReportGenerator = ({ calculation, user, onClose, creditBalance, setCreditBalance }) => {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  // ===== SAFE NUMBER FORMATTER (NO NaN EVER!) =====
  const safeFormatCurrency = (value) => {
    if (value === null || value === undefined || value === '') return '₦0';
    
    let num;
    
    if (typeof value === 'string') {
      const cleaned = value.replace(/,/g, '').replace(/\s+/g, '').trim();
      if (cleaned === '') return '₦0';
      num = parseFloat(cleaned);
    } else if (typeof value === 'number') {
      num = value;
    } else {
      return '₦0';
    }
    
    if (isNaN(num) || !isFinite(num)) return '₦0';
    
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(num);
  };

  const generateReport = async () => {
    if (creditBalance < 5) {
      setError('Insufficient credits. You need 5 credits for a comprehensive report.');
      return;
    }

    // Validate setCreditBalance is a function
    if (typeof setCreditBalance !== 'function') {
      console.error('setCreditBalance is not a function:', setCreditBalance);
      setError('Credit balance update function not available');
      return;
    }

    setGenerating(true);
    setError('');

    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      setCreditBalance(prev => prev - 5);
      const reportHTML = generateHTMLReport();
      const blob = new Blob([reportHTML], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      console.error('Report generation failed:', err);
      setError('Failed to generate report. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const generateHTMLReport = () => {
    const date = new Date().toLocaleDateString('en-NG', {
      day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    const input = calculation.input || {};
    const result = calculation.result || {};
    const taxYear = new Date().getFullYear() - 1;

    // ===== SAFELY PARSE ALL VALUES =====
    const businessName = input.business_name || 'TEST COMPANY';
    const businessType = input.business_type || 'manufacturing';
    
    const turnover = safeFormatCurrency(input.turnover);
    const totalAssets = safeFormatCurrency(input.total_assets);
    
    let tradingProfit = '₦0';
    if (input.has_trading_profit === 'yes' && input.trading_profit) {
      tradingProfit = safeFormatCurrency(input.trading_profit);
    }
    
    let operatingExpenses = '₦0';
    if (input.has_operating_expenses === 'yes' && input.operating_expenses) {
      operatingExpenses = safeFormatCurrency(input.operating_expenses);
    }
    
    let rentalIncome = '₦0';
    if (input.has_rental_income === 'yes' && input.rental_income) {
      rentalIncome = safeFormatCurrency(input.rental_income);
    }
    
    let industrialBuilding = '₦0';
    let industrialBuildingAllowance = '₦0';
    if (input.has_industrial_building === 'yes' && input.industrial_building) {
      const cost = parseFloat(input.industrial_building.replace(/,/g, '')) || 0;
      industrialBuilding = safeFormatCurrency(cost);
      industrialBuildingAllowance = safeFormatCurrency(cost * 0.1);
    }
    
    let plantMachinery = '₦0';
    let plantMachineryAllowance = '₦0';
    if (input.has_plant_machinery === 'yes' && input.plant_machinery) {
      const cost = parseFloat(input.plant_machinery.replace(/,/g, '')) || 0;
      plantMachinery = safeFormatCurrency(cost);
      plantMachineryAllowance = safeFormatCurrency(cost * 0.2);
    }
    
    let furnitureFittings = '₦0';
    let furnitureFittingsAllowance = '₦0';
    if (input.has_furniture_fittings === 'yes' && input.furniture_fittings) {
      const cost = parseFloat(input.furniture_fittings.replace(/,/g, '')) || 0;
      furnitureFittings = safeFormatCurrency(cost);
      furnitureFittingsAllowance = safeFormatCurrency(cost * 0.2);
    }
    
    let motorVehicle = '₦0';
    let motorVehicleAllowance = '₦0';
    if (input.has_motor_vehicle === 'yes' && input.motor_vehicle) {
      const cost = parseFloat(input.motor_vehicle.replace(/,/g, '')) || 0;
      motorVehicle = safeFormatCurrency(cost);
      motorVehicleAllowance = safeFormatCurrency(cost * 0.2);
    }
    
    let lossesBroughtForward = '₦0';
    if (input.has_losses_brought_forward === 'yes' && input.losses_brought_forward) {
      lossesBroughtForward = safeFormatCurrency(input.losses_brought_forward);
    }
    
    let whtCredits = '₦0';
    if (input.has_wht_credits === 'yes' && input.wht_credits) {
      whtCredits = safeFormatCurrency(input.wht_credits);
    }
    
    const pbt = safeFormatCurrency(result.pbt);
    const assessableProfit = safeFormatCurrency(result.assessable_profit);
    const cit = safeFormatCurrency(result.cit);
    const levy = safeFormatCurrency(result.levy);
    const totalTax = safeFormatCurrency(result.total_tax_payable);
    const capitalAllowances = safeFormatCurrency(result.capital_allowances);
    
    const citRate = result.cit_rate || 0;
    const levyRate = result.levy_rate || 0;
    
    const companyTier = result.company_tier === 'small' ? 'Small Company (0% CIT)' : 'Large Company (30% CIT + 4% Levy)';
    const isSmall = result.company_tier === 'small';

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes">
    <title>Zero Mumu Tax - CIT Report & Filing Forms</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Times New Roman', Times, serif;
            background: #ffffff;
            color: #000000;
            line-height: 1.5;
            padding: 20px;
        }
        
        .print-button {
            position: fixed;
            top: 20px;
            right: 20px;
            background: #008751;
            color: white;
            border: none;
            border-radius: 4px;
            padding: 10px 20px;
            font-size: 14px;
            cursor: pointer;
            z-index: 1000;
        }
        
        .container {
            max-width: 1100px;
            margin: 0 auto;
            background: white;
            padding: 20px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        
        /* ZMT Header */
        .zmt-header {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 15px;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 3px solid #008751;
            text-align: center;
        }
        
        @media (min-width: 640px) {
            .zmt-header {
                flex-direction: row;
                text-align: left;
            }
        }
        
        .zmt-logo {
            width: 80px;
            height: 80px;
            flex-shrink: 0;
        }
        
        .zmt-title h1 {
            color: #008751;
            font-size: 24px;
            margin: 0 0 5px 0;
        }
        
        @media (min-width: 768px) {
            .zmt-title h1 {
                font-size: 28px;
            }
        }
        
        .zmt-title p {
            color: #666;
            margin: 0;
        }
        
        .ref-badge {
            display: inline-block;
            background: #f0f0f0;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            color: #008751;
            margin-top: 5px;
        }
        
        /* Sections */
        .section {
            margin-bottom: 30px;
            padding: 20px;
            background: #f9f9f9;
            border: 1px solid #ddd;
            border-radius: 8px;
            overflow-x: auto;
        }
        
        .section h2 {
            color: #008751;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 1px solid #ddd;
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 20px;
        }
        
        @media (min-width: 768px) {
            .section h2 {
                font-size: 24px;
            }
        }
        
        .section h3 {
            color: #0B4F6C;
            margin: 20px 0 10px 0;
            font-size: 18px;
        }
        
        .info-grid {
            display: grid;
            grid-template-columns: 1fr;
            gap: 10px;
        }
        
        @media (min-width: 640px) {
            .info-grid {
                grid-template-columns: repeat(2, 1fr);
                gap: 15px;
            }
        }
        
        .info-item {
            display: flex;
            flex-direction: column;
            padding: 8px 0;
            border-bottom: 1px dashed #ccc;
        }
        
        @media (min-width: 480px) {
            .info-item {
                flex-direction: row;
                justify-content: space-between;
            }
        }
        
        .info-label {
            font-weight: 600;
            color: #555;
            margin-bottom: 4px;
        }
        
        .info-value {
            font-weight: 500;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
            font-size: 14px;
        }
        
        @media (min-width: 768px) {
            table {
                font-size: 16px;
            }
        }
        
        th {
            background: #e0e0e0;
            padding: 10px 5px;
            text-align: left;
            border: 1px solid #ccc;
        }
        
        td {
            padding: 8px 5px;
            border: 1px solid #ccc;
        }
        
        /* Mobile-friendly tables */
        @media (max-width: 640px) {
            table, thead, tbody, th, td, tr {
                display: block;
            }
            
            thead tr {
                position: absolute;
                top: -9999px;
                left: -9999px;
            }
            
            tr {
                margin-bottom: 15px;
                border: 1px solid #ccc;
                border-radius: 4px;
                overflow: hidden;
            }
            
            td {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border: none;
                border-bottom: 1px solid #eee;
                padding: 10px;
            }
            
            td:last-child {
                border-bottom: none;
            }
            
            td:before {
                content: attr(data-label);
                font-weight: bold;
                margin-right: 10px;
                color: #555;
            }
        }
        
        .total-row {
            font-weight: bold;
            background: #f0f0f0;
        }
        
        .company-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            margin-bottom: 15px;
        }
        
        .badge-small {
            background: #e8f5e9;
            color: #2E7D32;
        }
        
        .badge-large {
            background: #ffebee;
            color: #B22222;
        }
        
        /* Form Section */
        .form-section {
            margin-top: 40px;
            padding: 20px;
            border: 2px solid #008751;
            border-radius: 8px;
            background: #fff;
        }
        
        .form-section h2 {
            color: #008751;
            text-align: center;
            margin-bottom: 30px;
            font-size: 20px;
        }
        
        .form-field {
            display: flex;
            flex-direction: column;
            margin-bottom: 15px;
            border-bottom: 1px dashed #999;
            padding-bottom: 5px;
        }
        
        @media (min-width: 640px) {
            .form-field {
                flex-direction: row;
            }
        }
        
        .form-label {
            font-weight: 600;
            width: 100%;
            margin-bottom: 4px;
        }
        
        @media (min-width: 640px) {
            .form-label {
                width: 200px;
                margin-bottom: 0;
            }
        }
        
        .form-value {
            flex: 1;
            word-break: break-word;
        }
        
        .declaration {
            margin-top: 30px;
            padding: 20px;
            border: 1px solid #000;
        }
        
        .signature-line {
            margin-top: 30px;
            display: flex;
            flex-direction: column;
            gap: 20px;
        }
        
        @media (min-width: 640px) {
            .signature-line {
                flex-direction: row;
                justify-content: space-between;
            }
        }
        
        .signature-box {
            width: 100%;
        }
        
        @media (min-width: 640px) {
            .signature-box {
                width: 200px;
            }
        }
        
        .signature-box div {
            border-bottom: 1px solid #000;
            margin-top: 5px;
            height: 20px;
        }
        
        .official-use {
            margin-top: 30px;
            padding: 15px;
            background: #f0f0f0;
            border: 1px dashed #999;
        }
        
        .official-use > div {
            display: flex;
            flex-direction: column;
            gap: 20px;
        }
        
        @media (min-width: 640px) {
            .official-use > div {
                flex-direction: row;
                gap: 40px;
            }
        }
        
        .disclaimer {
            background: #fff9e6;
            border: 1px solid #FFD700;
            border-radius: 8px;
            padding: 16px;
            margin: 30px 0;
            font-size: 13px;
            color: #666;
        }
        
        .footer {
            margin-top: 40px;
            text-align: center;
            color: #666;
            font-size: 12px;
            border-top: 1px solid #ddd;
            padding-top: 20px;
        }
        
        @media print {
            .print-button { display: none; }
            body { padding: 0; }
            .container { box-shadow: none; }
        }
    </style>
</head>
<body>
    <button class="print-button" onclick="window.print()">🖨️ Print Report</button>

    <div class="container">
        <!-- ZMT Header -->
        <div class="zmt-header">
            <div class="zmt-logo">
                <svg width="80" height="80" viewBox="0 0 200 200">
                    <circle cx="100" cy="100" r="90" fill="none" stroke="#008751" stroke-width="15"/>
                    <circle cx="100" cy="100" r="70" fill="#FFD700"/>
                    <text x="100" y="135" text-anchor="middle" fill="#4D3D1A" font-size="110" font-weight="900">₦</text>
                    <rect x="65" y="145" width="70" height="25" rx="5" fill="#006747"/>
                    <text x="100" y="163" text-anchor="middle" fill="white" font-size="18" font-weight="bold">ZMT</text>
                </svg>
            </div>
            <div class="zmt-title">
                <h1>ZERO MUMU TAX</h1>
                <p>Companies Income Tax Report & Filing Forms</p>
                <span class="ref-badge">NTA 2025 Compliant • Ref: ZMT-CIT-${Date.now().toString().slice(-8)}</span>
            </div>
        </div>

        <!-- Company Information -->
        <div class="section">
            <h2>🏢 Company Information</h2>
            <div class="info-grid">
                <div class="info-item"><span class="info-label">Business Name:</span> <span class="info-value">${businessName}</span></div>
                <div class="info-item"><span class="info-label">Business Type:</span> <span class="info-value">${businessType}</span></div>
                <div class="info-item"><span class="info-label">Annual Turnover:</span> <span class="info-value">${turnover}</span></div>
                <div class="info-item"><span class="info-label">Total Assets:</span> <span class="info-value">${totalAssets}</span></div>
                <div class="info-item"><span class="info-label">Years in Business:</span> <span class="info-value">${input.years_in_business || '1'} years</span></div>
                <div class="info-item"><span class="info-label">Classification:</span> <span class="info-value"><strong>${companyTier}</strong></span></div>
            </div>
        </div>

        <!-- Income & Expenses -->
        <div class="section">
            <h2>💰 Income & Expenses</h2>
            
            <h3>Income</h3>
            <table>
                <thead>
                    <tr><th>Description</th><th>Amount (₦)</th></tr>
                </thead>
                <tbody>
                    ${input.has_trading_profit === 'yes' ? `<tr><td data-label="Description">Trading Profit</td><td data-label="Amount (₦)">${tradingProfit}</td></tr>` : ''}
                    ${input.has_rental_income === 'yes' ? `<tr><td data-label="Description">Rental Income</td><td data-label="Amount (₦)">${rentalIncome}</td></tr>` : ''}
                </tbody>
            </table>

            <h3>Expenses</h3>
            <table>
                <thead>
                    <tr><th>Description</th><th>Amount (₦)</th></tr>
                </thead>
                <tbody>
                    ${input.has_operating_expenses === 'yes' ? `<tr><td data-label="Description">Operating Expenses</td><td data-label="Amount (₦)">${operatingExpenses}</td></tr>` : ''}
                </tbody>
            </table>

            <div class="total-row" style="padding: 10px; margin-top: 10px; text-align: right;">
                <strong>Profit Before Tax: ${pbt}</strong>
            </div>
        </div>

        <!-- Capital Allowances -->
        <div class="section">
            <h2>🏗️ Capital Allowances (NTA 2025)</h2>
            <table>
                <thead>
                    <tr><th>Asset Type</th><th>Cost (₦)</th><th>Rate</th><th>Allowance (₦)</th></tr>
                </thead>
                <tbody>
                    ${input.has_industrial_building === 'yes' ? `<tr><td data-label="Asset Type">Industrial Building</td><td data-label="Cost (₦)">${industrialBuilding}</td><td data-label="Rate">10%</td><td data-label="Allowance (₦)">${industrialBuildingAllowance}</td></tr>` : ''}
                    ${input.has_plant_machinery === 'yes' ? `<tr><td data-label="Asset Type">Plant & Machinery</td><td data-label="Cost (₦)">${plantMachinery}</td><td data-label="Rate">20%</td><td data-label="Allowance (₦)">${plantMachineryAllowance}</td></tr>` : ''}
                    ${input.has_furniture_fittings === 'yes' ? `<tr><td data-label="Asset Type">Furniture & Fittings</td><td data-label="Cost (₦)">${furnitureFittings}</td><td data-label="Rate">20%</td><td data-label="Allowance (₦)">${furnitureFittingsAllowance}</td></tr>` : ''}
                    ${input.has_motor_vehicle === 'yes' ? `<tr><td data-label="Asset Type">Motor Vehicle</td><td data-label="Cost (₦)">${motorVehicle}</td><td data-label="Rate">20%</td><td data-label="Allowance (₦)">${motorVehicleAllowance}</td></tr>` : ''}
                    <tr class="total-row"><td colspan="3" data-label="Total"><strong>Total Capital Allowances</strong></td><td data-label="Total Allowance"><strong>${capitalAllowances}</strong></td></tr>
                </tbody>
            </table>
        </div>

        <!-- Tax Calculation -->
        <div class="section">
            <h2>📊 Tax Calculation</h2>
            <table>
                <tbody>
                    <tr><td data-label="Description">Profit Before Tax</td><td data-label="Amount">${pbt}</td></tr>
                    <tr><td data-label="Description">Less: Capital Allowances</td><td data-label="Amount">${capitalAllowances}</td></tr>
                    ${lossesBroughtForward !== '₦0' ? `<tr><td data-label="Description">Less: Losses Brought Forward</td><td data-label="Amount">${lossesBroughtForward}</td></tr>` : ''}
                    <tr class="total-row"><td data-label="Description"><strong>Assessable Profit</strong></td><td data-label="Amount"><strong>${assessableProfit}</strong></td></tr>
                    <tr><td data-label="Description">CIT (${citRate}%)</td><td data-label="Amount">${cit}</td></tr>
                    <tr><td data-label="Description">Development Levy (${levyRate}%)</td><td data-label="Amount">${levy}</td></tr>
                    ${whtCredits !== '₦0' ? `<tr><td data-label="Description">Less: WHT Credits</td><td data-label="Amount">${whtCredits}</td></tr>` : ''}
                    <tr class="total-row"><td data-label="Description"><strong>TOTAL TAX PAYABLE</strong></td><td data-label="Amount"><strong>${totalTax}</strong></td></tr>
                </tbody>
            </table>
        </div>

        <!-- NRS Filing Form -->
        <div class="form-section">
            <h2>NIGERIA REVENUE SERVICE - COMPANY INCOME TAX FORM</h2>
            
            <h3>Section A: Company Details</h3>
            <div class="form-field"><span class="form-label">Company Name:</span> <span class="form-value">${businessName}</span></div>
            <div class="form-field"><span class="form-label">RC Number:</span> <span class="form-value">____________________</span></div>
            <div class="form-field"><span class="form-label">TIN:</span> <span class="form-value">____________________</span></div>
            <div class="form-field"><span class="form-label">Tax Year:</span> <span class="form-value">${taxYear}</span></div>
            <div class="form-field"><span class="form-label">Business Type:</span> <span class="form-value">${businessType}</span></div>

            <h3>Section B: Income Declaration</h3>
            <div class="form-field"><span class="form-label">Turnover/Sales:</span> <span class="form-value">${turnover}</span></div>
            <div class="form-field"><span class="form-label">Trading Profit:</span> <span class="form-value">${tradingProfit}</span></div>
            ${rentalIncome !== '₦0' ? `<div class="form-field"><span class="form-label">Rental Income:</span> <span class="form-value">${rentalIncome}</span></div>` : ''}

            <h3>Section C: Deductions & Allowances</h3>
            <div class="form-field"><span class="form-label">Operating Expenses:</span> <span class="form-value">${operatingExpenses}</span></div>
            <div class="form-field"><span class="form-label">Capital Allowances:</span> <span class="form-value">${capitalAllowances}</span></div>
            ${lossesBroughtForward !== '₦0' ? `<div class="form-field"><span class="form-label">Losses Brought Forward:</span> <span class="form-value">${lossesBroughtForward}</span></div>` : ''}

            <h3>Section D: Tax Computation</h3>
            <div class="form-field"><span class="form-label">Assessable Profit:</span> <span class="form-value">${assessableProfit}</span></div>
            <div class="form-field"><span class="form-label">CIT Payable:</span> <span class="form-value">${cit}</span></div>
            <div class="form-field"><span class="form-label">Development Levy:</span> <span class="form-value">${levy}</span></div>
            ${whtCredits !== '₦0' ? `<div class="form-field"><span class="form-label">WHT Credits:</span> <span class="form-value">${whtCredits}</span></div>` : ''}
            <div class="form-field" style="font-weight: bold;"><span class="form-label">TOTAL TAX DUE:</span> <span class="form-value">${totalTax}</span></div>

            <div class="declaration">
                <h3>Declaration</h3>
                <p>I declare that the information provided in this return is true, complete, and correct to the best of my knowledge and belief.</p>
                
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
                <h4>For Official Use Only - NRS</h4>
                <div>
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
        </div>

        <!-- Disclaimer -->
        <div class="disclaimer">
            <strong>📌 Important Notice:</strong> This document is a TAX PREPARATION TOOL generated by Zero Mumu Tax App based on the information you provided and calculations per the Nigeria Tax Act 2025 (NTA 2025). It is designed to help you prepare your tax return. This is NOT an official NRS form and cannot be submitted directly. Please transfer this information to the official NRS forms or consult a tax professional for official filing.
        </div>

        <!-- Footer -->
        <div class="footer">
            <p>Generated by Zero Mumu Tax App • 5 credits used • Ref: ZMT-CIT-${Date.now().toString().slice(-8)}</p>
            <p>© 2026 Zero Mumu Tax. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`;
  };

  return (
    <div className="modal-overlay">
      <div className="report-modal">
        <h2>Companies Income Tax Report</h2>
        <p className="subtitle">Generate your complete tax package (5 credits)</p>
        
        {error && <div className="error-message">⚠️ {error}</div>}

        <div className="preview-card">
          <h3>Your Report Includes:</h3>
          <ul className="feature-list">
            <li>✅ Detailed tax computation with all schedules</li>
            <li>✅ Capital allowances breakdown</li>
            <li>✅ NRS-compatible filing form</li>
            <li>✅ Company declaration section</li>
            <li>✅ Print-ready professional format</li>
          </ul>
        </div>

        <div className="credit-info">
          <span>Cost: 5 credits</span>
          <span className={creditBalance < 5 ? 'insufficient' : 'sufficient'}>
            Your balance: {creditBalance} credits
          </span>
        </div>

        <div className="action-buttons">
          <button className="secondary-btn" onClick={onClose}>Cancel</button>
          <button className="primary-btn" onClick={generateReport} disabled={generating || creditBalance < 3}>
            {generating ? 'Generating...' : 'Generate Report & Forms'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CITReportGenerator;