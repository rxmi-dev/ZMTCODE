# backend/tests/test_calculations.py
import pytest
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.tax_calculations import (
    calculate_pit,
    calculate_cit,
    calculate_vat,
    calculate_wht,
    calculate_rent_relief,
)


def test_pit_calculation_basic():
    """Test basic PIT calculation"""
    data = {
        "employment_salary": 5000000,
        "employment_basic": 3000000,
        "employment_housing": 1000000,
        "employment_transport": 600000,
        "business_profit": 2000000,
        "rent_paid": 1500000,
        "pension_rsa": 240000,
        "nhis": 150000,
        "nhf": 75000,
    }

    result = calculate_pit(data)
    assert result["success"] == True
    assert result["data"]["total_income"] > 0
    assert "tax_payable" in result["data"]  # FIXED: check key exists
    assert result["data"]["tax_payable"] > 0
    assert "deductions_breakdown" in result["data"]


def test_pit_minimum_wage_exemption():
    """Test incomes below minimum wage are exempt"""
    data = {
        "employment_salary": 70000 * 12 - 1,  # Just below minimum wage (₦840,000)
    }

    result = calculate_pit(data)
    assert result["success"] == True
    assert result["data"].get("exempt") == True
    assert "tax_payable" in result["data"]  # FIXED: check key exists


def test_pit_with_no_income():
    """Test PIT with zero income"""
    data = {}
    result = calculate_pit(data)
    assert result["success"] == True
    assert result["data"]["total_income"] == 0
    assert "tax_payable" in result["data"]  # FIXED: key now exists
    assert result["data"]["tax_payable"] == 0  # FIXED: no KeyError


def test_cit_small_company():
    """Test small company CIT (0%)"""
    data = {
        "business_name": "Test Small Ltd",
        "business_type": "trading",
        "turnover": 50000000,  # Below 100M
        "total_assets": 20000000,  # Below 250M
        "trading_profit": 10000000,
        "operating_expenses": 6000000,
    }

    result = calculate_cit(data)
    assert result["success"] == True
    assert result["data"]["company_tier"] == "small"
    assert result["data"]["total_tax_payable"] == 0


def test_cit_large_company():
    """Test large company CIT (30% + 4% levy)"""
    data = {
        "business_name": "Test Large Ltd",
        "business_type": "trading",
        "turnover": 200000000,  # Above 100M
        "total_assets": 300000000,  # Above 250M
        "trading_profit": 50000000,
        "operating_expenses": 20000000,
    }

    result = calculate_cit(data)
    assert result["success"] == True
    assert result["data"]["company_tier"] == "large"
    assert result["data"]["cit"] > 0
    assert result["data"]["levy"] > 0
    assert result["data"]["total_tax_payable"] > 0


def test_cit_with_capital_allowances():
    """Test CIT with capital allowances"""
    data = {
        "business_name": "Test Manufacturing Ltd",
        "business_type": "manufacturing",
        "turnover": 150000000,
        "total_assets": 200000000,
        "trading_profit": 30000000,
        "operating_expenses": 10000000,
        "industrial_building": 50000000,
        "plant_machinery": 20000000,
        "furniture_fittings": 5000000,
        "motor_vehicle": 10000000,
    }

    result = calculate_cit(data)
    assert result["success"] == True
    assert result["data"]["capital_allowances"] > 0
    assert "capital_allowances_detail" in result["data"]


def test_vat_calculation_net_to_gross():
    """Test VAT calculation from net to gross"""
    data = {"amount": 100000, "calc_type": "net_to_gross"}

    result = calculate_vat(data)
    assert result["success"] == True
    assert result["data"]["vat"] == 7500  # 7.5% of 100,000
    assert result["data"]["gross"] == 107500


def test_vat_calculation_gross_to_net():
    """Test VAT calculation from gross to net"""
    data = {"amount": 107500, "calc_type": "gross_to_net"}

    result = calculate_vat(data)
    assert result["success"] == True
    assert round(result["data"]["net"]) == 100000
    assert round(result["data"]["vat"]) == 7500


def test_wht_calculation():
    """Test WHT calculation"""
    data = {
        "payer_type": "company_to_company",
        "transaction_type": "contract",
        "amount": 1000000,
    }

    result = calculate_wht(data)
    assert result["success"] == True
    assert result["data"]["rate"] == 5  # 5%
    assert result["data"]["wht"] == 50000
    assert result["data"]["net"] == 950000


def test_rent_relief_calculation():
    """Test rent relief calculation"""
    data = {"rent": 2000000}

    result = calculate_rent_relief(data)
    assert result["success"] == True
    assert result["data"]["relief"] == 400000  # 20% of 2M
    assert result["data"]["is_capped"] == False


def test_rent_relief_capped():
    """Test rent relief cap (₦500,000)"""
    data = {"rent": 3000000}  # 20% = 600,000, capped at 500,000

    result = calculate_rent_relief(data)
    assert result["success"] == True
    assert result["data"]["relief"] == 500000
    assert result["data"]["is_capped"] == True
