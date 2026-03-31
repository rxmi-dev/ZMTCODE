# backend-NL/app/routes/daily.py
from flask import Blueprint, request, jsonify, current_app
from datetime import datetime, date, timedelta
from app.extensions import db
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.daily_entry import DailyEntry
from app.models.credit import CreditBalance
from app.models.user import User
import logging

logger = logging.getLogger(__name__)

bp = Blueprint('daily', __name__, url_prefix='/api/daily')


def clean_number(value):
    """Convert string numbers with commas to float"""
    if value is None or value == '':
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        cleaned = value.replace(',', '').strip()
        try:
            return float(cleaned)
        except ValueError:
            return 0.0
    return 0.0


@bp.route("/ping", methods=["GET"])
def ping():
    return jsonify({"message": "pong"}), 200


@bp.route('/review', methods=['POST'])
@jwt_required()
def review_daily_entry():
    """Deduct credits and return projection"""
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({'error': 'Invalid token'}), 401

    try:
        data = request.get_json() or {}
        session_id = data.get('session_id')
        form_data = data.get('form_data', {})
        
        sales = clean_number(form_data.get('sales'))
        other_income = clean_number(form_data.get('other_income'))
        cost_of_goods = clean_number(form_data.get('cost_of_goods'))
        transport = clean_number(form_data.get('transport'))
        rent_monthly = clean_number(form_data.get('rent'))
        rent = rent_monthly / 30 if rent_monthly > 0 else 0
        wages = clean_number(form_data.get('wages'))
        utilities = clean_number(form_data.get('utilities'))
        ajo = clean_number(form_data.get('ajo'))
        other_expenses = clean_number(form_data.get('other_expenses'))
        
        total_income = sales + other_income
        total_expenses = cost_of_goods + transport + rent + wages + utilities + ajo + other_expenses
        profit = total_income - total_expenses
        
        credit_cost = current_app.config.get('CREDIT_COSTS', {}).get('daily_review', 3)
        
        success, result = CreditBalance.atomic_deduct(
            user_id=user_id,
            amount=credit_cost,
            description="Daily entry review",
            transaction_type="spend",
            reference=f"REVIEW_{session_id}" if session_id else None
        )
        
        if not success:
            return jsonify({'error': result}), 400
        
        return jsonify({
            'success': True,
            'new_balance': result,
            'projection': {
                'total_income': total_income,
                'total_expenses': total_expenses,
                'profit': profit,
                'monthly_projected_profit': profit * 30,
                'annual_projected_profit': profit * 365,
                'estimated_tax': max(0, profit * 0.075)
            }
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Review error: {str(e)}")
        return jsonify({'error': str(e)}), 500


@bp.route("/summary", methods=["POST"])
@jwt_required()
def save_daily_summary():
    """Save daily entry with credit deduction"""
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        
        is_review_only = data.get('review_only', False)
        
        if not is_review_only:
            credit_cost = current_app.config['CREDIT_COSTS']['daily_save']
            success, result = CreditBalance.atomic_deduct(
                user_id=user_id,
                amount=credit_cost,
                description="Daily entry save",
                transaction_type="spend"
            )
            if not success:
                return jsonify({"error": result}), 400

        entry_date = data.get("date", date.today())
        if isinstance(entry_date, str):
            entry_date = datetime.strptime(entry_date, "%Y-%m-%d").date()

        sales = clean_number(data.get("sales", 0))
        other_income = clean_number(data.get("other_income", 0))
        cost_of_goods = clean_number(data.get("cost_of_goods", 0))
        transport = clean_number(data.get("transport", 0))
        rent = clean_number(data.get("rent", 0))
        wages = clean_number(data.get("wages", 0))
        utilities = clean_number(data.get("utilities", 0))
        ajo = clean_number(data.get("ajo", 0))
        other_expenses = clean_number(data.get("other_expenses", 0))

        total_income = sales + other_income
        total_business_expenses = cost_of_goods + transport + rent + wages + utilities + ajo + other_expenses
        profit = total_income - total_business_expenses
        
        user = db.session.get(User, user_id)
        
        if user and user.occupation and ('business' in user.occupation.lower() or 'owner' in user.occupation.lower()):
            estimated_tax = profit * 0.30 if profit > 0 else 0
        else:
            estimated_tax = profit * 0.075 if profit > 0 else 0

        existing = DailyEntry.query.filter_by(user_id=user_id, entry_date=entry_date).first()

        if existing:
            existing.sales = sales
            existing.other_income = other_income
            existing.cost_of_goods = cost_of_goods
            existing.transport = transport
            existing.rent = rent
            existing.wages = wages
            existing.utilities = utilities
            existing.ajo = ajo
            existing.other_expenses = other_expenses
            existing.total_income = total_income
            existing.total_business_expenses = total_business_expenses
            existing.profit = profit
            existing.estimated_tax = estimated_tax
            existing.calculate_totals()
            db.session.commit()
            message = "Entry updated successfully"
        else:
            entry = DailyEntry(
                user_id=user_id,
                entry_date=entry_date,
                sales=sales,
                other_income=other_income,
                other_income_source=data.get('other_income_source'),
                cost_of_goods=cost_of_goods,
                transport=transport,
                rent=rent,
                wages=wages,
                utilities=utilities,
                ajo=ajo,
                other_expenses=other_expenses,
                personal_expenses=clean_number(data.get("personal_expenses", 0)),
                notes=data.get('notes'),
                location=data.get('location'),
                total_income=total_income,
                total_business_expenses=total_business_expenses,
                profit=profit,
                estimated_tax=estimated_tax,
            )
            entry.calculate_totals()
            db.session.add(entry)
            db.session.commit()
            message = "Entry saved successfully"

        new_balance = None
        if not is_review_only:
            credit = CreditBalance.query.filter_by(user_id=user_id).first()
            new_balance = credit.balance if credit else 0

        return jsonify({
            "success": True,
            "message": message,
            "new_balance": new_balance
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@bp.route("/dashboard", methods=["GET"])
@jwt_required()
def get_dashboard_stats():
    """Get dashboard statistics"""
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        today = date.today()
        month_start = date(today.year, today.month, 1)
        
        month_entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= month_start,
        ).all()
        
        month_sales = sum((e.sales or 0) + (e.other_income or 0) for e in month_entries)
        month_expenses = sum(e.total_business_expenses or 0 for e in month_entries)
        month_profit = sum(e.profit or 0 for e in month_entries)
        
        return jsonify({
            "success": True,
            "stats": {
                "monthSales": month_sales,
                "monthExpenses": month_expenses,
                "monthProfit": month_profit,
                "daysTracked": len(month_entries),
                "recentEntries": []
            }
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/profile", methods=["GET"])
@jwt_required()
def get_daily_profile():
    """Get user profile"""
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        user = db.session.get(User, user_id)
        return jsonify({
            "success": True,
            "profile": {
                "businessType": "individual",
                "totalEntries": 0,
                "lastEntryDate": None
            }
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/month", methods=["GET"])
@jwt_required()
def get_month_data():
    """Get month data"""
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        month = request.args.get("month")
        if not month:
            return jsonify({"error": "Month required"}), 400
            
        year, month_num = map(int, month.split("-"))
        month_start = date(year, month_num, 1)
        
        entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= month_start,
            DailyEntry.entry_date < date(year, month_num + 1, 1) if month_num < 12 else date(year + 1, 1, 1)
        ).all()
        
        return jsonify({
            "success": True,
            "data": {
                "month": month,
                "summary": {
                    "total_sales": sum((e.sales or 0) + (e.other_income or 0) for e in entries),
                    "total_expenses": sum(e.total_business_expenses or 0 for e in entries),
                    "profit": sum(e.profit or 0 for e in entries),
                    "days_recorded": len(entries)
                },
                "daily_breakdown": []
            }
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/delete/<date>", methods=["DELETE"])
@jwt_required()
def delete_entry(date):
    """Delete entry"""
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        entry_date = datetime.strptime(date, "%Y-%m-%d").date()
        entry = DailyEntry.query.filter_by(user_id=user_id, entry_date=entry_date).first()
        
        if not entry:
            return jsonify({"error": "Entry not found"}), 404
            
        db.session.delete(entry)
        db.session.commit()
        
        return jsonify({"success": True, "message": "Entry deleted"}), 200
    except ValueError:
        return jsonify({"error": "Invalid date format"}), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500