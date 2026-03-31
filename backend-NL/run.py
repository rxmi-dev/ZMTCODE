# backend/run.py
import os
import sys
import logging

# Disable Sentry
os.environ["SENTRY_DSN"] = ""

# Enable logging to see errors
logging.basicConfig(
    level=logging.DEBUG, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

# Make sure we see all errors
import traceback

sys.excepthook = lambda type, value, tb: traceback.print_exception(type, value, tb)

from app import create_app
from app.extensions import db, migrate, init_redis
from flask_migrate import upgrade

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

app = create_app()

# Initialize extensions
migrate.init_app(app, db)
init_redis(app)

from flask.cli import FlaskGroup

cli = FlaskGroup(app)


@app.cli.command("db-upgrade")
def db_upgrade():
    with app.app_context():
        upgrade()
        print("✅ Database migrations complete")


@app.cli.command("create-indexes")
def create_indexes_cmd():
    from app.models import create_indexes

    with app.app_context():
        create_indexes()
        print("✅ Database indexes created")


if __name__ == "__main__":
    print("=" * 50)
    print("🔥 ZERO MUMU TAX BACKEND (DEBUG MODE)")
    print("=" * 50)
    print("✅ Server: http://localhost:10000")
    print("=" * 50)

    port = int(os.environ.get("PORT", 10000))

    # Run migrations quietly
    with app.app_context():
        try:
            upgrade()
        except Exception as e:
            print(f"Migration note: {e}")

    app.run(
        host="0.0.0.0",
        port=port,
        debug=True,
        threaded=True,
    )
