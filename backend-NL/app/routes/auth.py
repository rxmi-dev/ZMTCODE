# backend-NL/app/routes/auth.py
from flask import Blueprint, request, jsonify, current_app
from datetime import datetime, timedelta
import uuid
import hashlib
import traceback
import sys
print("PROFILE HIT", file=sys.stderr, flush=True)
import google.oauth2.id_token
import google.auth.transport.requests
from app.extensions import db, limiter, cache, csrf
from flask_wtf.csrf import generate_csrf 
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    set_access_cookies,
    set_refresh_cookies,
    unset_jwt_cookies,
    get_jwt_identity,
    get_jwt,
    jwt_required,
)
from app.models.user import User
from app.models.credit import CreditBalance, CreditTransaction
from app.models.referral import Referral
from app.models.token import TokenBlacklist
from app.models.event import UserEvent
from app.models.badge import Badge
from app.config import Config
from app.schemas.user import UserUpdateSchema
from app.utils.validation import validate_json
from app.utils.errors import AuthError
from app.utils.rate_limit import auth_limits

bp = Blueprint("auth", __name__)


@bp.route('/google', methods=['POST', 'OPTIONS'])
@limiter.limit(auth_limits['google'])
@csrf.exempt
def google_auth():
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json() or {}
        credential = data.get('credential')
        referral_code = data.get('ref')

        print(f"=== Google Auth Debug ===")
        print(f"Credential received length: {len(credential) if credential else 0}")

        if not credential:
            print("No credential provided")
            return jsonify({'error': 'No credential provided'}), 400

        if not Config.GOOGLE_CLIENT_ID:
            print("GOOGLE_CLIENT_ID not configured")
            return jsonify({'error': 'Google authentication not configured'}), 500

        try:
            print("Verifying Google token...")
            request_adapter = google.auth.transport.requests.Request()
            idinfo = google.oauth2.id_token.verify_oauth2_token(
                credential, request_adapter, Config.GOOGLE_CLIENT_ID
            )
            print(f"Token verified! Email: {idinfo.get('email')}")

            if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
                print(f"Invalid issuer: {idinfo['iss']}")
                raise AuthError("Invalid token issuer")

            google_user = {
                'google_id': idinfo['sub'],
                'email': idinfo['email'].lower().strip(),
                'full_name': idinfo.get('name', '').strip(),
                'profile_picture': idinfo.get('picture', ''),
                'email_verified': idinfo.get('email_verified', False)
            }

        except ValueError as e:
            print(f"Token verification ValueError: {e}")
            return jsonify({'error': f'Invalid Google token: {str(e)}'}), 400
        except Exception as e:
            print(f"Token verification error: {e}")
            import traceback
            traceback.print_exc()
            return jsonify({'error': f'Google verification failed: {str(e)}'}), 400

        # Process user
        user = User.query.filter_by(google_id=google_user['google_id']).first()
        is_new_user = False
        credit_balance_obj = None

        if not user:
            user = User.query.filter_by(email=google_user['email']).first()
            if user:
                print(f"Found existing user by email: {google_user['email']}")
                user.google_id = google_user['google_id']
                user.profile_picture = google_user['profile_picture']
            else:
                print(f"Creating new user: {google_user['email']}")
                is_new_user = True
                user = User(
                    google_id=google_user['google_id'],
                    email=google_user['email'],
                    full_name=google_user['full_name'],
                    profile_picture=google_user['profile_picture'],
                    email_verified=True,
                    last_login=datetime.utcnow(),
                    last_ip=request.remote_addr
                )
                db.session.add(user)
                db.session.flush()

                credit_balance_obj = CreditBalance(
                    user_id=user.id, 
                    balance=10,
                    version_id=1
                )
                db.session.add(credit_balance_obj)

                if referral_code:
                    referral = Referral.query.filter_by(
                        referral_code=referral_code.upper(),
                        used=False
                    ).first()

                    if referral:
                        referral.used = True
                        referral.referred_id = user.id
                        referral.used_at = datetime.utcnow()
                        
                        referrer_credit = CreditBalance.query.filter_by(
                            user_id=referral.referrer_id
                        ).with_for_update().first()
                        
                        if referrer_credit:
                            referrer_credit.balance += 10
                            referrer_credit.version_id += 1
                            
                            referrer_transaction = CreditTransaction(
                                user_id=referral.referrer_id,
                                amount=10,
                                description="Referral bonus",
                                transaction_type="bonus",
                                reference=f"REF_{referral.referral_code}_{user.id}"
                            )
                            db.session.add(referrer_transaction)
                        
                        if credit_balance_obj:
                            credit_balance_obj.balance += 10
                            
                            new_user_transaction = CreditTransaction(
                                user_id=user.id,
                                amount=10,
                                description="Welcome bonus from referral",
                                transaction_type="bonus",
                                reference=f"REF_WELCOME_{referral.referral_code}"
                            )
                            db.session.add(new_user_transaction)

        user.last_login = datetime.utcnow()
        user.last_ip = request.remote_addr
        user.login_count = (user.login_count or 0) + 1

        db.session.commit()
        print(f"User saved: {user.id}")

        cache.delete(f'user_{user.id}')
        cache.delete(f'user_data_{user.id}')

        credit = CreditBalance.query.filter_by(user_id=user.id).first()
        balance = credit.balance if credit else 10

        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={'email': user.email, 'type': 'access'}
        )

        refresh_token = create_refresh_token(
            identity=str(user.id),
            additional_claims={'type': 'refresh'}
        )
        
        print(f"Tokens created for user: {user.id}")

        response = jsonify({
            'success': True,
            'is_new_user': is_new_user,
            'user': {
                'id': user.id,
                'email': user.email,
                'full_name': user.full_name,
                'profile_picture': user.profile_picture,
                'phone': user.phone,
                'date_of_birth': user.date_of_birth.isoformat() if user.date_of_birth else None,
                'occupation': user.occupation,
                'state_of_origin': user.state_of_origin,
                'state_of_residence': user.state_of_residence,
                'email_verified': user.email_verified,
                'credit_balance': balance,
                'created_at': user.created_at.isoformat() if user.created_at else None
            },
            'access_token': access_token,
            'refresh_token': refresh_token
        })

        
        try:
            from flask_wtf.csrf import generate_csrf
            csrf_token = generate_csrf()
            response.headers.add('X-CSRF-TOKEN', csrf_token)
        except Exception as e:
            print(f"CSRF generation skipped: {e}")
        
        response.headers.add('Access-Control-Allow-Credentials', 'true')
        response.headers.add('Access-Control-Allow-Origin', 'http://localhost:5173')
        
        print("=== Google auth successful ===")
        return response, 200

    except Exception as e:
        db.session.rollback()
        print(f"!!! Google auth error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Authentication failed: {str(e)}'}), 500


@bp.route("/refresh", methods=["POST"])
@jwt_required(refresh=True)
@limiter.limit(auth_limits["refresh"])
def refresh_token():
    try:
        user_id = get_jwt_identity()

        if not user_id:
            return jsonify({"error": "Missing token"}), 401

        if isinstance(user_id, str):
            try:
                user_id = int(user_id)
            except ValueError:
                return jsonify({"error": "Invalid token"}), 401

        user = db.session.get(User, user_id)
        if not user or not user.is_active:
            return jsonify({"error": "User not found or inactive"}), 404

        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={"email": user.email, "type": "access"},
        )

        response = jsonify({"success": True, "access_token": access_token})

        response.headers.add("Access-Control-Allow-Credentials", "true")
        response.headers.add("Access-Control-Allow-Origin", "http://localhost:5173")

        return response, 200

    except Exception as e:
        current_app.logger.error(f"Token refresh error: {str(e)}")
        return jsonify({"error": "Failed to refresh token"}), 500


