# backend/app/utils/db.py
from functools import wraps
from sqlalchemy.exc import OperationalError, IntegrityError
from app.extensions import db
import time
import logging

logger = logging.getLogger(__name__)


def retry_on_deadlock(max_retries: int = 3, delay: float = 0.1):
    """
    Decorator to retry database operations on deadlock
    Usage: @retry_on_deadlock(max_retries=5)
    """

    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            for attempt in range(max_retries):
                try:
                    return f(*args, **kwargs)
                except OperationalError as e:
                    # Check if it's a deadlock
                    if "deadlock" in str(e).lower() or "lock" in str(e).lower():
                        if attempt < max_retries - 1:
                            logger.warning(
                                f"Deadlock detected, retrying ({attempt + 1}/{max_retries})"
                            )
                            time.sleep(delay * (attempt + 1))  # Exponential backoff
                            db.session.rollback()
                            continue
                    raise
            return f(*args, **kwargs)

        return decorated_function

    return decorator


def atomic_transaction(f):
    """
    Decorator to wrap function in a database transaction
    Automatically commits on success, rolls back on error
    """

    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            result = f(*args, **kwargs)
            db.session.commit()
            return result
        except Exception as e:
            db.session.rollback()
            logger.error(f"Transaction error: {str(e)}")
            raise

    return decorated_function


def paginate(query, page: int = 1, per_page: int = 20, max_per_page: int = 100):
    """
    Paginate SQLAlchemy query
    Returns (items, pagination_info)
    """
    per_page = min(per_page, max_per_page)
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    return pagination.items, {
        "page": page,
        "per_page": per_page,
        "total": pagination.total,
        "pages": pagination.pages,
        "has_next": pagination.has_next,
        "has_prev": pagination.has_prev,
    }


def bulk_insert(model, data_list: list, chunk_size: int = 100):
    """
    Bulk insert records in chunks
    """
    inserted = 0
    for i in range(0, len(data_list), chunk_size):
        chunk = data_list[i : i + chunk_size]
        try:
            db.session.bulk_insert_mappings(model, chunk)
            db.session.commit()
            inserted += len(chunk)
        except Exception as e:
            db.session.rollback()
            logger.error(f"Bulk insert error at chunk {i}: {str(e)}")
            raise

    return inserted


def bulk_update(model, data_list: list, chunk_size: int = 100):
    """
    Bulk update records in chunks
    Each dict in data_list must contain 'id' field
    """
    updated = 0
    for i in range(0, len(data_list), chunk_size):
        chunk = data_list[i : i + chunk_size]
        try:
            db.session.bulk_update_mappings(model, chunk)
            db.session.commit()
            updated += len(chunk)
        except Exception as e:
            db.session.rollback()
            logger.error(f"Bulk update error at chunk {i}: {str(e)}")
            raise

    return updated


def execute_in_transaction(func, *args, **kwargs):
    """
    Execute multiple operations in a single transaction
    """
    try:
        result = func(*args, **kwargs)
        db.session.commit()
        return result
    except Exception as e:
        db.session.rollback()
        logger.error(f"Transaction execution error: {str(e)}")
        raise


class QueryBuilder:
    """Helper for building complex queries"""

    def __init__(self, model):
        self.model = model
        self.query = model.query

    def filter_by_date_range(self, field, start_date, end_date):
        """Add date range filter"""
        if start_date:
            self.query = self.query.filter(field >= start_date)
        if end_date:
            self.query = self.query.filter(field <= end_date)
        return self

    def filter_by_user(self, user_id):
        """Filter by user_id"""
        self.query = self.query.filter_by(user_id=user_id)
        return self

    def search(self, field, term):
        """Add search filter"""
        if term:
            self.query = self.query.filter(field.ilike(f"%{term}%"))
        return self

    def order_by(self, field, direction="desc"):
        """Add ordering"""
        if direction == "desc":
            self.query = self.query.order_by(field.desc())
        else:
            self.query = self.query.order_by(field.asc())
        return self

    def paginate(self, page=1, per_page=20):
        """Execute with pagination"""
        return paginate(self.query, page, per_page)

    def first(self):
        """Get first result"""
        return self.query.first()

    def all(self):
        """Get all results"""
        return self.query.all()

    def count(self):
        """Get count"""
        return self.query.count()
