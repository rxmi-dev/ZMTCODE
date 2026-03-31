# backend/app/utils/cache.py
from functools import wraps
from flask import request, current_app
from app.extensions import cache, get_redis
import hashlib
import json
import logging
from typing import Any, Optional, Callable

logger = logging.getLogger(__name__)


def cache_key(*args, **kwargs) -> str:
    """Generate cache key from arguments"""
    key_parts = [str(arg) for arg in args]
    key_parts.extend(f"{k}:{v}" for k, v in sorted(kwargs.items()))
    key_string = "_".join(key_parts)

    # Hash to keep keys short
    return hashlib.md5(key_string.encode()).hexdigest()


def cache_result(timeout: int = 300, key_prefix: str = ""):
    """
    Decorator to cache function results
    Usage: @cache_result(timeout=600)
    """

    def decorator(f: Callable):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Generate cache key
            if key_prefix:
                cache_key_str = f"{key_prefix}_{cache_key(*args, **kwargs)}"
            else:
                cache_key_str = f"{f.__name__}_{cache_key(*args, **kwargs)}"

            # Try to get from cache
            cached_value = cache.get(cache_key_str)
            if cached_value is not None:
                return cached_value

            # Execute function
            result = f(*args, **kwargs)

            # Store in cache
            cache.set(cache_key_str, result, timeout=timeout)

            return result

        return decorated_function

    return decorator


def invalidate_cache(key_pattern: str):
    """Invalidate cache keys matching pattern"""
    try:
        redis_client = get_redis()
        if redis_client:
            # Redis implementation
            keys = redis_client.keys(f"*{key_pattern}*")
            if keys:
                redis_client.delete(*keys)
                logger.info(
                    f"Invalidated {len(keys)} cache keys matching {key_pattern}"
                )
        else:
            # SimpleCache fallback - can't delete by pattern
            logger.warning("Cannot invalidate by pattern with SimpleCache")
    except Exception as e:
        logger.error(f"Cache invalidation error: {str(e)}")


def cached_user_data(timeout: int = 300):
    """Specialized decorator for caching user data"""

    def decorator(f: Callable):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            from flask_jwt_extended import get_jwt_identity

            # Get user ID from token
            user_id = get_jwt_identity()
            if not user_id:
                return f(*args, **kwargs)

            # Generate cache key with user_id
            cache_key_str = f"user_data_{user_id}_{f.__name__}"

            # Try cache
            cached_value = cache.get(cache_key_str)
            if cached_value is not None:
                return cached_value

            # Execute and cache
            result = f(*args, **kwargs)
            cache.set(cache_key_str, result, timeout=timeout)

            return result

        return decorated_function

    return decorator


def cached_public_data(timeout: int = 600):
    """Cache public (non-user-specific) data"""

    def decorator(f: Callable):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Generate cache key from function name and request path
            path = request.path
            cache_key_str = (
                f"public_{f.__name__}_{hashlib.md5(path.encode()).hexdigest()}"
            )

            # Try cache
            cached_value = cache.get(cache_key_str)
            if cached_value is not None:
                return cached_value

            # Execute and cache
            result = f(*args, **kwargs)
            cache.set(cache_key_str, result, timeout=timeout)

            return result

        return decorated_function

    return decorator


class CacheManager:
    """Centralized cache management"""

    @staticmethod
    def get_user_key(user_id: int, key: str) -> str:
        return f"user:{user_id}:{key}"

    @staticmethod
    def get_calculation_key(calc_id: int) -> str:
        return f"calc:{calc_id}"

    @staticmethod
    def get_stats_key() -> str:
        return "stats:public"

    def set_user_data(self, user_id: int, key: str, value: Any, timeout: int = 300):
        cache_key = self.get_user_key(user_id, key)
        cache.set(cache_key, value, timeout=timeout)

    def get_user_data(self, user_id: int, key: str) -> Optional[Any]:
        cache_key = self.get_user_key(user_id, key)
        return cache.get(cache_key)

    def invalidate_user(self, user_id: int):
        """Invalidate all cache for a user"""
        try:
            redis_client = get_redis()
            if redis_client:
                pattern = f"*user:{user_id}:*"
                keys = redis_client.keys(pattern)
                if keys:
                    redis_client.delete(*keys)
                    logger.info(
                        f"Invalidated {len(keys)} cache keys for user {user_id}"
                    )
        except Exception as e:
            logger.error(f"User cache invalidation error: {str(e)}")

    def invalidate_all(self):
        """Clear entire cache (use sparingly)"""
        try:
            redis_client = get_redis()
            if redis_client:
                redis_client.flushdb()
                logger.info("Cache flushed")
            else:
                cache.clear()
        except Exception as e:
            logger.error(f"Cache clear error: {str(e)}")


cache_manager = CacheManager()
