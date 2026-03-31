# app/extensions.py
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_jwt_extended import JWTManager
from flask_mail import Mail
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_caching import Cache
from flask_migrate import Migrate
from flask_wtf.csrf import CSRFProtect
import redis
import logging

db = SQLAlchemy()
bcrypt = Bcrypt()
jwt = JWTManager()
mail = Mail()
migrate = Migrate()
csrf = CSRFProtect()

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://",
    strategy="fixed-window",
    headers_enabled=True,
)


def init_limiter(app):
    limiter.init_app(app)
    return limiter


cache = Cache(config={"CACHE_TYPE": "SimpleCache"})

redis_client = None


def init_redis(app):
    global redis_client
    redis_url = app.config.get("REDIS_URL")
    if not redis_url:
        return None
    try:
        redis_client = redis.from_url(
            redis_url, decode_responses=True, socket_connect_timeout=2
        )
        redis_client.ping()
    except Exception:
        redis_client = None
    return redis_client


def get_redis():
    return redis_client


# JWT error handlers with blacklist support
@jwt.token_in_blocklist_loader
def check_if_token_revoked(jwt_header, jwt_payload):
    """Check if token is blacklisted"""
    from app.models.token import TokenBlacklist

    jti = jwt_payload["jti"]
    token = TokenBlacklist.query.filter_by(jti=jti).first()
    return token is not None


@jwt.expired_token_loader
def expired_token_callback(jwt_header, jwt_payload):
    """Handle expired token"""
    return {"success": False, "error": "Token has expired"}, 401


@jwt.invalid_token_loader
def invalid_token_callback(error):
    """Handle invalid token"""
    return {"success": False, "error": "Invalid token"}, 401


@jwt.unauthorized_loader
def missing_token_callback(error):
    """Handle missing token"""
    return {"success": False, "error": "Token is missing"}, 401


@jwt.needs_fresh_token_loader
def token_not_fresh_callback(jwt_header, jwt_payload):
    """Handle token that needs to be fresh"""
    return {"success": False, "error": "Fresh token required"}, 401


@jwt.revoked_token_loader
def revoked_token_callback(jwt_header, jwt_payload):
    """Handle revoked token"""
    return {"success": False, "error": "Token has been revoked"}, 401
