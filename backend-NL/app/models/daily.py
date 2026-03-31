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
    """
    Convert string numbers with commas to float.
    Handles both string and numeric inputs.
    """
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


@bp.route('/review', methods=['POST'])
@jwt_required()
def review_daily_entry():
    """
    Deduct credits for reviewing the daily projection.
    Returns projection data for the daily entry review step.
    """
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
        
        # Parse and clean all number fields
        sales = clean_number(form_data.get('sales'))
        other_income = clean_number(form_data.get('other_income'))
        
        # Handle other income from custom source
        other_income_source = form_data.get('other_income_source')
        if other_income_source == 'other' and form_data.get('other_income_custom'):
            other_income = clean_number(form_data.get('other_income_custom'))
        
        cost_of_goods = clean_number(form_data.get('cost_of_goods'))
        transport = clean_number(form_data.get('transport'))
        
        # Rent: monthly amount divided by 30 for daily portion
        rent_monthly = clean_number(form_data.get('rent'))
        rent = rent_monthly / 30 if rent_monthly > 0 else 0
        
        wages = clean_number(form_data.get('wages'))
        utilities = clean_number(form_data.get('utilities'))
        ajo = clean_number(form_data.get('ajo'))
        other_expenses = clean_number(form_data.get('other_expenses'))
        
        total_income = sales + other_income
        total_expenses = cost_of_goods + transport + rent + wages + utilities + ajo + other_expenses
        profit = total_income - total_expenses
        
        # Get credit cost from config
        credit_cost = current_app.config.get('CREDIT_COSTS', {}).get('daily_review', 3)
        
        # Atomic credit deduction
        success, result = CreditBalance.atomic_deduct(
            user_id=user_id,
            amount=credit_cost,
            description="Daily entry review",
            transaction_type="spend",
            reference=f"REVIEW_{session_id}" if session_id else None
        )
        
        if not success:
            return jsonify({'error': result}), 400
        
        # Return projection data
        return jsonify({
            'success': True,
            'new_balance': result,
            'projection': {
                'total_income': total_income,
                'total_expenses': total_expenses,
                'profit': profit,
                'monthly_projected_profit': profit * 30,
                'annual_projected_profit': profit * 365,
                'estimated_tax': max(0, profit * 0.075),
                'message': 'Projection calculated successfully'
            }
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Daily review error: {str(e)}")
        return jsonify({'error': 'Failed to process review'}), 500


@bp.route("/summary", methods=["POST"])
@jwt_required()
def save_daily_summary():
    """
    Save end of day summary with credit deduction.
    Creates or updates a daily entry for the current user.
    """
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        data = request.get_json()
        
        # Check if this is a review or actual save
        is_review_only = data.get('review_only', False)
        
        # If this is a final save (not review), deduct credits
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

        # Handle date properly
        entry_date = data.get("date", date.today())
        
        if isinstance(entry_date, str):
            try:
                entry_date = datetime.strptime(entry_date, "%Y-%m-%d").date()
            except ValueError:
                return jsonify({"error": "Invalid date format. Use YYYY-MM-DD"}), 400

        # Calculate totals using clean_number for safety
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
        total_business_expenses = (
            cost_of_goods + transport + rent + wages + utilities + ajo + other_expenses
        )
        profit = total_income - total_business_expenses
        
        # Get user for tax calculation
        user = db.session.get(User, user_id)
        
        # Calculate tax based on user type
        if user and user.occupation and ('business' in user.occupation.lower() or 'owner' in user.occupation.lower()):
            estimated_tax = profit * 0.30 if profit > 0 else 0
        else:
            estimated_tax = profit * 0.075 if profit > 0 else 0

        # Check if entry already exists for this date
        existing = DailyEntry.query.filter_by(
            user_id=user_id, entry_date=entry_date
        ).first()

        if existing:
            # Update existing entry
            existing.sales = sales
            existing.other_income = other_income
            existing.other_income_source = data.get('other_income_source')
            existing.cost_of_goods = cost_of_goods
            existing.transport = transport
            existing.rent = rent
            existing.wages = wages
            existing.utilities = utilities
            existing.ajo = ajo
            existing.other_expenses = other_expenses
            existing.personal_expenses = clean_number(data.get("personal_expenses", 0))
            existing.notes = data.get('notes')
            existing.location = data.get('location')
            existing.total_income = total_income
            existing.total_business_expenses = total_business_expenses
            existing.profit = profit
            existing.estimated_tax = estimated_tax
            existing.calculate_totals()
            db.session.commit()
            entry = existing
            message = "Entry updated successfully"
        else:
            # Create new entry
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

        # Get updated credit balance if credits were deducted
        new_balance = None
        if not is_review_only:
            credit = CreditBalance.query.filter_by(user_id=user_id).first()
            new_balance = credit.balance if credit else 0

        response_data = {
            "success": True,
            "message": message,
            "entry": entry.to_dict() if hasattr(entry, 'to_dict') else {"id": entry.id},
            "totals": {
                "income": total_income,
                "expenses": total_business_expenses,
                "profit": profit,
                "estimated_tax": estimated_tax,
                "net_income": profit - estimated_tax
            }
        }
        
        if new_balance is not None:
            response_data["new_balance"] = new_balance

        return jsonify(response_data), 201

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Error saving daily summary: {str(e)}", exc_info=True)
        return jsonify({"error": f"Failed to save daily entry: {str(e)}"}), 500


@bp.route("/profile", methods=["GET"])
@jwt_required()
def get_daily_profile():
    """
    Get user's business profile based on past entries.
    Returns insights about user's business type and habits.
    """
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        user = db.session.get(User, user_id)
        if not user:
            return jsonify({"error": "User not found"}), 401

        # Get last 90 days of entries to build profile
        ninety_days_ago = datetime.utcnow() - timedelta(days=90)
        recent_entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= ninety_days_ago
        ).order_by(DailyEntry.entry_date.desc()).all()

        # Determine business type from user occupation
        business_type = 'individual'
        if user.occupation:
            occ_lower = user.occupation.lower()
            if 'business' in occ_lower or 'owner' in occ_lower or 'trader' in occ_lower:
                business_type = 'retail'
            elif 'manufacturing' in occ_lower:
                business_type = 'manufacturing'
            elif 'service' in occ_lower or 'professional' in occ_lower:
                business_type = 'service'
            elif 'farm' in occ_lower or 'agric' in occ_lower:
                business_type = 'agriculture'

        profile = {
            "hasEmployees": any(e.wages and e.wages > 0 for e in recent_entries),
            "paysRent": any(e.rent and e.rent > 0 for e in recent_entries),
            "hasTransport": any(e.transport and e.transport > 0 for e in recent_entries),
            "hasAjo": any(e.ajo and e.ajo > 0 for e in recent_entries),
            "hasUtilities": any(e.utilities and e.utilities > 0 for e in recent_entries),
            "businessType": business_type,
            "typicalDailySales": sum(e.sales or 0 for e in recent_entries[-30:]) / max(len(recent_entries[-30:]), 1) if recent_entries else 0,
            "averageProfit": sum((e.profit or 0) for e in recent_entries[-30:]) / max(len(recent_entries[-30:]), 1) if recent_entries else 0,
            "totalEntries": len(recent_entries),
            "lastEntryDate": recent_entries[0].entry_date.isoformat() if recent_entries else None
        }

        return jsonify({
            "success": True,
            "profile": profile
        }), 200

    except Exception as e:
        logger.error(f"Error getting daily profile: {str(e)}", exc_info=True)
        return jsonify({"error": "Failed to get profile"}), 500


@bp.route("/dashboard", methods=["GET"])
@jwt_required()
def get_dashboard_stats():
    """
    Get dashboard statistics for the current user.
    Returns daily, monthly, and yearly summaries.
    """
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        today = date.today()
        month_start = date(today.year, today.month, 1)
        year_start = date(today.year, 1, 1)

        # Get today's entries
        today_entry = DailyEntry.query.filter_by(
            user_id=user_id, entry_date=today
        ).first()

        today_sales = today_entry.sales if today_entry else 0
        today_expenses = today_entry.total_business_expenses if today_entry else 0
        today_profit = today_entry.profit if today_entry else 0

        # Get month's entries
        month_entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= month_start,
        ).all()

        month_sales = sum((e.sales or 0) + (e.other_income or 0) for e in month_entries)
        month_expenses = sum(e.total_business_expenses or 0 for e in month_entries)
        month_profit = sum(e.profit or 0 for e in month_entries)
        month_tax = sum(e.estimated_tax or 0 for e in month_entries)

        # Get year's entries
        year_entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= year_start,
        ).all()

        year_sales = sum((e.sales or 0) + (e.other_income or 0) for e in year_entries)
        year_expenses = sum(e.total_business_expenses or 0 for e in year_entries)
        year_profit = sum(e.profit or 0 for e in year_entries)
        year_tax = sum(e.estimated_tax or 0 for e in year_entries)

        # Get all time stats
        all_entries = DailyEntry.query.filter_by(user_id=user_id).all()
        total_sales = sum((e.sales or 0) + (e.other_income or 0) for e in all_entries)
        total_expenses = sum(e.total_business_expenses or 0 for e in all_entries)
        total_tax = sum(e.estimated_tax or 0 for e in all_entries)
        days_tracked = len(all_entries)

        # Get streak (consecutive days with entries)
        streak = 0
        if all_entries:
            sorted_entries = sorted(all_entries, key=lambda x: x.entry_date, reverse=True)
            check_date = today
            for entry in sorted_entries:
                if entry.entry_date == check_date:
                    streak += 1
                    check_date = check_date - timedelta(days=1)
                else:
                    break

        # Recent entries (last 10)
        recent = (
            DailyEntry.query.filter_by(user_id=user_id)
            .order_by(DailyEntry.entry_date.desc())
            .limit(10)
            .all()
        )

        recent_entries = []
        for e in recent:
            recent_entries.append({
                "id": e.id,
                "date": e.entry_date.strftime("%b %d"),
                "description": "End of Day Summary",
                "amount": e.sales,
                "type": "income",
                "category": "Sales",
                "profit": e.profit,
                "tax": e.estimated_tax
            })

        # Calculate tax eligibility (NTA 2025 threshold: ₦800,000/year)
        tax_threshold = 800000
        annual_projection = (month_profit / max(len(month_entries), 1)) * 365 if month_entries else 0
        is_tax_eligible = annual_projection > tax_threshold

        return jsonify({
            "success": True,
            "stats": {
                "todaySales": today_sales,
                "todayExpenses": today_expenses,
                "todayProfit": today_profit,
                "monthSales": month_sales,
                "monthExpenses": month_expenses,
                "monthProfit": month_profit,
                "monthTax": month_tax,
                "yearSales": year_sales,
                "yearExpenses": year_expenses,
                "yearProfit": year_profit,
                "yearTax": year_tax,
                "totalSales": total_sales,
                "totalExpenses": total_expenses,
                "totalTax": total_tax,
                "daysTracked": days_tracked,
                "streak": streak,
                "taxThreshold": tax_threshold,
                "annualProjection": annual_projection,
                "isTaxEligible": is_tax_eligible,
                "amountToThreshold": max(0, tax_threshold - annual_projection),
                "recentEntries": recent_entries[:10],
            },
        }), 200

    except Exception as e:
        logger.error(f"Error getting dashboard stats: {str(e)}", exc_info=True)
        return jsonify({"error": "Failed to get dashboard stats"}), 500