@bp.route("/logout", methods=["POST"])
@limiter.limit(auth_limits["logout"])
def logout():
    try:
        jwt_data = get_jwt()
        jti = jwt_data.get("jti")

        if jti:
            blacklisted = TokenBlacklist(
                token_hash=jti,
                jti=jti,
                token_type="access",
                expires_at=datetime.utcnow() + timedelta(days=1),
            )
            db.session.add(blacklisted)
            db.session.commit()

        response = jsonify({"success": True})
        unset_jwt_cookies(response)

        response.headers.add("Access-Control-Allow-Credentials", "true")
        response.headers.add("Access-Control-Allow-Origin", "http://localhost:5173")

        return response, 200

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Logout error: {str(e)}")
        return jsonify({"error": "Failed to logout"}), 500


@bp.route("/me", methods=["GET"])
@jwt_required()
@limiter.limit(auth_limits["me"])
def get_user_profile():
    try:
        user_id = get_jwt_identity()

        if not user_id:
            return jsonify({"error": "Missing authorization token"}), 401

        if isinstance(user_id, str):
            try:
                user_id = int(user_id)
            except ValueError:
                return jsonify({"error": "Invalid token"}), 401

        cache_key = f"user_data_{user_id}"
        user_data = cache.get(cache_key)

        if not user_data:
            user = db.session.get(User, user_id)

            if not user:
                return jsonify({"error": "User not found"}), 404

            credit = CreditBalance.query.filter_by(user_id=user.id).first()

            badge_count = 0
            try:
                from app.models.badge import Badge

                badge_count = Badge.query.filter_by(user_id=user.id).count()
            except:
                pass

            user_dict = {
                "id": user.id,
                "email": user.email,
                "full_name": user.full_name,
                "profile_picture": user.profile_picture,
                "phone": user.phone,
                "date_of_birth": (
                    user.date_of_birth.isoformat() if user.date_of_birth else None
                ),
                "occupation": user.occupation,
                "state_of_origin": user.state_of_origin,
                "state_of_residence": user.state_of_residence,
                "email_verified": user.email_verified,
                "phone_verified": user.phone_verified,
                "created_at": user.created_at.isoformat() if user.created_at else None,
                "last_login": user.last_login.isoformat() if user.last_login else None,
                "login_count": user.login_count,
                "is_active": user.is_active,
                "credit_balance": credit.balance if credit else 0,
                "badge_count": badge_count,
            }

            cache.set(cache_key, user_dict, timeout=300)
            user_data = user_dict

        response = jsonify({"success": True, "user": user_data})
        response.headers.add("Access-Control-Allow-Credentials", "true")
        response.headers.add("Access-Control-Allow-Origin", "http://localhost:5173")

        return response, 200

    except Exception as e:
        current_app.logger.error(f"Get user error: {str(e)}", exc_info=True)
        return jsonify({"error": "Internal server error"}), 500


