# backend/app/routes/credits.py
from flask import Blueprint, request, jsonify, current_app
import uuid
from app.extensions import db, limiter
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.credit import CreditBalance, CreditTransaction
from app.models.event import UserEvent
from app.models.payment import (
    Payment,
    PaymentStatus,
    PaymentGateway,
)  # This should now work
from app.schemas.credit import CreditPurchaseSchema, CreditHistorySchema
from app.utils.validation import validate_json
from app.utils.errors import ValidationError, PaymentError
from app.utils.rate_limit import credit_limits
from app.services.payment import process_payment, verify_payment
from datetime import datetime

bp = Blueprint("credits", __name__, url_prefix="/api/credits")


@bp.route("/purchase", methods=["POST"])
@jwt_required()
@limiter.limit(credit_limits["purchase"])
@validate_json(CreditPurchaseSchema)
def purchase_credits():
    """Purchase credits via payment gateway"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        credits = data.get("credits")
        payment_method = data.get(
            "payment_method", "paystack"
        )  # paystack or flutterwave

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
        payment = Payment(
            user_id=user_id,
            amount=amount,
            credits=credits,
            gateway=(
                PaymentGateway.PAYSTACK
                if payment_method == "paystack"
                else PaymentGateway.FLUTTERWAVE
            ),
            gateway_reference=str(uuid.uuid4()),
            status=PaymentStatus.PENDING,
            ip_address=request.remote_addr,
            user_agent=request.user_agent.string if request.user_agent else None,
        )
        db.session.add(payment)
        db.session.commit()

        # Initialize payment with gateway
        payment_data = process_payment(
            amount=amount,
            email=user.email,
            reference=payment.gateway_reference,
            metadata={"user_id": user_id, "credits": credits, "payment_id": payment.id},
        )

        # Update payment with gateway response
        payment.gateway_response = payment_data
        db.session.commit()

        return (
            jsonify(
                {
                    "success": True,
                    "payment": payment.to_dict(),
                    "authorization_url": payment_data.get("authorization_url"),
                    "reference": payment.gateway_reference,
                }
            ),
            200,
        )

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Credit purchase error: {str(e)}")
        return jsonify({"error": "Failed to initiate purchase"}), 500


@bp.route("/verify/<reference>", methods=["GET"])
@jwt_required()
@limiter.limit(credit_limits["verify"])
def verify_purchase(reference):
    """Verify payment and credit credits"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Find payment
        payment = Payment.query.filter_by(
            gateway_reference=reference, user_id=user_id
        ).first()
        if not payment:
            return jsonify({"error": "Payment not found"}), 404

        if payment.status == PaymentStatus.COMPLETED:
            return (
                jsonify(
                    {
                        "success": True,
                        "message": "Payment already completed",
                        "new_balance": CreditBalance.query.filter_by(user_id=user_id)
                        .first()
                        .balance,
                    }
                ),
                200,
            )

        # Verify with gateway
        verification = verify_payment(reference, payment.gateway.value)

        if verification.get("status") == "success":
            # Atomic credit addition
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
                db.session.commit()

                # Log event
                event = UserEvent(
                    user_id=user_id,
                    event_type="purchase",
                    credits_used=payment.credits,
                    page="credits",
                )
                db.session.add(event)
                db.session.commit()

                return (
                    jsonify(
                        {
                            "success": True,
                            "new_balance": result,
                            "message": f"{payment.credits} credits added successfully",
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
            return jsonify({"error": "Payment verification failed"}), 400

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Payment verification error: {str(e)}")
        return jsonify({"error": "Failed to verify payment"}), 500


@bp.route("/history", methods=["GET"])
@jwt_required()
@limiter.limit(credit_limits["history"])
def get_credit_history():
    """Get user's credit transaction history"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        # Pagination
        page = request.args.get("page", 1, type=int)
        per_page = min(request.args.get("per_page", 20, type=int), 100)

        pagination = (
            CreditTransaction.query.filter_by(user_id=user_id)
            .order_by(CreditTransaction.created_at.desc())
            .paginate(page=page, per_page=per_page, error_out=False)
        )

        history = []
        for t in pagination.items:
            # Map price based on amount (if purchase)
            price = None
            credit_packs = current_app.config["CREDIT_PACKS"]
            if t.transaction_type == "purchase" and t.amount > 0:
                if t.amount in credit_packs:
                    price = credit_packs[t.amount]["price"]

            history.append(
                {
                    "date": t.created_at.isoformat(),
                    "description": t.description,
                    "amount": t.amount,
                    "type": t.transaction_type,
                    "price": price,
                    "reference": t.reference,
                }
            )

        return (
            jsonify(
                {
                    "success": True,
                    "history": history,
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
        current_app.logger.error(f"Credit history error: {str(e)}")
        return jsonify({"error": "Failed to fetch history"}), 500


@bp.route("/balance", methods=["GET"])
@jwt_required()
@limiter.limit(credit_limits["balance"])
def get_balance():
    """Get current credit balance"""
    user_id = get_jwt_identity()

    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        credit = CreditBalance.query.filter_by(user_id=user_id).first()
        balance = credit.balance if credit else 0

        return jsonify({"success": True, "balance": balance}), 200

    except Exception as e:
        current_app.logger.error(f"Balance fetch error: {str(e)}")
        return jsonify({"error": "Failed to fetch balance"}), 500


@bp.route("/webhook/paystack", methods=["POST"])
@limiter.exempt  # No rate limiting for webhooks
def paystack_webhook():
    """Paystack webhook handler"""
    import hashlib
    import hmac

    payload = request.get_data()
    sig_header = request.headers.get("x-paystack-signature")

    # Verify webhook signature
    secret = current_app.config["PAYSTACK_WEBHOOK_SECRET"]
    hash = hmac.new(secret.encode("utf-8"), payload, hashlib.sha512).hexdigest()

    if not hmac.compare_digest(hash, sig_header):
        return jsonify({"error": "Invalid signature"}), 400

    event = request.json
    event_type = event.get("event")

    if event_type == "charge.success":
        data = event.get("data", {})
        reference = data.get("reference")

        # Process successful payment
        payment = Payment.query.filter_by(gateway_reference=reference).first()
        if payment and payment.status == PaymentStatus.PENDING:
            # Atomic credit addition
            success, result = CreditBalance.atomic_add(
                user_id=payment.user_id,
                amount=payment.credits,
                description=f"Purchased {payment.credits} credits",
                transaction_type="purchase",
                reference=reference,
            )

            if success:
                payment.status = PaymentStatus.COMPLETED
                payment.completed_at = datetime.utcnow()
                db.session.commit()

    return jsonify({"success": True}), 200


@bp.route('/admin/credits', methods=['POST'])
@jwt_required()
def admin_add_credits():
    """
    DEVELOPMENT ONLY: Add test credits for testing.
    This endpoint is automatically disabled in production.
    """
    from flask import current_app
    
    # Safety: Only works in development
    if current_app.config.get('FLASK_ENV') != 'development':
        return jsonify({'error': 'Not available in this environment'}), 403
    
    user_id = get_jwt_identity()
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({'error': 'Invalid token'}), 401
    
    data = request.get_json() or {}
    amount = data.get('amount', 50)
    
    success, result = CreditBalance.atomic_add(
        user_id=user_id,
        amount=amount,
        description="DEV: Test credits (auto-removed in production)",
        transaction_type="bonus",
        reference=f"DEV_{uuid.uuid4().hex[:12].upper()}"
    )
    
    if success:
        return jsonify({
            'success': True,
            'new_balance': result,
            'message': f'Added {amount} test credits'
        }), 200
    return jsonify({'error': result}), 400



@bp.route("/webhook/flutterwave", methods=["POST"])
@limiter.exempt
def flutterwave_webhook():
    """Flutterwave webhook handler"""
    import hashlib

    signature = request.headers.get("verif-hash")
    secret = current_app.config["FLUTTERWAVE_WEBHOOK_SECRET"]

    if not signature or signature != secret:
        return jsonify({"error": "Invalid signature"}), 400

    event = request.json
    event_type = event.get("event")

    if event_type == "charge.completed" or event_type == "payment.completed":
        data = event.get("data", {})
        reference = data.get("tx_ref")

        # Process successful payment
        payment = Payment.query.filter_by(gateway_reference=reference).first()
        if payment and payment.status == PaymentStatus.PENDING:
            success, result = CreditBalance.atomic_add(
                user_id=payment.user_id,
                amount=payment.credits,
                description=f"Purchased {payment.credits} credits",
                transaction_type="purchase",
                reference=reference,
            )

            if success:
                payment.status = PaymentStatus.COMPLETED
                payment.completed_at = datetime.utcnow()
                db.session.commit()

    return jsonify({"success": True}), 200
