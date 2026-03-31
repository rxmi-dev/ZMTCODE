# backend/app/services/payment.py
import requests
import json
import hmac
import hashlib
from typing import Dict, Any, Optional
from flask import current_app
import logging

logger = logging.getLogger(__name__)


def process_payment(
    amount: float,
    email: str,
    reference: str,
    metadata: Optional[Dict] = None,
    gateway: str = "paystack",
) -> Dict[str, Any]:
    """
    Process payment through selected gateway
    Returns payment initialization data
    """
    if gateway == "paystack":
        return initialize_paystack_payment(amount, email, reference, metadata)
    elif gateway == "flutterwave":
        return initialize_flutterwave_payment(amount, email, reference, metadata)
    else:
        raise ValueError(f"Unsupported payment gateway: {gateway}")


def verify_payment(reference: str, gateway: str = "paystack") -> Dict[str, Any]:
    """Verify payment status with gateway"""
    if gateway == "paystack":
        return verify_paystack_payment(reference)
    elif gateway == "flutterwave":
        return verify_flutterwave_payment(reference)
    else:
        raise ValueError(f"Unsupported payment gateway: {gateway}")


# ========== PAYSTACK ==========


def initialize_paystack_payment(
    amount: float,
    email: str,
    reference: str,
    metadata: Optional[Dict] = None,
    callback_url: Optional[str] = None,
) -> Dict[str, Any]:
    """Initialize Paystack payment"""
    try:
        secret_key = current_app.config["PAYSTACK_SECRET_KEY"]
        if not secret_key:
            raise ValueError("Paystack secret key not configured")

        url = "https://api.paystack.co/transaction/initialize"

        headers = {
            "Authorization": f"Bearer {secret_key}",
            "Content-Type": "application/json",
        }

        # Paystack amount is in kobo (multiply by 100)
        payload = {
            "amount": int(amount * 100),
            "email": email,
            "reference": reference,
            "metadata": metadata or {},
            "currency": "NGN",
        }

        if callback_url:
            payload["callback_url"] = callback_url

        response = requests.post(url, headers=headers, json=payload, timeout=30)
        response.raise_for_status()

        data = response.json()

        if data["status"]:
            return {
                "success": True,
                "authorization_url": data["data"]["authorization_url"],
                "reference": data["data"]["reference"],
                "access_code": data["data"].get("access_code"),
            }
        else:
            logger.error(f"Paystack error: {data.get('message')}")
            return {
                "success": False,
                "error": data.get("message", "Payment initialization failed"),
            }

    except requests.exceptions.RequestException as e:
        logger.error(f"Paystack request error: {str(e)}")
        return {"success": False, "error": "Payment gateway connection failed"}
    except Exception as e:
        logger.error(f"Paystack initialization error: {str(e)}")
        return {"success": False, "error": "Payment initialization failed"}


def verify_paystack_payment(reference: str) -> Dict[str, Any]:
    """Verify Paystack payment"""
    try:
        secret_key = current_app.config["PAYSTACK_SECRET_KEY"]
        if not secret_key:
            raise ValueError("Paystack secret key not configured")

        url = f"https://api.paystack.co/transaction/verify/{reference}"

        headers = {
            "Authorization": f"Bearer {secret_key}",
            "Content-Type": "application/json",
        }

        response = requests.get(url, headers=headers, timeout=30)
        response.raise_for_status()

        data = response.json()

        if data["status"] and data["data"]["status"] == "success":
            return {
                "success": True,
                "status": "success",
                "amount": data["data"]["amount"] / 100,  # Convert back from kobo
                "reference": data["data"]["reference"],
                "paid_at": data["data"]["paid_at"],
                "channel": data["data"]["channel"],
                "transaction_id": data["data"]["id"],
            }
        else:
            return {
                "success": False,
                "status": data["data"]["status"],
                "error": data.get("message", "Payment verification failed"),
            }

    except requests.exceptions.RequestException as e:
        logger.error(f"Paystack verification request error: {str(e)}")
        return {"success": False, "error": "Payment gateway connection failed"}
    except Exception as e:
        logger.error(f"Paystack verification error: {str(e)}")
        return {"success": False, "error": "Payment verification failed"}


def verify_paystack_webhook(request_data: bytes, signature: str) -> bool:
    """Verify Paystack webhook signature"""
    secret = current_app.config["PAYSTACK_WEBHOOK_SECRET"]
    if not secret:
        return False

    hash = hmac.new(secret.encode("utf-8"), request_data, hashlib.sha512).hexdigest()
    return hmac.compare_digest(hash, signature)


# ========== FLUTTERWAVE ==========


