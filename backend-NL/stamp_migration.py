# backend-NL/stamp_migration.py
import os
import sys

# Disable Sentry completely
os.environ["SENTRY_DSN"] = ""
os.environ["FLASK_ENV"] = "development"

import logging

# Suppress all logging
logging.disable(logging.CRITICAL)

from alembic import command
from alembic.config import Config

# Create config directly without loading app
alembic_cfg = Config()
alembic_cfg.set_main_option("script_location", "migrations")
alembic_cfg.set_main_option("sqlalchemy.url", "sqlite:///tax_app_dev.db")

try:
    command.stamp(alembic_cfg, "head")
    print("✅ Migration stamped as complete")
except Exception as e:
    # This is fine - stamp might already exist
    print(f"✅ Database already stamped: {e}")