@bp.route("/month", methods=["GET"])
@jwt_required()
def get_month_data():
    """
    Get detailed data for a specific month.
    Query parameter: month=YYYY-MM
    """
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        month = request.args.get("month")
        if not month:
            return jsonify({"error": "Month parameter required"}), 400

        try:
            year, month_num = map(int, month.split("-"))
        except ValueError:
            return jsonify({"error": "Invalid month format. Use YYYY-MM"}), 400

        month_start = date(year, month_num, 1)
        if month_num == 12:
            month_end = date(year + 1, 1, 1)
        else:
            month_end = date(year, month_num + 1, 1)

        entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= month_start,
            DailyEntry.entry_date < month_end,
        ).order_by(DailyEntry.entry_date).all()

        daily_data = []
        total_sales = 0
        total_expenses = 0
        total_profit = 0
        total_tax = 0

        for entry in entries:
            day_sales = (entry.sales or 0) + (entry.other_income or 0)
            day_expenses = entry.total_business_expenses or 0
            day_profit = entry.profit or 0
            day_tax = entry.estimated_tax or 0

            total_sales += day_sales
            total_expenses += day_expenses
            total_profit += day_profit
            total_tax += day_tax

            daily_data.append({
                "date": entry.entry_date.strftime("%Y-%m-%d"),
                "sales": day_sales,
                "expenses": day_expenses,
                "profit": day_profit,
                "tax": day_tax,
                "breakdown": {
                    "cost_of_goods": entry.cost_of_goods or 0,
                    "transport": entry.transport or 0,
                    "rent": entry.rent or 0,
                    "wages": entry.wages or 0,
                    "utilities": entry.utilities or 0,
                    "ajo": entry.ajo or 0,
                    "other": entry.other_expenses or 0
                }
            })

        avg_daily_profit = total_profit / max(len(entries), 1)
        
        # Calculate VAT (simplified - 7.5% on sales if applicable)
        vat_collected = total_sales * 0.075
        vat_paid = total_expenses * 0.075
        vat_payable = max(0, vat_collected - vat_paid)

        # WHT (simplified - 5% on profit)
        wht_deducted = total_profit * 0.05 if total_profit > 0 else 0
        wht_payable = wht_deducted

        # Year-to-date comparison
        ytd_start = date(year, 1, 1)
        ytd_entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= ytd_start,
            DailyEntry.entry_date < month_end,
        ).all()
        ytd_profit = sum(e.profit or 0 for e in ytd_entries)
        
        # Previous month comparison
        if month_num > 1:
            prev_month_start = date(year, month_num - 1, 1)
            prev_month_end = month_start
        else:
            prev_month_start = date(year - 1, 12, 1)
            prev_month_end = date(year, 1, 1)
            
        prev_entries = DailyEntry.query.filter(
            DailyEntry.user_id == user_id,
            DailyEntry.entry_date >= prev_month_start,
            DailyEntry.entry_date < prev_month_end,
        ).all()
        prev_month_profit = sum(e.profit or 0 for e in prev_entries)
        
        month_over_month_change = ((total_profit - prev_month_profit) / max(prev_month_profit, 1)) * 100 if prev_month_profit > 0 else 0

        # Annual estimate
        months_passed = month_num
        estimated_annual_tax = (total_tax / months_passed) * 12 if months_passed > 0 else 0
        estimated_annual_profit = (total_profit / months_passed) * 12 if months_passed > 0 else 0

        progress_percent = min(100, int((months_passed / 12) * 100))

        return jsonify({
            "success": True,
            "data": {
                "month": f"{year}-{month_num:02d}",
                "summary": {
                    "total_sales": total_sales,
                    "total_expenses": total_expenses,
                    "profit": total_profit,
                    "estimated_tax": total_tax,
                    "avg_daily_profit": avg_daily_profit,
                    "days_recorded": len(entries)
                },
                "taxes": {
                    "vat_collected": vat_collected,
                    "vat_paid": vat_paid,
                    "vat_payable": vat_payable,
                    "wht_deducted": wht_deducted,
                    "wht_payable": wht_payable,
                    "total_tax_liability": vat_payable + wht_payable
                },
                "trends": {
                    "ytd_profit": ytd_profit,
                    "prev_month_profit": prev_month_profit,
                    "month_over_month_change": round(month_over_month_change, 2),
                    "estimated_annual_tax": estimated_annual_tax,
                    "estimated_annual_profit": estimated_annual_profit,
                    "progress_percent": progress_percent
                },
                "daily_breakdown": daily_data
            },
        }), 200

    except Exception as e:
        logger.error(f"Error getting month data: {str(e)}", exc_info=True)
        return jsonify({"error": "Failed to get month data"}), 500


@bp.route("/delete/<date>", methods=["DELETE"])
@jwt_required()
def delete_entry(date):
    """Delete a specific daily entry"""
    user_id = get_jwt_identity()
    
    if isinstance(user_id, str):
        try:
            user_id = int(user_id)
        except ValueError:
            return jsonify({"error": "Invalid token"}), 401

    try:
        entry_date = datetime.strptime(date, "%Y-%m-%d").date()
        entry = DailyEntry.query.filter_by(
            user_id=user_id,
            entry_date=entry_date
        ).first()

        if not entry:
            return jsonify({"error": "Entry not found"}), 404

        db.session.delete(entry)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Entry deleted successfully"
        }), 200

    except ValueError:
        return jsonify({"error": "Invalid date format. Use YYYY-MM-DD"}), 400
    except Exception as e:
        db.session.rollback()
        logger.error(f"Error deleting entry: {str(e)}", exc_info=True)
        return jsonify({"error": "Failed to delete entry"}), 500