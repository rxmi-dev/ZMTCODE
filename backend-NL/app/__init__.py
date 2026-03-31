# backend-NL/app/__init__.py
from flask import Flask, jsonify, request, g
from flask_cors import CORS
from sqlalchemy import text
from werkzeug.exceptions import NotFound, MethodNotAllowed
from app.config import config
from app.extensions import db, jwt, bcrypt, mail, limiter, cache, migrate, csrf
from app.extensions import init_limiter, init_redis
from app.utils.cors import handle_preflight
from app.utils.security import register_security_handlers
from app.utils.errors import register_error_handlers
from app.utils.logger import setup_logger
from app.monitoring.sentry import init_sentry
import logging
import os
import traceback
import time
from uuid import uuid4


def create_app(config_name='default'):
    """Create Flask application with given config"""
    app = Flask(__name__)
    app.config.from_object(config[config_name])

    # Security headers
    @app.after_request
    def add_security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['X-XSS-Protection'] = '1; mode=block'
        response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
        response.headers['Content-Security-Policy'] = "default-src 'self'"
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        return response

    # Rate limit headers
    @app.after_request
    def add_rate_limit_headers(response):
        """Add rate limit info to response headers"""
        if hasattr(g, 'view_rate_limit'):
            response.headers['X-RateLimit-Limit'] = str(g.view_rate_limit.limit)
            response.headers['X-RateLimit-Remaining'] = str(g.view_rate_limit.remaining)
            response.headers['X-RateLimit-Reset'] = str(g.view_rate_limit.reset)
        return response

    # Request ID
    @app.before_request
    def set_request_id():
        g.request_id = str(uuid4())
        g.start_time = time.time()

    # Request logging
    @app.after_request
    def log_request_info(response):
        if request.path.startswith('/health'):
            return response
        duration = time.time() - g.get('start_time', time.time())
        app.logger.info(
            f"Request {g.get('request_id', 'N/A')}: {request.method} {request.path} "
            f"- {response.status_code} - {duration*1000:.2f}ms"
        )
        return response

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    bcrypt.init_app(app)
    mail.init_app(app)
    init_limiter(app)
    cache.init_app(app)
    migrate.init_app(app, db)
    csrf.init_app(app)

    # Initialize Redis (skip in testing)
    if config_name != 'testing':
        init_redis(app)

    # Initialize Sentry (skip in testing)
    if app.config.get('SENTRY_DSN') and config_name != 'testing':
        init_sentry(app)

    # CORS
    CORS(
        app,
        origins=app.config['CORS_ORIGINS'],
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-CSRF-TOKEN", "X-API-Key"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        expose_headers=["X-CSRF-TOKEN", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-Request-ID"],
        max_age=3600
    )

    # CORS preflight
    app.before_request(handle_preflight)

    # Security handlers
    register_security_handlers(app)

    # Error handlers
    register_error_handlers(app)

    # Logging
    setup_logger(app)

    # ===== HEALTH CHECK =====
    @app.route('/health', methods=['GET'])
    def health_check():
        from datetime import datetime
        from sqlalchemy import text
        
        status = {
            "status": "healthy",
            "service": "Zero Mumu Tax API",
            "version": "NTA 2025",
            "timestamp": datetime.utcnow().isoformat(),
            "environment": app.config.get('FLASK_ENV', 'development')
        }
        
        # Check database
        try:
            db.session.execute(text('SELECT 1'))
            status['database'] = 'connected'
        except Exception as e:
            status['database'] = 'disconnected'
            if app.config['FLASK_ENV'] != 'testing':
                status['status'] = 'degraded'
        
        if app.config['FLASK_ENV'] == 'testing':
            status['status'] = 'healthy'
            return jsonify(status), 200
        
        return jsonify(status), 200 if status['status'] == 'healthy' else 503

    # ===== TEST RATE LIMIT ENDPOINT =====
    @app.route('/test-rate-limit', methods=['GET'])
    def test_rate_limit():
        """Test endpoint for rate limiting"""
        return jsonify({"message": "Rate limit test"}), 200

    # ===== REGISTER BLUEPRINTS =====
    from app.routes.auth import bp as auth_bp
    from app.routes.pit import bp as pit_bp
    from app.routes.cit import bp as cit_bp
    from app.routes.vat import bp as vat_bp
    from app.routes.wht import bp as wht_bp
    from app.routes.rent import bp as rent_bp
    from app.routes.calculations import bp as calculations_bp
    from app.routes.credits import bp as credits_bp
    from app.routes.stats import bp as stats_bp
    from app.routes.badges import bp as badges_bp
    from app.routes.referral import bp as referral_bp
    from app.routes.health import bp as health_bp
    from app.routes.daily import bp as daily_bp
    csrf.exempt(daily_bp)
    from app.routes.tax_years import bp as tax_years_bp
    from app.routes.optimization import bp as optimization_bp
    from app.routes.export import bp as export_bp
    from app.routes.nrs import bp as nrs_bp
    from app.routes.bulk_upload import bp as bulk_upload_bp
    from app.routes.reports import bp as reports_bp
    from app.routes.teaser import bp as teaser_bp
    from app.routes.payments import bp as payments_bp

    blueprints = [
        (auth_bp, '/api/auth'),
        (pit_bp, '/api/v1/calculate'),
        (cit_bp, '/api/v1/calculate'),
        (vat_bp, '/api/v1/calculate'),
        (wht_bp, '/api/v1/calculate'),
        (rent_bp, '/api/v1/calculate'),
        (calculations_bp, '/api/calculations'),
        (credits_bp, '/api/credits'),
        (stats_bp, '/api/stats'),
        (badges_bp, '/api/badges'),
        (referral_bp, '/api/referral'),
        (health_bp, '/'),
        (daily_bp, '/api/daily'),
        (tax_years_bp, '/api/tax-years'),
        (optimization_bp, '/api/optimization-tips'),
        (export_bp, '/api/export'),
        (nrs_bp, '/api/nrs'),
        (bulk_upload_bp, '/api/bulk-upload'),
        (reports_bp, '/api/reports'),
        (teaser_bp, '/api/teaser'),
        (payments_bp, '/api/payments'),
    ]

    for blueprint, url_prefix in blueprints:
        app.register_blueprint(blueprint, url_prefix=url_prefix)

    return app