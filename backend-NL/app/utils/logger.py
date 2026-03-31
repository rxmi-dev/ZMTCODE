# backend/app/utils/logger.py
import logging
import os
from logging.handlers import RotatingFileHandler, TimedRotatingFileHandler
from datetime import datetime
import json


def setup_logger(app):
    """Setup logging configuration"""

    # Create logs directory if it doesn't exist
    if not os.path.exists("logs"):
        os.mkdir("logs")

    # Set log level from config
    log_level = getattr(logging, app.config.get("LOG_LEVEL", "INFO"))

    # Configure root logger
    logging.basicConfig(level=log_level)

    # File handler with rotation
    file_handler = TimedRotatingFileHandler(
        app.config.get("LOG_FILE", "logs/tax_app.log"),
        when="midnight",
        interval=1,
        backupCount=app.config.get("LOG_BACKUP_COUNT", 30),
        encoding="utf-8",
    )

    # Format with timestamp, level, module, message
    file_handler.setFormatter(
        logging.Formatter("%(asctime)s - %(levelname)s - %(name)s - %(message)s")
    )
    file_handler.setLevel(log_level)

    # Console handler
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(logging.Formatter("%(levelname)s: %(message)s"))
    console_handler.setLevel(log_level)

    # Add handlers to app logger
    app.logger.addHandler(file_handler)
    app.logger.addHandler(console_handler)
    app.logger.setLevel(log_level)

    # Log startup
    app.logger.info("=" * 60)
    app.logger.info("Zero Mumu Tax App starting...")
    app.logger.info(f"Environment: {app.config.get('FLASK_ENV', 'development')}")
    app.logger.info(f"Log level: {logging.getLevelName(log_level)}")
    app.logger.info("=" * 60)

    return app.logger


def get_logger(name):
    """Get logger instance"""
    return logging.getLogger(name)


class JsonFormatter(logging.Formatter):
    """JSON formatter for structured logging"""

    def format(self, record):
        log_record = {
            "timestamp": datetime.utcnow().isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
        }

        # Add exception info if present
        if record.exc_info:
            log_record["exception"] = self.formatException(record.exc_info)

        # Add custom fields from extra
        if hasattr(record, "extra"):
            log_record.update(record.extra)

        return json.dumps(log_record)


def log_request(response):
    """Log request details (for middleware)"""
    from flask import request

    # Don't log health checks
    if request.path == "/health":
        return response

    logger = get_logger("access")

    # Build log data
    log_data = {
        "method": request.method,
        "path": request.path,
        "status": response.status_code,
        "ip": request.remote_addr,
        "user_agent": request.user_agent.string if request.user_agent else None,
        "content_length": response.content_length,
    }

    # Add user ID if available
    from flask_jwt_extended import get_jwt_identity

    try:
        user_id = get_jwt_identity()
        if user_id:
            log_data["user_id"] = user_id
    except:
        pass

    logger.info(json.dumps(log_data))

    return response
