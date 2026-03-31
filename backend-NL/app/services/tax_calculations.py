# backend/app/services/tax_calculations.py
from flask import current_app
import logging
from typing import Dict, Any
from app.services.tax_constants import (
    PIT_TAX_BANDS,
    MICRO_COMPANY_TURNOVER_THRESHOLD,
    SMALL_COMPANY_TURNOVER_THRESHOLD,
    SMALL_COMPANY_ASSET_THRESHOLD,
    MICRO_CIT_RATE,
    SMALL_CIT_RATE,
    LARGE_CIT_RATE,
    DEVELOPMENT_LEVY_RATE,
    TERTIARY_EDUCATION_TAX_RATE,
    PROFESSIONAL_SERVICES,
    MINIMUM_WAGE,
    VAT_RATE,
    RENT_RELIEF_RATE,
    RENT_RELIEF_MAX,
)

logger = logging.getLogger(__name__)


def get_config_value(attr_name, default=None):
    """Safely get config value with fallback"""
    try:
        return current_app.config.get(attr_name, default)
    except (RuntimeError, AttributeError):
        # Fallback when outside app context - use constants
        fallback_map = {
            "PIT_TAX_BANDS": PIT_TAX_BANDS,
            "MICRO_COMPANY_TURNOVER_THRESHOLD": MICRO_COMPANY_TURNOVER_THRESHOLD,
            "SMALL_COMPANY_TURNOVER_THRESHOLD": SMALL_COMPANY_TURNOVER_THRESHOLD,
            "SMALL_COMPANY_ASSET_THRESHOLD": SMALL_COMPANY_ASSET_THRESHOLD,
            "MICRO_CIT_RATE": MICRO_CIT_RATE,
            "SMALL_CIT_RATE": SMALL_CIT_RATE,
            "LARGE_CIT_RATE": LARGE_CIT_RATE,
            "DEVELOPMENT_LEVY_RATE": DEVELOPMENT_LEVY_RATE,
            "TERTIARY_EDUCATION_TAX_RATE": TERTIARY_EDUCATION_TAX_RATE,
            "PROFESSIONAL_SERVICES": PROFESSIONAL_SERVICES,
            "MINIMUM_WAGE": MINIMUM_WAGE,
            "VAT_RATE": VAT_RATE,
            "RENT_RELIEF_RATE": RENT_RELIEF_RATE,
            "RENT_RELIEF_MAX": RENT_RELIEF_MAX,
            "PENSION_CONTRIBUTION_RATE": 0.08,
            "NHIS_CONTRIBUTION_RATE": 0.05,
            "NHF_CONTRIBUTION_RATE": 0.025,
            "CAPITAL_ALLOWANCE_RATES": {
                "industrial_building": 0.10,
                "non_industrial_building": 0.05,
                "plant_machinery": 0.20,
                "furniture_fittings": 0.20,
                "motor_vehicle": 0.20,
                "computer_equipment": 0.50,
                "research_development": 0.95,
            },
        }
        return fallback_map.get(attr_name, default)


def safe_float(value: Any, default: float = 0.0) -> float:
    """Safely convert any value to float"""
    if value is None:
        return default
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        cleaned = value.replace(",", "").replace(" ", "").strip()
        if not cleaned:
            return default
        try:
            return float(cleaned)
        except ValueError:
            return default
    return default


def calculate_progressive_tax(income: float) -> float:
    """Calculate tax using NTA 2025 progressive bands"""
    if income <= 0:
        return 0

    tax = 0
    remaining = income
    bands = get_config_value("PIT_TAX_BANDS", PIT_TAX_BANDS)

    for band in bands:
        if remaining <= 0:
            break

        band_upper = band.get("to") or band.get("max")
        if band_upper is None:
            band_upper = float("inf")

        band_lower = band.get("from", 0)
        taxable_in_band = min(remaining, band_upper - band_lower + 1)

        if taxable_in_band > 0:
            tax += taxable_in_band * band["rate"]
            remaining -= taxable_in_band

    return round(tax, 2)


