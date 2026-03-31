# backend/app/routes/payments.py
from flask import Blueprint, request, jsonify, current_app
from datetime import datetime
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.payment import (
    Payment,
    PaymentTransaction,
    PaymentStatus,
    PaymentGateway,
)
from app.models.credit import CreditBalance
from app.services.payment import (
    initialize_paystack_payment,
    initialize_flutterwave_payment,
    verify_paystack_payment,
    verify_flutterwave_payment,
)
from app.utils.rate_limit import payment_limits
import uuid

bp = Blueprint("payments", __name__, url_prefix="/api/payments")


@bp.route("/initialize", methods=["POST"])
@jwt_required()
@limiter.limit(payment_limits["initialize"])
def initialize_payment():
    """Initialize payment with chosen gateway"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        credits = data.get("credits")
        gateway = data.get("gateway", "paystack")  # paystack or flutterwave
        callback_url = data.get("callback_url")

        # Validate credit pack
        credit_packs = current_app.config["CREDIT_PACKS"]
        if credits not in credit_packs:
            return jsonify({"error": "Invalid credit pack"}), 400

        amount = credit_packs[credits]["price"]

        # Get user email
        from app.models.user import User

        user = User.query.get(user_id)
        if not user:
            return jsonify({"error": "User not found"}), 404

        # Create payment record
        reference = (
            f"ZMT-{user_id}-{int(datetime.utcnow().timestamp())}-{uuid.uuid4().hex[:8]}"
        )

        payment = Payment(
            user_id=user_id,
            amount=amount,
            credits=credits,
            gateway=(
                PaymentGateway.PAYSTACK
                if gateway == "paystack"
                else PaymentGateway.FLUTTERWAVE
            ),
            gateway_reference=reference,
            status=PaymentStatus.PENDING,
            ip_address=request.remote_addr,
            user_agent=request.user_agent.string if request.user_agent else None,
        )
        db.session.add(payment)
        db.session.commit()

        # Initialize with gateway
        if gateway == "paystack":
            result = initialize_paystack_payment(
                amount=amount,
                email=user.email,
                reference=reference,
                callback_url=callback_url,
                metadata={
                    "user_id": user_id,
                    "credits": credits,
                    "payment_id": payment.id,
                },
            )
        else:  # flutterwave
            result = initialize_flutterwave_payment(
                amount=amount,
                email=user.email,
                reference=reference,
                callback_url=callback_url,
                metadata={
                    "user_id": user_id,
                    "credits": credits,
                    "payment_id": payment.id,
                },
            )

        # Update payment with gateway response
        payment.gateway_response = result
        db.session.commit()

        return (
            jsonify(
                {
                    "success": True,
                    "payment": payment.to_dict(),
                    "authorization_url": result.get("authorization_url")
                    or result.get("data", {}).get("link"),
                    "reference": reference,
                }
            ),
            200,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Payment initialization error: {str(e)}")
        return jsonify({"error": "Failed to initialize payment"}), 500


@bp.route("/verify/<reference>", methods=["GET"])
@jwt_required()
@limiter.limit(payment_limits["verify"])
def verify_payment(reference):
    """Verify payment status"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        payment = Payment.query.filter_by(
            gateway_reference=reference, user_id=user_id
        ).first()
        if not payment:
            return jsonify({"error": "Payment not found"}), 404

        # If already completed, return success
        if payment.status == PaymentStatus.COMPLETED:
            credit = CreditBalance.query.filter_by(user_id=user_id).first()
            return (
                jsonify(
                    {
                        "success": True,
                        "status": "completed",
                        "payment": payment.to_dict(),
                        "new_balance": credit.balance if credit else 0,
                    }
                ),
                200,
            )

        # Verify with gateway
        if payment.gateway == PaymentGateway.PAYSTACK:
            verification = verify_paystack_payment(reference)
        else:
            verification = verify_flutterwave_payment(reference)

        if verification.get("status") == "success":
            # Atomic credit addition
            from app.models.credit import CreditBalance

            success, result = CreditBalance.atomic_add(
                user_id=user_id,
                amount=payment.credits,
                description=f"Purchased {payment.credits} credits",
                transaction_type="purchase",
                reference=reference,
            )

            if success:
                payment.status = PaymentStatus.COMPLETED
                payment.completed_at = datetime.utcnow()

                # Create transaction record
                transaction = PaymentTransaction(
                    payment_id=payment.id,
                    user_id=user_id,
                    transaction_type="charge",
                    amount=payment.amount,
                    status="success",
                    gateway_transaction_id=verification.get("transaction_id"),
                    gateway_response=verification,
                )
                db.session.add(transaction)
                db.session.commit()

                return (
                    jsonify(
                        {
                            "success": True,
                            "status": "completed",
                            "payment": payment.to_dict(),
                            "new_balance": result,
                        }
                    ),
                    200,
                )
            else:
                payment.status = PaymentStatus.FAILED
                db.session.commit()
                return jsonify({"error": result}), 400
        else:
            payment.status = PaymentStatus.FAILED
            db.session.commit()
            return (
                jsonify(
                    {
                        "success": False,
                        "status": "failed",
                        "message": "Payment verification failed",
                    }
                ),
                400,
            )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Payment verification error: {str(e)}")
        return jsonify({"error": "Failed to verify payment"}), 500


@bp.route("/history", methods=["GET"])
@jwt_required()
@limiter.limit(payment_limits["history"])
def get_payment_history():
    """Get user's payment history"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        page = request.args.get("page", 1, type=int)
        per_page = min(request.args.get("per_page", 20, type=int), 100)

        pagination = (
            Payment.query.filter_by(user_id=user_id)
            .order_by(Payment.created_at.desc())
            .paginate(page=page, per_page=per_page, error_out=False)
        )

        return (
            jsonify(
                {
                    "success": True,
                    "payments": [p.to_dict() for p in pagination.items],
                    "pagination": {
                        "page": page,
                        "per_page": per_page,
                        "total": pagination.total,
                        "pages": pagination.pages,
                    },
                }
            ),
            200,
        )

    except Exception as e:
        current_app.logger.error(f"Payment history error: {str(e)}")
        return jsonify({"error": "Failed to fetch payment history"}), 500


@bp.route("/methods", methods=["GET"])
@limiter.limit(payment_limits["methods"])
def get_payment_methods():
    """Get available payment methods and pricing"""
    credit_packs = current_app.config["CREDIT_PACKS"]

    methods = [
        {
            "gateway": "paystack",
            "name": "Paystack",
            "supported_cards": ["Visa", "Mastercard", "Verve"],
            "supported_banks": True,
            "ussd": True,
            "qr": True,
        },
        {
            "gateway": "flutterwave",
            "name": "Flutterwave",
            "supported_cards": ["Visa", "Mastercard", "American Express"],
            "supported_banks": True,
            "ussd": True,
            "qr": True,
            "mobile_money": True,
        },
    ]

    packs = []
    for credits, info in credit_packs.items():
        packs.append(
            {
                "credits": credits,
                "price": info["price"],
                "price_per_credit": round(info["price"] / credits, 2),
                "popular": info.get("popular", False),
            }
        )

    return (
        jsonify(
            {
                "success": True,
                "methods": methods,
                "credit_packs": packs,
                "currency": "NGN",
            }
        ),
        200,
    )
