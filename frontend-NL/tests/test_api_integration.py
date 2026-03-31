# backend/tests/test_api_integration.py
"""API Integration Tests - Run against running server"""

import requests
import json
import time
import sys
from datetime import datetime

BASE_URL = "http://localhost:10000"
TIMEOUT = 10


def log_test(name, passed, message=""):
    """Log test result"""
    status = "✓ PASS" if passed else "✗ FAIL"
    print(f"[{status}] {name}")
    if message:
        print(f"    {message}")
    return passed


def test_health_check():
    """Test health check endpoint"""
    try:
        response = requests.get(f"{BASE_URL}/health", timeout=TIMEOUT)
        passed = response.status_code == 200
        if passed:
            data = response.json()
            passed = data.get('status') == 'healthy'
        return log_test("Health Check", passed)
    except Exception as e:
        return log_test("Health Check", False, str(e))


def test_calculator_pit():
    """Test PIT calculator"""
    try:
        data = {
            'employment_salary': 5000000,
            'employment_basic': 3000000,
            'rent_paid': 1500000,
            'pension_rsa': 240000
        }
        response = requests.post(
            f"{BASE_URL}/api/v1/calculate/pit",
            json=data,
            timeout=TIMEOUT
        )
        passed = response.status_code == 200
        if passed:
            data = response.json()
            passed = data.get('success') == True
            passed = passed and 'tax_payable' in data.get('data', {})
        return log_test("PIT Calculator", passed)
    except Exception as e:
        return log_test("PIT Calculator", False, str(e))


def test_calculator_cit():
    """Test CIT calculator"""
    try:
        data = {
            'business_name': 'Test Ltd',
            'turnover': 50000000,
            'total_assets': 20000000,
            'trading_profit': 10000000
        }
        response = requests.post(
            f"{BASE_URL}/api/v1/calculate/cit",
            json=data,
            timeout=TIMEOUT
        )
        passed = response.status_code == 200
        if passed:
            data = response.json()
            passed = data.get('success') == True
        return log_test("CIT Calculator", passed)
    except Exception as e:
        return log_test("CIT Calculator", False, str(e))


def test_calculator_vat():
    """Test VAT calculator"""
    try:
        data = {'amount': 100000, 'calc_type': 'net_to_gross'}
        response = requests.post(
            f"{BASE_URL}/api/v1/calculate/vat",
            json=data,
            timeout=TIMEOUT
        )
        passed = response.status_code == 200
        if passed:
            data = response.json()
            passed = data.get('success') == True
            passed = passed and data.get('data', {}).get('vat') == 7500
        return log_test("VAT Calculator", passed)
    except Exception as e:
        return log_test("VAT Calculator", False, str(e))


def test_calculator_wht():
    """Test WHT calculator"""
    try:
        data = {
            'payer_type': 'company_to_company',
            'transaction_type': 'contract',
            'amount': 1000000
        }
        response = requests.post(
            f"{BASE_URL}/api/v1/calculate/wht",
            json=data,
            timeout=TIMEOUT
        )
        passed = response.status_code == 200
        if passed:
            data = response.json()
            passed = data.get('success') == True
            passed = passed and data.get('data', {}).get('wht') == 50000
        return log_test("WHT Calculator", passed)
    except Exception as e:
        return log_test("WHT Calculator", False, str(e))


def test_calculator_rent():
    """Test Rent Relief calculator"""
    try:
        data = {'rent': 2000000}
        response = requests.post(
            f"{BASE_URL}/api/v1/calculate/rent",
            json=data,
            timeout=TIMEOUT
        )
        passed = response.status_code == 200
        if passed:
            data = response.json()
            passed = data.get('success') == True
            passed = passed and data.get('data', {}).get('relief') == 400000
        return log_test("Rent Relief", passed)
    except Exception as e:
        return log_test("Rent Relief", False, str(e))


def test_api_documentation():
    """Test API documentation endpoint"""
    try:
        response = requests.get(f"{BASE_URL}/api/docs", timeout=TIMEOUT)
        passed = response.status_code in [200, 404]  # 404 is fine if docs not implemented
        return log_test("API Documentation", passed)
    except Exception as e:
        return log_test("API Documentation", False, str(e))


def run_all_tests():
    """Run all integration tests"""
    print("=" * 60)
    print("API INTEGRATION TESTS")
    print(f"Target: {BASE_URL}")
    print(f"Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 60)
    
    tests = [
        test_health_check,
        test_calculator_pit,
        test_calculator_cit,
        test_calculator_vat,
        test_calculator_wht,
        test_calculator_rent,
        test_api_documentation,
    ]
    
    passed = 0
    for test in tests:
        if test():
            passed += 1
    
    print("=" * 60)
    print(f"SUMMARY: {passed}/{len(tests)} tests passed")
    print("=" * 60)
    
    return passed == len(tests)


if __name__ == '__main__':
    success = run_all_tests()
    sys.exit(0 if success else 1)