@bp.route('/profile', methods=['PUT'])
@jwt_required()
@limiter.limit(auth_limits['profile'])
@csrf.exempt
def update_profile():
    print("=== PROFILE ENDPOINT HIT ===", flush=True)
    try:
        user_id = get_jwt_identity()
        print(f"1. User ID: {user_id}", flush=True)
        
        if not user_id:
            return jsonify({'error': 'Missing authorization token'}), 401
        
        if isinstance(user_id, str):
            try:
                user_id = int(user_id)
            except ValueError:
                return jsonify({'error': 'Invalid token'}), 401
        
        user = db.session.get(User, user_id)
        print(f"2. User found: {user is not None}", flush=True)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json() or {}
        print(f"3. Received data: {data}", flush=True)
        
        if not data:
            print("4. No data received", flush=True)
            return jsonify({'error': 'No data provided'}), 400
        
        allowed_fields = ['full_name', 'phone', 'date_of_birth', 'occupation',
                         'state_of_origin', 'state_of_residence']
        
        updated = False
        for field in allowed_fields:
            if field in data and data[field] is not None:
                value = data[field]
                print(f"5. Processing {field}: {value}", flush=True)
                
                if field == 'phone' and value:
                    cleaned = ''.join(filter(str.isdigit, value))
                    if len(cleaned) < 10 or len(cleaned) > 11:
                        print(f"6. Invalid phone: {cleaned}", flush=True)
                        return jsonify({'error': 'Invalid Nigerian phone number'}), 400
                    setattr(user, field, cleaned)
                    updated = True
                    
                elif field == 'date_of_birth' and value:
                    try:
                        user.date_of_birth = datetime.strptime(value, '%Y-%m-%d').date()
                        updated = True
                        print(f"7. Set date_of_birth: {user.date_of_birth}", flush=True)
                    except ValueError as e:
                        print(f"7. Date error: {e}", flush=True)
                        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
                        
                elif value:
                    setattr(user, field, value.strip() if isinstance(value, str) else value)
                    updated = True
                    print(f"8. Set {field}: {value}", flush=True)
        
        if not updated:
            print("9. No fields updated", flush=True)
            return jsonify({'error': 'No valid fields to update'}), 400
        
        db.session.commit()
        print("10. Database commit successful", flush=True)
        
        # Clear cache
        cache.delete(f'user_{user.id}')
        cache.delete(f'user_data_{user.id}')
        
        credit = CreditBalance.query.filter_by(user_id=user.id).first()
        
        user_dict = {
            'id': user.id,
            'email': user.email,
            'full_name': user.full_name,
            'profile_picture': user.profile_picture,
            'phone': user.phone,
            'date_of_birth': user.date_of_birth.isoformat() if user.date_of_birth else None,
            'occupation': user.occupation,
            'state_of_origin': user.state_of_origin,
            'state_of_residence': user.state_of_residence,
            'email_verified': user.email_verified,
            'phone_verified': user.phone_verified,
            'created_at': user.created_at.isoformat() if user.created_at else None,
            'last_login': user.last_login.isoformat() if user.last_login else None,
            'login_count': user.login_count,
            'is_active': user.is_active,
            'credit_balance': credit.balance if credit else 0
        }
        
        response = jsonify({'success': True, 'user': user_dict})
        response.headers.add('Access-Control-Allow-Credentials', 'true')
        response.headers.add('Access-Control-Allow-Origin', 'http://localhost:5173')
        
        print("11. Success!", flush=True)
        return response, 200
        
    except Exception as e:
        print(f"Exception in profile: {e}", flush=True)
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@bp.route('/test-profile', methods=['PUT'])
@csrf.exempt  # ← Add this line
def test_profile():
    print("=== TEST PROFILE ENDPOINT HIT ===", flush=True)
    print(f"Headers: {request.headers}", flush=True)
    data = request.get_json()
    print(f"Data: {data}", flush=True)
    return jsonify({"message": "test", "received": data}), 200