def initialize_flutterwave_payment(
    amount: float,
    email: str,
    reference: str,
    metadata: Optional[Dict] = None,
    callback_url: Optional[str] = None,
) -> Dict[str, Any]:
    """Initialize Flutterwave payment"""
    try:
        secret_key = current_app.config["FLUTTERWAVE_SECRET_KEY"]
        if not secret_key:
            raise ValueError("Flutterwave secret key not configured")

        url = "https://api.flutterwave.com/v3/payments"

        headers = {
            "Authorization": f"Bearer {secret_key}",
            "Content-Type": "application/json",
        }

        payload = {
            "tx_ref": reference,
            "amount": amount,
            "currency": "NGN",
            "redirect_url": callback_url
            or current_app.config["FRONTEND_URL"] + "/payment/callback",
            "meta": metadata or {},
            "customer": {"email": email},
            "customizations": {
                "title": "Zero Mumu Tax",
                "description": f"Purchase credits",
                "logo": "https://zeromumutax.com/logo.png",
            },
        }

        response = requests.post(url, headers=headers, json=payload, timeout=30)
        response.raise_for_status()

        data = response.json()

        if data["status"] == "success":
            return {
                "success": True,
                "authorization_url": data["data"]["link"],
                "reference": data["data"]["tx_ref"],
                "transaction_id": data["data"]["id"],
            }
        else:
            logger.error(f"Flutterwave error: {data.get('message')}")
            return {
                "success": False,
                "error": data.get("message", "Payment initialization failed"),
            }

    except requests.exceptions.RequestException as e:
        logger.error(f"Flutterwave request error: {str(e)}")
        return {"success": False, "error": "Payment gateway connection failed"}
    except Exception as e:
        logger.error(f"Flutterwave initialization error: {str(e)}")
        return {"success": False, "error": "Payment initialization failed"}


def verify_flutterwave_payment(transaction_id: str) -> Dict[str, Any]:
    """Verify Flutterwave payment"""
    try:
        secret_key = current_app.config["FLUTTERWAVE_SECRET_KEY"]
        if not secret_key:
            raise ValueError("Flutterwave secret key not configured")

        url = f"https://api.flutterwave.com/v3/transactions/{transaction_id}/verify"

        headers = {
            "Authorization": f"Bearer {secret_key}",
            "Content-Type": "application/json",
        }

        response = requests.get(url, headers=headers, timeout=30)
        response.raise_for_status()

        data = response.json()

        if data["status"] == "success" and data["data"]["status"] == "successful":
            return {
                "success": True,
                "status": "success",
                "amount": data["data"]["amount"],
                "reference": data["data"]["tx_ref"],
                "paid_at": data["data"]["created_at"],
                "transaction_id": data["data"]["id"],
            }
        else:
            return {
                "success": False,
                "status": data["data"]["status"],
                "error": data.get("message", "Payment verification failed"),
            }

    except requests.exceptions.RequestException as e:
        logger.error(f"Flutterwave verification request error: {str(e)}")
        return {"success": False, "error": "Payment gateway connection failed"}
    except Exception as e:
        logger.error(f"Flutterwave verification error: {str(e)}")
        return {"success": False, "error": "Payment verification failed"}


def verify_flutterwave_webhook(request_data: bytes, signature: str) -> bool:
    """Verify Flutterwave webhook signature"""
    secret = current_app.config["FLUTTERWAVE_WEBHOOK_SECRET"]
    if not secret:
        return False

    # Flutterwave uses a simple header hash
    return signature == secret


# ========== PAYMENT UTILITIES ==========


def calculate_transaction_fee(amount: float, gateway: str = "paystack") -> float:
    """Calculate transaction fee for amount"""
    if gateway == "paystack":
        # Paystack: 1.5% + ₦100
        fee = (amount * 0.015) + 100
    elif gateway == "flutterwave":
        # Flutterwave: 1.4% + ₦100
        fee = (amount * 0.014) + 100
    else:
        fee = 0

    return round(fee, 2)


def format_payment_response(payment_data: Dict[str, Any]) -> Dict[str, Any]:
    """Format payment response for frontend"""
    return {
        "success": True,
        "authorization_url": payment_data.get("authorization_url"),
        "reference": payment_data.get("reference"),
        "access_code": payment_data.get("access_code"),
        "transaction_id": payment_data.get("transaction_id"),
    }


def handle_payment_webhook(
    event_type: str, data: Dict[str, Any], gateway: str
) -> Dict[str, Any]:
    """Handle payment webhook events"""
    from app.models.payment import Payment, PaymentStatus
    from app.models.credit import CreditBalance
    from app.extensions import db

    try:
        reference = data.get("reference") or data.get("tx_ref")
        if not reference:
            return {"success": False, "error": "No reference provided"}

        payment = Payment.query.filter_by(gateway_reference=reference).first()
        if not payment:
            return {"success": False, "error": "Payment not found"}

        if payment.status == PaymentStatus.COMPLETED:
            return {"success": True, "message": "Payment already processed"}

        # Verify amount matches
        amount_received = data.get("amount", 0)
        if float(amount_received) != float(payment.amount):
            logger.error(
                f"Amount mismatch: expected {payment.amount}, got {amount_received}"
            )
            payment.status = PaymentStatus.FAILED
            db.session.commit()
            return {"success": False, "error": "Amount mismatch"}

        # Add credits to user
        success, result = CreditBalance.atomic_add(
            user_id=payment.user_id,
            amount=payment.credits,
            description=f"Purchased {payment.credits} credits via {gateway}",
            transaction_type="purchase",
            reference=reference,
        )

        if success:
            payment.status = PaymentStatus.COMPLETED
            from datetime import datetime

            payment.completed_at = datetime.utcnow()
            db.session.commit()

            return {
                "success": True,
                "message": "Payment processed successfully",
                "new_balance": result,
            }
        else:
            payment.status = PaymentStatus.FAILED
            db.session.commit()
            return {"success": False, "error": result}

    except Exception as e:
        logger.error(f"Webhook handling error: {str(e)}")
        return {"success": False, "error": str(e)}