def calculate_pit(data: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate Personal Income Tax with enhanced validation"""
    try:
        # Get config values
        min_wage = get_config_value("MINIMUM_WAGE", MINIMUM_WAGE)
        pension_rate = get_config_value("PENSION_CONTRIBUTION_RATE", 0.08)
        nhis_rate = get_config_value("NHIS_CONTRIBUTION_RATE", 0.05)
        nhf_rate = get_config_value("NHF_CONTRIBUTION_RATE", 0.025)
        rent_relief_rate = get_config_value("RENT_RELIEF_RATE", RENT_RELIEF_RATE)
        rent_relief_max = get_config_value("RENT_RELIEF_MAX", RENT_RELIEF_MAX)

        # Employment income
        employment_salary = safe_float(data.get("employment_salary"))
        employment_basic = safe_float(data.get("employment_basic"))
        employment_housing = safe_float(data.get("employment_housing"))
        employment_transport = safe_float(data.get("employment_transport"))
        employment_bonus = safe_float(data.get("employment_bonus"))

        # Business and other income
        business_profit = safe_float(data.get("business_profit"))
        pension_income = safe_float(data.get("pension_income"))
        rental_income = safe_float(data.get("rental_income"))
        dividend_income = safe_float(data.get("dividend_income"))
        interest_income = safe_float(data.get("interest_income"))
        other_income = safe_float(data.get("other_income_amount"))

        # Deductions
        pension_rsa = safe_float(data.get("pension_rsa"))
        nhis = safe_float(data.get("nhis"))
        nhf = safe_float(data.get("nhf"))
        rent_paid = safe_float(data.get("rent_paid"))
        paye_deducted = safe_float(data.get("paye_deducted"))
        wht_credits = safe_float(data.get("wht_credits"))

        # Calculate totals
        total_income = (
            employment_salary
            + employment_bonus
            + business_profit
            + pension_income
            + rental_income
            + dividend_income
            + interest_income
            + other_income
        )

        # Calculate deductions with NTA 2025 limits
        qualifying_income = employment_basic + employment_housing + employment_transport

        # Pension (max 8% of qualifying income)
        max_pension = qualifying_income * pension_rate
        actual_pension = min(pension_rsa, max_pension) if pension_rsa > 0 else 0

        # NHIS (max 5% of basic salary)
        max_nhis = employment_basic * nhis_rate
        actual_nhis = min(nhis, max_nhis) if nhis > 0 else 0

        # NHF (max 2.5% of basic salary)
        max_nhf = employment_basic * nhf_rate
        actual_nhf = min(nhf, max_nhf) if nhf > 0 else 0

        # Rent relief (20% of rent paid, max ₦500,000)
        rent_relief = min(rent_paid * rent_relief_rate, rent_relief_max)

        total_deductions = actual_pension + actual_nhis + actual_nhf + rent_relief
        chargeable_income = max(0, total_income - total_deductions)

        # Check minimum wage exemption
        if total_income <= min_wage:
            return {
                "success": True,
                "data": {
                    "exempt": True,
                    "minimum_wage": min_wage,
                    "total_income": total_income,
                    "tax_payable": 0,
                    "message": "Tax exempt - Minimum wage earner",
                },
            }

        # Calculate tax
        regular_tax = calculate_progressive_tax(chargeable_income)
        total_tax = max(0, regular_tax - wht_credits)

        # Determine result
        if paye_deducted > total_tax:
            refund = paye_deducted - total_tax
            additional = 0
            result_type = "refund"
        else:
            refund = 0
            additional = total_tax - paye_deducted
            result_type = "additional" if additional > 0 else "balanced"

        return {
            "success": True,
            "data": {
                "exempt": False,
                "total_income": round(total_income, 2),
                "total_deductions": round(total_deductions, 2),
                "chargeable_income": round(chargeable_income, 2),
                "tax_payable": round(total_tax, 2),
                "paye_deducted": round(paye_deducted, 2),
                "refund_amount": round(refund, 2),
                "additional_tax": round(additional, 2),
                "result_type": result_type,
                "effective_rate": (
                    round((total_tax / total_income * 100), 2)
                    if total_income > 0
                    else 0
                ),
                "deductions_breakdown": {
                    "pension": round(actual_pension, 2),
                    "nhis": round(actual_nhis, 2),
                    "nhf": round(actual_nhf, 2),
                    "rent_relief": round(rent_relief, 2),
                },
                "tax_bands_used": _get_applied_tax_bands(chargeable_income),
            },
        }
    except Exception as e:
        logger.error(f"PIT calculation error: {str(e)}", exc_info=True)
        return {"success": False, "error": "Tax calculation failed"}


def _get_applied_tax_bands(income: float) -> list:
    """Get which tax bands were applied for display"""
    bands = []
    remaining = income
    pit_bands = get_config_value("PIT_TAX_BANDS", PIT_TAX_BANDS)

    for band in pit_bands:
        if remaining <= 0:
            break

        band_upper = band["to"] if band["to"] else float("inf")
        band_lower = band["from"]
        band_amount = min(remaining, band_upper - band_lower + 1)

        if band_amount > 0:
            bands.append(
                {
                    "from": band_lower,
                    "to": band_upper if band_upper != float("inf") else None,
                    "rate": band["rate"] * 100,
                    "amount": band_amount,
                    "tax": band_amount * band["rate"],
                }
            )
        remaining -= band_amount

    return bands


def calculate_cit(data: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate Companies Income Tax with enhanced validation"""
    try:
        # Get config values
        micro_threshold = get_config_value(
            "MICRO_COMPANY_TURNOVER_THRESHOLD", MICRO_COMPANY_TURNOVER_THRESHOLD
        )
        small_turnover_threshold = get_config_value(
            "SMALL_COMPANY_TURNOVER_THRESHOLD", SMALL_COMPANY_TURNOVER_THRESHOLD
        )
        small_asset_threshold = get_config_value(
            "SMALL_COMPANY_ASSET_THRESHOLD", SMALL_COMPANY_ASSET_THRESHOLD
        )
        micro_rate = get_config_value("MICRO_CIT_RATE", MICRO_CIT_RATE)
        small_rate = get_config_value("SMALL_CIT_RATE", SMALL_CIT_RATE)
        large_rate = get_config_value("LARGE_CIT_RATE", LARGE_CIT_RATE)
        levy_rate = get_config_value("DEVELOPMENT_LEVY_RATE", DEVELOPMENT_LEVY_RATE)
        tet_rate = get_config_value(
            "TERTIARY_EDUCATION_TAX_RATE", TERTIARY_EDUCATION_TAX_RATE
        )
        professional_services = get_config_value(
            "PROFESSIONAL_SERVICES", PROFESSIONAL_SERVICES
        )

        # Extract data with safe conversion
        business_type = data.get("business_type", "trading")
        turnover = safe_float(data.get("turnover"))
        total_assets = safe_float(data.get("total_assets"))
        trading_profit = safe_float(data.get("trading_profit"))
        rental_income = safe_float(data.get("rental_income"))
        operating_expenses = safe_float(data.get("operating_expenses"))
        interest_expense = safe_float(data.get("interest_expense"))
        losses_brought_forward = safe_float(data.get("losses_brought_forward"))
        wht_credits = safe_float(data.get("wht_credits"))

        # Assets for capital allowances
        assets_data = {
            "industrial_building": safe_float(data.get("industrial_building")),
            "plant_machinery": safe_float(data.get("plant_machinery")),
            "furniture_fittings": safe_float(data.get("furniture_fittings")),
            "motor_vehicle": safe_float(data.get("motor_vehicle")),
        }

        # Calculate profit
        total_income = trading_profit + rental_income
        total_expenses = operating_expenses + interest_expense
        pbt = total_income - total_expenses
        profit_after_losses = max(0, pbt - losses_brought_forward)

        # Calculate capital allowances
        capital_allowance_result = calculate_capital_allowances(
            assets_data, profit_after_losses
        )
        capital_allowance = capital_allowance_result["restricted"]
        assessable_profit = max(0, profit_after_losses - capital_allowance)

        # Determine company tier
        is_professional = business_type in professional_services

        # Check if micro company (turnover < ₦25M)
        if turnover <= micro_threshold and not is_professional:
            company_tier = "micro"
            cit_rate = micro_rate
            levy_rate = 0
            tet_rate = 0
        # Check if small company (turnover < ₦100M, assets < ₦250M)
        elif (
            turnover <= small_turnover_threshold
            and total_assets <= small_asset_threshold
            and not is_professional
        ):
            company_tier = "small"
            cit_rate = small_rate
            levy_rate = 0
            tet_rate = 0
        else:
            company_tier = "large"
            cit_rate = large_rate
            levy_rate = levy_rate
            tet_rate = tet_rate

        cit = assessable_profit * cit_rate
        levy = assessable_profit * levy_rate
        tet = assessable_profit * tet_rate
        total_tax = max(0, cit + levy + tet - wht_credits)

        return {
            "success": True,
            "data": {
                "company_tier": company_tier,
                "total_income": round(total_income, 2),
                "total_expenses": round(total_expenses, 2),
                "pbt": round(pbt, 2),
                "assessable_profit": round(assessable_profit, 2),
                "cit_rate": cit_rate * 100,
                "cit": round(cit, 2),
                "levy_rate": levy_rate * 100,
                "levy": round(levy, 2),
                "tet_rate": tet_rate * 100,
                "tet": round(tet, 2),
                "total_tax_payable": round(total_tax, 2),
                "capital_allowances": round(capital_allowance, 2),
                "capital_allowances_detail": capital_allowance_result,
            },
        }
    except Exception as e:
        logger.error(f"CIT calculation error: {str(e)}", exc_info=True)
        return {"success": False, "error": "Tax calculation failed"}


def calculate_capital_allowances(
    assets_data: Dict[str, float], assessable_profit: float
) -> Dict[str, Any]:
    """Calculate capital allowances based on NTA 2025 rates"""
    rates = get_config_value(
        "CAPITAL_ALLOWANCE_RATES",
        {
            "industrial_building": 0.10,
            "non_industrial_building": 0.05,
            "plant_machinery": 0.20,
            "furniture_fittings": 0.20,
            "motor_vehicle": 0.20,
            "computer_equipment": 0.50,
            "research_development": 0.95,
        },
    )

    total_annual = 0
    breakdown = {}

    for asset_type, value in assets_data.items():
        if value > 0 and asset_type in rates:
            allowance = value * rates[asset_type]
            total_annual += allowance
            breakdown[asset_type] = {
                "cost": value,
                "rate": rates[asset_type] * 100,
                "allowance": allowance,
            }

    max_allowed = assessable_profit * (2 / 3) if assessable_profit > 0 else 0
    actual_allowance = min(total_annual, max_allowed) if max_allowed > 0 else 0

    return {
        "annual": round(total_annual, 2),
        "restricted": round(actual_allowance, 2),
        "excess": round(max(0, total_annual - max_allowed), 2),
        "breakdown": breakdown,
    }


def calculate_vat(data: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate Value Added Tax"""
    try:
        amount = safe_float(data.get("amount"))
        calc_type = data.get("calc_type", "net_to_gross")
        vat_rate = get_config_value("VAT_RATE", VAT_RATE)

        if calc_type == "net_to_gross":
            vat = amount * vat_rate
            gross = amount + vat
            return {
                "success": True,
                "data": {
                    "vat": round(vat, 2),
                    "gross": round(gross, 2),
                    "net": round(amount, 2),
                    "rate": vat_rate * 100,
                },
            }
        else:  # gross_to_net
            net = amount / (1 + vat_rate)
            vat = amount - net
            return {
                "success": True,
                "data": {
                    "vat": round(vat, 2),
                    "gross": round(amount, 2),
                    "net": round(net, 2),
                    "rate": vat_rate * 100,
                },
            }
    except Exception as e:
        logger.error(f"VAT calculation error: {str(e)}")
        return {"success": False, "error": "VAT calculation failed"}


def calculate_wht(data: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate Withholding Tax"""
    try:
        payer_type = data.get("payer_type", "company_to_company")
        transaction_type = data.get("transaction_type", "contract")
        amount = safe_float(data.get("amount", 1000000))

        rates = get_config_value(
            "WHT_RATES",
            {
                "contract": 0.05,
                "rent": 0.10,
                "interest": 0.10,
                "dividend": 0.10,
                "royalty": 0.10,
                "professional": 0.05,
                "directors_fees": 0.10,
                "management_fees": 0.10,
                "technical_fees": 0.10,
                "commission": 0.05,
                "construction": 0.05,
            },
        )

        rate = rates.get(transaction_type, 0.05)
        wht = amount * rate

        return {
            "success": True,
            "data": {
                "rate": rate * 100,
                "wht": round(wht, 2),
                "net": round(amount - wht, 2),
                "amount": round(amount, 2),
                "payer_type": payer_type,
                "transaction_type": transaction_type,
            },
        }
    except Exception as e:
        logger.error(f"WHT calculation error: {str(e)}")
        return {"success": False, "error": "WHT calculation failed"}


def calculate_rent_relief(data: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate Rent Relief"""
    try:
        rent = safe_float(data.get("rent"))
        rent_relief_rate = get_config_value("RENT_RELIEF_RATE", RENT_RELIEF_RATE)
        rent_relief_max = get_config_value("RENT_RELIEF_MAX", RENT_RELIEF_MAX)

        relief = min(rent * rent_relief_rate, rent_relief_max)
        return {
            "success": True,
            "data": {
                "rent": rent,
                "relief": relief,
                "max_relief": rent_relief_max,
                "is_capped": rent * rent_relief_rate > rent_relief_max,
                "potential_tax_saved": relief * 0.20,
            },
        }
    except Exception as e:
        logger.error(f"Rent relief calculation error: {str(e)}")
        return {"success": False, "error": "Rent relief calculation failed"}