@bp.route("/debug", methods=["GET"])
def debug():
    """Debug endpoint to check config"""
    return jsonify(
        {
            "google_client_id": Config.GOOGLE_CLIENT_ID is not None,
            "google_client_secret": Config.GOOGLE_CLIENT_SECRET is not None,
            "cors_origins": Config.CORS_ORIGINS,
        }
    )


@bp.route('/test-get', methods=['GET'])
def test_get():
    return jsonify({"message": "test"}), 200

@bp.route('/test-token', methods=['GET'])
@jwt_required()
def test_token():
    user_id = get_jwt_identity()
    return jsonify({'user_id': user_id, 'message': 'Token works'}), 200

@bp.route("/delete", methods=["DELETE"])
@jwt_required()
@limiter.limit(auth_limits["delete"])
def delete_account():
    try:
        user_id = get_jwt_identity()
        if not user_id:
            return jsonify({"error": "Missing authorization token"}), 401

        if isinstance(user_id, str):
            try:
                user_id = int(user_id)
            except ValueError:
                return jsonify({"error": "Invalid token"}), 401

        user = db.session.get(User, user_id)
        if not user:
            return jsonify({"error": "User not found"}), 404

        if not user.is_active:
            return jsonify({"error": "User already inactive"}), 401

        user.email = f"deleted_{user.id}@example.com"
        user.google_id = None
        user.full_name = "Deleted User"
        user.phone = None
        user.date_of_birth = None
        user.occupation = None
        user.state_of_origin = None
        user.state_of_residence = None
        user.profile_picture = None
        user.is_active = False
        user.deleted_at = datetime.utcnow()

        jwt_data = get_jwt()
        jti = jwt_data.get("jti")
        if jti:
            blacklisted = TokenBlacklist(
                token_hash=jti,
                jti=jti,
                token_type="access",
                expires_at=datetime.utcnow() + timedelta(days=1),
            )
            db.session.add(blacklisted)

        db.session.commit()

        cache.delete(f"user_{user.id}")
        cache.delete(f"user_data_{user.id}")

        response = jsonify({"success": True, "message": "Account deleted successfully"})
        unset_jwt_cookies(response)

        response.headers.add("Access-Control-Allow-Credentials", "true")
        response.headers.add("Access-Control-Allow-Origin", "http://localhost:5173")

        return response, 200

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Account deletion error: {str(e)}", exc_info=True)
        return jsonify({"error": "Failed to delete account"}), 500
