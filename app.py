from flask import Flask, jsonify, render_template, request
from model import load_model
from behavioral_analysis import BehavioralBaselineAnalyzer, create_behavioral_analyzer_from_transactions
from geo_analysis import GeoRiskAnalyzer, create_geo_analyzer_from_transactions
from datetime import datetime
import json
import os
import pandas as pd

app = Flask(__name__)

# Add Python built-in functions to Jinja2 globals
app.jinja_env.globals.update(min=min, max=max)

model = load_model()

# Initialize ML analyzers
behavioral_analyzer = None
geo_analyzer = None

def init_analyzers():
    """Initialize behavioral and geo-risk analyzers from transaction history."""
    global behavioral_analyzer, geo_analyzer
    try:
        behavioral_analyzer = create_behavioral_analyzer_from_transactions(HISTORY_FILE)
        geo_analyzer = create_geo_analyzer_from_transactions(HISTORY_FILE, n_clusters=5)
        print("[Analyzers] Behavioral and Geo-Risk analyzers initialized successfully")
    except Exception as e:
        print(f"[Analyzers] Error initializing analyzers: {e}")
        # Create empty analyzers
        behavioral_analyzer = BehavioralBaselineAnalyzer()
        geo_analyzer = GeoRiskAnalyzer()

# Simple in-memory storage for transactions (for demo purposes)
# In production, use a database
transactions = []

HISTORY_FILE = os.path.join(os.path.dirname(__file__), "transactions.json")

def load_transactions():
    global transactions
    if os.path.exists(HISTORY_FILE):
        try:
            with open(HISTORY_FILE, 'r') as f:
                transactions = json.load(f)
            # Initialize analyzers after loading transactions
            init_analyzers()
        except:
            transactions = []

def save_transactions():
    with open(HISTORY_FILE, 'w') as f:
        json.dump(transactions, f, indent=2)
    # Reinitialize analyzers with new data
    init_analyzers()

load_transactions()

@app.route("/")
def dashboard():
    total_transactions = len(transactions)
    fraud_count = sum(1 for t in transactions if t['prediction'] == 'Fraud')
    safe_count = sum(1 for t in transactions if t['prediction'] == 'Safe')
    total_amount = sum(float(t.get('amount', 0)) for t in transactions)
    average_transaction = round(total_amount / total_transactions, 2) if total_transactions else 0
    fraud_rate = round((fraud_count / total_transactions) * 100, 1) if total_transactions else 0
    avg_risk_score = round(sum(float(t.get('risk_score', 0)) for t in transactions) / total_transactions, 1) if total_transactions else 0
    transactions_per_minute = round(max(min(total_transactions / 8, 22), 1), 1) if total_transactions else 1
    blocked_payments = fraud_count  # Blocked payments = detected fraud transactions
    
    # Calculate category fraud breakdown
    location_fraud = {}
    for t in transactions:
        loc = t.get('location', 'Unknown')
        if loc not in location_fraud:
            location_fraud[loc] = {'fraud': 0, 'total': 0}
        location_fraud[loc]['total'] += 1
        if t['prediction'] == 'Fraud':
            location_fraud[loc]['fraud'] += 1
    
    # Get recent transactions for feed and standardize time display
    recent_transactions = []
    for tx in transactions[-10:]:
        formatted_time = format_transaction_time(tx.get('time'))
        recent_transactions.append({
            **tx,
            'formatted_time': formatted_time
        })
    recent_transactions.reverse()  # Most recent first
    
    # Calculate hourly trend data
    hourly_data = {}
    for t in transactions:
        hour = t.get('time', 'Unknown')[:2] if t.get('time') else '00'
        if hour not in hourly_data:
            hourly_data[hour] = 0
        hourly_data[hour] += 1
    
    insight_message = "Fraud alert volume is stable with stronger monitoring across high-risk locations."
    fraud_increased = fraud_count > 5
    
    # Define system accuracy constant
    system_accuracy = 92
    
    # Calculate trend data for visual indicators
    # Split transactions into recent and older for trend calculation
    mid_point = len(transactions) // 2 if len(transactions) > 1 else 1
    recent_txs = transactions[mid_point:] if len(transactions) > 1 else transactions
    older_txs = transactions[:mid_point] if len(transactions) > 1 else []
    
    recent_fraud = sum(1 for t in recent_txs if t['prediction'] == 'Fraud')
    older_fraud = sum(1 for t in older_txs if t['prediction'] == 'Fraud')
    fraud_trend = 'up' if recent_fraud > older_fraud else 'down' if recent_fraud < older_fraud else 'stable'
    fraud_change = round(((recent_fraud - older_fraud) / (older_fraud + 1)) * 100)
    
    success_rate = system_accuracy  # Using constant for demo
    success_trend = 'stable'  # Using constant for demo
    success_change = 0
    
    avg_risk_recent = round(sum(float(t.get('risk_score', 0)) for t in recent_txs) / len(recent_txs), 1) if recent_txs else 0
    avg_risk_older = round(sum(float(t.get('risk_score', 0)) for t in older_txs) / len(older_txs), 1) if older_txs else 0
    risk_trend = 'up' if avg_risk_recent > avg_risk_older else 'down' if avg_risk_recent < avg_risk_older else 'stable'
    risk_change = round(((avg_risk_recent - avg_risk_older) / (avg_risk_older + 1)) * 100) if avg_risk_older > 0 else 0
    
    blocked_change = 0  # Demo value
    blocked_trend = 'stable'  # Demo value

    return render_template(
        "dashboard.html",
        total_transactions=total_transactions,
        fraud_count=fraud_count,
        safe_count=safe_count,
        total_amount=round(total_amount, 2),
        average_transaction=average_transaction,
        fraud_rate=fraud_rate,
        system_accuracy=system_accuracy,
        avg_risk_score=avg_risk_score,
        transactions_per_minute=transactions_per_minute,
        blocked_payments=blocked_payments,
        insight_message=insight_message,
        transactions=transactions,
        transactions_json=json.dumps(transactions),
        location_fraud=json.dumps(location_fraud),
        hourly_data=json.dumps(hourly_data),
        recent_transactions=recent_transactions,
        fraud_status="alert" if fraud_count > 5 else "normal",
        fraud_trend=fraud_trend,
        fraud_change=fraud_change,
        risk_trend=risk_trend,
        risk_change=risk_change,
        success_trend=success_trend,
        success_change=success_change,
        blocked_trend=blocked_trend,
        blocked_change=blocked_change
    )

@app.route("/alerts")
def alerts_page():
    """Render the comprehensive Alerts page with real-time data"""
    total_transactions = len(transactions)
    fraud_count = sum(1 for t in transactions if t['prediction'] == 'Fraud')
    safe_count = total_transactions - fraud_count
    avg_risk_score = round(sum(float(t.get('risk_score', 0)) for t in transactions) / total_transactions, 1) if total_transactions > 0 else 0
    
    system_accuracy = 92
    transactions_per_minute = len([t for t in transactions if t.get('time', '').startswith('14')])
    location_fraud = [t for t in transactions if t['prediction'] == 'Fraud']
    
    return render_template(
        "real_time_alerts.html",
        fraud_count=fraud_count,
        safe_count=safe_count,
        avg_risk_score=avg_risk_score,
        system_accuracy=system_accuracy,
        transactions_per_minute=transactions_per_minute,
        location_fraud=location_fraud,
        total_transactions=total_transactions
    )

@app.route("/api/live-metrics")
def live_metrics():
    """API endpoint for live dashboard metrics updates"""
    total_transactions = len(transactions)
    fraud_count = sum(1 for t in transactions if t['prediction'] == 'Fraud')
    safe_count = total_transactions - fraud_count
    total_amount = sum(float(t.get('amount', 0)) for t in transactions)
    fraud_rate = round((fraud_count / total_transactions) * 100, 1) if total_transactions > 0 else 0
    avg_risk_score = round(sum(float(t.get('risk_score', 0)) for t in transactions) / total_transactions, 1) if total_transactions > 0 else 0
    
    return jsonify({
        'total_transactions': total_transactions,
        'fraud_count': fraud_count,
        'safe_count': safe_count,
        'total_amount': round(total_amount, 2),
        'fraud_rate': fraud_rate,
        'avg_risk_score': avg_risk_score,
        'recent_transactions': transactions[-5:]
    })

@app.route("/api/ai-insights")
def ai_insights():
    """API endpoint for AI Status Panel - provides real-time fraud detection insights"""
    total_transactions = len(transactions)
    fraud_count = sum(1 for t in transactions if t['prediction'] == 'Fraud')
    safe_count = total_transactions - fraud_count
    avg_risk_score = round(sum(float(t.get('risk_score', 0)) for t in transactions) / total_transactions, 1) if total_transactions > 0 else 0
    fraud_rate = round((fraud_count / total_transactions) * 100, 1) if total_transactions > 0 else 0
    transactions_per_minute = round(max(min(total_transactions / 8, 22), 1), 1) if total_transactions else 1
    system_accuracy = 92
    
    # Calculate trend data
    mid_point = len(transactions) // 2 if len(transactions) > 1 else 1
    recent_TXs = transactions[mid_point:] if len(transactions) > 1 else transactions
    older_txs = transactions[:mid_point] if len(transactions) > 1 else []
    recent_fraud = sum(1 for t in recent_TXs if t['prediction'] == 'Fraud')
    older_fraud = sum(1 for t in older_txs if t['prediction'] == 'Fraud')
    fraud_trend = 'up' if recent_fraud > older_fraud else 'down' if recent_fraud < older_fraud else 'stable'
    fraud_change = round(((recent_fraud - older_fraud) / (older_fraud + 1)) * 100) if older_fraud > 0 else 0
    
    # Risk indicators
    unusual_activity = 'HIGH' if fraud_count > 5 else 'MEDIUM' if fraud_count > 2 else 'LOW'
    location_fraud = {}
    for t in transactions:
        loc = t.get('location', 'Unknown')
        if loc not in location_fraud:
            location_fraud[loc] = {'fraud': 0, 'total': 0}
        location_fraud[loc]['total'] += 1
        if t['prediction'] == 'Fraud':
            location_fraud[loc]['fraud'] += 1
    
    # Generate AI insights
    latest_tx = transactions[-1] if transactions else None
    
    insights = {
        'model_status': 'Active',
        'detection_speed': '0.8s',
        'accuracy': system_accuracy,
        'uptime': '99.8%',
        'total_transactions': total_transactions,
        'fraud_count': fraud_count,
        'safe_count': safe_count,
        'avg_risk_score': avg_risk_score,
        'fraud_rate': fraud_rate,
        'fraud_trend': fraud_trend,
        'fraud_change': fraud_change,
        'transactions_per_minute': transactions_per_minute,
        'unusual_activity': unusual_activity,
        'unique_locations': len(location_fraud),
        'latest_transaction': {
            'id': latest_tx.get('id', 'N/A'),
            'amount': latest_tx.get('amount', 0),
            'location': latest_tx.get('location', 'Unknown'),
            'time': latest_tx.get('time', 'Unknown'),
            'risk_score': latest_tx.get('risk_score', 0),
            'prediction': latest_tx.get('prediction', 'Unknown'),
            'confidence': latest_tx.get('confidence', system_accuracy)
        } if latest_tx else None,
        'risk_indicators': {
            'unusual_activity': unusual_activity,
            'login_attempts': 'Normal',
            'location_count': len(location_fraud),
            'transaction_velocity': transactions_per_minute
        },
        'alerts': []
    }
    
    # Generate alerts based on current state
    if fraud_count > 0:
        insights['alerts'].append({
            'type': 'danger',
            'icon': '🚨',
            'title': 'Fraud Alert',
            'message': f'{fraud_count} fraudulent transaction(s) detected in real-time',
            'time': 'Just now'
        })
    
    if avg_risk_score > 50:
        insights['alerts'].append({
            'type': 'warning',
            'icon': '⚠️',
            'title': 'High Risk Activity',
            'message': f'Average risk score elevated to {avg_risk_score}. Verify recent transactions.',
            'time': '2 minutes ago'
        })
    
    insights['alerts'].append({
        'type': 'info',
        'icon': 'ℹ️',
        'title': 'System Health Check',
        'message': f'AI Model running at {system_accuracy}% accuracy. All systems operational.',
        'time': '5 minutes ago'
    })
    
    insights['alerts'].append({
        'type': 'success',
        'icon': '✓',
        'title': 'Safe Transactions',
        'message': f'{safe_count} transactions validated as safe by ML model.',
        'time': '15 minutes ago'
    })
    
    return jsonify(insights)

@app.route("/analyze")
def analyze():
    return render_template("analyze.html")

@app.route("/analyze-react")
def analyze_react():
    return render_template("analyze_react.html")

def format_transaction_time(value):
    raw = (value or '').strip()
    if not raw or raw == '8888':
        return 'Unknown'

    patterns = [
        '%Y-%m-%dT%H:%M:%S',
        '%Y-%m-%dT%H:%M',
        '%Y-%m-%d %H:%M:%S',
        '%Y-%m-%d %H:%M',
        '%d-%m-%Y %H:%M',
        '%d/%m/%Y %H:%M',
        '%m/%d/%Y %H:%M',
        '%H:%M:%S',
        '%H:%M',
        '%I:%M %p',
    ]

    for pattern in patterns:
        try:
            parsed = datetime.strptime(raw, pattern)
            return parsed.strftime('%I:%M %p')
        except ValueError:
            continue

    return 'Unknown'

@app.route("/history")
def history():
    history_transactions = []
    for transaction in transactions:
        formatted_time = format_transaction_time(transaction.get('time'))
        history_transactions.append({
            **transaction,
            'formatted_time': formatted_time
        })

    total_transactions = len(history_transactions)
    high_risk_count = sum(1 for t in history_transactions if str(t.get('prediction', '')).lower() == 'fraud')
    safe_count = sum(1 for t in history_transactions if str(t.get('prediction', '')).lower() == 'safe')
    avg_risk_score = round(
        sum(float(t.get('risk_score', 0)) for t in history_transactions) / total_transactions,
        1
    ) if total_transactions else 0

    return render_template(
        "history.html",
        transactions=history_transactions,
        total_transactions=total_transactions,
        high_risk_count=high_risk_count,
        safe_count=safe_count,
        avg_risk_score=avg_risk_score
    )

@app.route("/predict", methods=["POST"])
def predict():
    if not request.is_json:
        return jsonify({"error": "Only JSON requests are accepted."}), 415

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Invalid or missing JSON body."}), 400

    required_fields = ["transaction_amount", "location", "time", "payment_method"]
    missing = [field for field in required_fields if field not in data]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    try:
        amount = float(data["transaction_amount"])
    except (ValueError, TypeError):
        return jsonify({"error": "Transaction amount must be a number."}), 400

    request_data = {
        "transaction_amount": amount,
        "location": str(data["location"]).strip(),
        "time": str(data["time"]).strip(),
        "payment_method": str(data["payment_method"]).strip(),
    }

    try:
        result = model.predict(request_data)

        transaction_record = {
            "id": len(transactions) + 1,
            "amount": amount,
            "location": data["location"],
            "time": data["time"],
            "payment_method": data["payment_method"],
            "prediction": result["prediction"],
            "risk_score": result["risk_score"],
            "confidence": result["confidence"]
        }
        transactions.append(transaction_record)
        save_transactions()

        return jsonify({
            "prediction": result["prediction"],
            "risk_score": result["risk_score"],
            "confidence": result["confidence"],
            "explanation": "Transaction seems normal" if result["prediction"] == "Safe" else "Unusual pattern detected"
        })
    except Exception as exc:
        import traceback
        error_message = str(exc)
        print("Predict route error:", error_message)
        traceback.print_exc()
        return jsonify({"error": f"Server error: {error_message}"}), 500


# ============================================================================
# ML-POWERED ENDPOINTS: GEO-RISK
# ============================================================================

@app.route("/api/behavioral-baseline", methods=["GET"])
def behavioral_baseline():
    """Get behavioral baseline analysis with time-series data and anomaly detection."""
    try:
        # Always use transaction data as source
        if len(transactions) >= 3:
            # Sort transactions by time
            sorted_txns = sorted(transactions, key=lambda t: t.get('time', '00:00'))
            
            timeSeriesData = []
            anomalies = []
            amounts = []
            locations = {}
            payment_methods = {}
            
            for idx, txn in enumerate(sorted_txns):
                amount = float(txn.get('amount', 0))
                risk_score = float(txn.get('risk_score', 0))
                timestamp = txn.get('timestamp', txn.get('time', ''))
                location = txn.get('location', 'Unknown')
                payment_method = txn.get('payment_method', 'Unknown')
                
                amounts.append(amount)
                
                # Track locations and payment methods
                locations[location] = locations.get(location, 0) + 1
                payment_methods[payment_method] = payment_methods.get(payment_method, 0) + 1
                
                timeSeriesData.append({
                    'timestamp': timestamp,
                    'amount': amount,
                    'location': location,
                    'hour': idx,
                    'risk_score': risk_score,
                    'payment_method': payment_method
                })
                
                # Mark high-risk or fraud as anomalies
                if txn.get('prediction') == 'Fraud' or risk_score > 50:
                    anomalies.append({
                        'timestamp': timestamp,
                        'amount': amount,
                        'risk_score': risk_score,
                        'reason': txn.get('prediction', 'High Risk')
                    })
            
            # Calculate statistics
            baseline_mean = sum(amounts) / len(amounts) if amounts else 0
            baseline_std = (sum((x - baseline_mean) ** 2 for x in amounts) / len(amounts)) ** 0.5 if amounts else 0
            baseline_min = min(amounts) if amounts else 0
            baseline_max = max(amounts) if amounts else 0
            
            # Calculate anomaly score
            anomaly_score = (len(anomalies) / len(transactions) * 100) if len(transactions) > 0 else 0
            anomaly_score = min(anomaly_score * 5, 100)
            
            # Calculate z-score for latest transaction
            latest_amount = amounts[-1] if amounts else baseline_mean
            z_score = abs((latest_amount - baseline_mean) / baseline_std) if baseline_std > 0 else 0
            
            # Calculate financial metrics
            total_spending = sum(amounts)
            
            # Average spending (weekly/monthly estimate)
            avg_spending = baseline_mean
            # Estimate weekly spending (assuming transactions spread over time)
            weekly_spending = total_spending
            monthly_spending = total_spending * 4  # Rough estimate
            
            # Transaction frequency
            tx_frequency = len(transactions)
            # Estimate frequency per day/week (rough estimate based on available data)
            frequency_per_day = round(len(transactions) / 7, 2) if len(transactions) > 0 else 0
            frequency_per_week = len(transactions)
            
            # Top spending category (by location/payment method frequency)
            top_location = max(locations.items(), key=lambda x: x[1])[0] if locations else 'Unknown'
            top_payment_method = max(payment_methods.items(), key=lambda x: x[1])[0] if payment_methods else 'Unknown'
            
            # Recent spending deviation
            recent_deviation = latest_amount - baseline_mean
            recent_deviation_percentage = ((latest_amount - baseline_mean) / baseline_mean * 100) if baseline_mean > 0 else 0
            
            # Determine pattern status with enhanced classifications
            anomaly_rate = len(anomalies) / len(transactions) if len(transactions) > 0 else 0
            if anomaly_rate == 0:
                pattern_status = 'Stable'
            elif anomaly_rate < 0.05:
                pattern_status = 'Stable'
            elif anomaly_rate < 0.15:
                pattern_status = 'Pattern Change'
            else:
                pattern_status = 'High Risk'
            
            # Calculate confidence
            data_quality = min(len(transactions) / 100, 1)
            confidence = int(75 + data_quality * 20)
            
            # Determine if sufficient data
            has_sufficient_data = len(transactions) >= 5
            
            return jsonify({
                'status': 'success',
                'data': {
                    'timeSeriesData': timeSeriesData,
                    'anomalies': anomalies,
                    'baseline_mean': float(baseline_mean),
                    'baseline_std': float(baseline_std),
                    'baseline_min': float(baseline_min),
                    'baseline_max': float(baseline_max),
                },
                'metrics': {
                    'anomaly_score': float(round(anomaly_score, 2)),
                    'z_score': float(round(z_score, 2)),
                    'pattern_status': pattern_status,
                    'confidence': confidence,
                    'total_transactions': len(transactions),
                    'anomalies_detected': len(anomalies)
                },
                'financial_metrics': {
                    'average_spending': float(round(avg_spending, 2)),
                    'weekly_spending': float(round(weekly_spending, 2)),
                    'monthly_spending': float(round(monthly_spending, 2)),
                    'total_spending': float(round(total_spending, 2)),
                    'transaction_frequency': tx_frequency,
                    'frequency_per_day': float(frequency_per_day),
                    'frequency_per_week': frequency_per_week,
                    'top_spending_location': top_location,
                    'top_payment_method': top_payment_method,
                    'recent_deviation': float(round(recent_deviation, 2)),
                    'recent_deviation_percentage': float(round(recent_deviation_percentage, 2)),
                    'recent_deviation_direction': 'increase' if recent_deviation > 0 else 'decrease' if recent_deviation < 0 else 'stable'
                },
                'has_sufficient_data': has_sufficient_data
            }), 200
        
        # Minimal data available - return defaults
        return jsonify({
            'status': 'success',
            'data': {
                'timeSeriesData': [],
                'anomalies': [],
                'baseline_mean': 0,
                'baseline_std': 0,
                'baseline_min': 0,
                'baseline_max': 0,
            },
            'metrics': {
                'anomaly_score': 0,
                'z_score': 0,
                'pattern_status': 'Insufficient Data',
                'confidence': 0,
                'total_transactions': 0,
                'anomalies_detected': 0
            },
            'financial_metrics': {
                'average_spending': 0,
                'weekly_spending': 0,
                'monthly_spending': 0,
                'total_spending': 0,
                'transaction_frequency': 0,
                'frequency_per_day': 0,
                'frequency_per_week': 0,
                'top_spending_location': 'N/A',
                'top_payment_method': 'N/A',
                'recent_deviation': 0,
                'recent_deviation_percentage': 0,
                'recent_deviation_direction': 'stable'
            },
            'has_sufficient_data': False
        }), 200
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'status': 'error',
            'message': str(e),
            'data': {
                'timeSeriesData': [],
                'anomalies': []
            }
        }), 200


@app.route("/api/transaction/<int:transaction_id>/behavioral-anomaly", methods=["GET"])
def get_transaction_behavioral_anomaly(transaction_id):
    """Get behavioral anomaly score for a specific transaction."""
    try:
        # Find transaction
        transaction = None
        for t in transactions:
            if t.get('id') == transaction_id:
                transaction = t
                break
        
        if not transaction:
            return jsonify({'error': 'Transaction not found'}), 404
        
        if not behavioral_analyzer or not behavioral_analyzer.is_trained:
            return jsonify({
                'anomaly_score': 0,
                'anomaly_flag': False,
                'reason': 'Behavioral model not trained'
            }), 200
        
        result = behavioral_analyzer.detect_anomaly(transaction)
        
        return jsonify({
            'transaction_id': transaction_id,
            'anomaly_score': result['anomaly_score'],
            'anomaly_flag': result['anomaly_flag'],
            'z_score': result['z_score'],
            'details': result.get('details', {}),
            'risk_indicators': {
                'temporal_anomaly': result.get('details', {}).get('temporal_anomaly', False),
                'spike_detected': result.get('details', {}).get('spike_detected', False),
                'z_score_anomaly': result.get('details', {}).get('z_score_anomaly', False),
            }
        }), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route("/api/geo-baseline", methods=["GET"])
def geo_baseline():
    """Get geographic baseline analysis with location clusters."""
    try:
        if not geo_analyzer or not geo_analyzer.is_trained:
            return jsonify({
                'status': 'not_trained',
                'message': 'Geo analyzer needs more data to train',
                'data': {
                    'transactions': [],
                    'clusters': [],
                    'typical_locations': []
                }
            }), 200
        
        # Get geographic visualization data
        geo_data = geo_analyzer.get_geo_visualization_data()
        geo_summary = geo_analyzer.get_geo_baseline_summary()
        
        return jsonify({
            'status': 'success',
            'data': geo_data,
            'summary': geo_summary
        }), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'status': 'error', 'message': str(e)}), 500


@app.route("/api/transaction/<int:transaction_id>/geo-risk", methods=["GET"])
def get_transaction_geo_risk(transaction_id):
    """Get geographic risk score for a specific transaction."""
    try:
        # Find transaction
        transaction = None
        for t in transactions:
            if t.get('id') == transaction_id:
                transaction = t
                break
        
        if not transaction:
            return jsonify({'error': 'Transaction not found'}), 404
        
        if not geo_analyzer or not geo_analyzer.is_trained:
            return jsonify({
                'geo_risk_score': 0,
                'geo_risk_level': 'Low',
                'reason': 'Geo model not trained'
            }), 200
        
        result = geo_analyzer.detect_geo_risk(transaction)
        
        return jsonify({
            'transaction_id': transaction_id,
            'geo_risk_score': result['geo_risk_score'],
            'geo_risk_level': result['geo_risk_level'],
            'details': result.get('details', {}),
            'risk_factors': {
                'is_new_location': result.get('details', {}).get('is_new_location', False),
                'impossible_travel': result.get('details', {}).get('impossible_travel', False),
                'distance_anomaly': result.get('details', {}).get('nearest_distance_km', 0) > result.get('details', {}).get('distance_threshold_km', 50)
            }
        }), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route("/api/combined-risk/<int:transaction_id>", methods=["GET"])
def get_combined_risk(transaction_id):
    """Get combined fraud risk score combining behavioral and geographic analysis."""
    try:
        # Find transaction
        transaction = None
        for t in transactions:
            if t.get('id') == transaction_id:
                transaction = t
                break
        
        if not transaction:
            return jsonify({'error': 'Transaction not found'}), 404
        
        # Get individual risk scores
        behavioral_result = behavioral_analyzer.detect_anomaly(transaction) if behavioral_analyzer and behavioral_analyzer.is_trained else None
        geo_result = geo_analyzer.detect_geo_risk(transaction) if geo_analyzer and geo_analyzer.is_trained else None
        
        # Calculate combined risk score
        behavioral_score = behavioral_result.get('anomaly_score', 0) if behavioral_result else 0
        geo_score = geo_result.get('geo_risk_score', 0) if geo_result else 0
        base_risk = transaction.get('risk_score', 0)
        
        # Weighted combination
        combined_risk = (base_risk * 0.4 + behavioral_score * 0.3 + geo_score * 0.3)
        combined_risk = min(100, max(0, combined_risk))
        
        # Determine overall risk level
        if combined_risk < 30:
            risk_level = 'Low'
        elif combined_risk < 60:
            risk_level = 'Medium'
        else:
            risk_level = 'High'
        
        return jsonify({
            'transaction_id': transaction_id,
            'combined_risk_score': combined_risk,
            'risk_level': risk_level,
            'component_scores': {
                'base_fraud_score': base_risk,
                'behavioral_anomaly_score': behavioral_score,
                'geo_risk_score': geo_score
            },
            'risk_factors': {
                'behavioral_anomaly': behavioral_result.get('anomaly_flag', False) if behavioral_result else False,
                'geo_anomaly': geo_result.get('geo_risk_level', 'Low') != 'Low' if geo_result else False,
                'high_fraud_probability': transaction.get('prediction') == 'Fraud'
            },
            'recommendation': self._get_recommendation(combined_risk)
        }), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


def _get_recommendation(risk_score):
    """Get recommendation based on risk score."""
    if risk_score < 25:
        return 'Approve with standard monitoring'
    elif risk_score < 50:
        return 'Approve with enhanced monitoring'
    elif risk_score < 75:
        return 'Request additional verification'
    else:
        return 'Block and investigate'


@app.route("/api/location-analytics", methods=["GET"])
def location_analytics():
    """Get all transactions aggregated by location with fraud metrics."""
    try:
        if not transactions:
            return jsonify({
                'status': 'success',
                'locations': [],
                'summary': {
                    'total_locations': 0,
                    'total_transactions': 0,
                    'total_fraud': 0
                }
            }), 200
        
        # Group transactions by location
        location_map = {}
        for tx in transactions:
            location = tx.get('location', 'Unknown')
            if location not in location_map:
                location_map[location] = {
                    'location': location,
                    'fraudCount': 0,
                    'safeCount': 0,
                    'suspiciousCount': 0,
                    'totalCount': 0,
                    'riskScores': [],
                    'transactions': []
                }
            
            loc_data = location_map[location]
            loc_data['totalCount'] += 1
            loc_data['transactions'].append(tx)
            
            prediction = tx.get('prediction', 'Safe').lower()
            if prediction == 'fraud':
                loc_data['fraudCount'] += 1
            elif prediction == 'suspicious':
                loc_data['suspiciousCount'] += 1
            else:
                loc_data['safeCount'] += 1
            
            loc_data['riskScores'].append(float(tx.get('risk_score', 0)))
        
        # Process locations
        locations = []
        total_fraud = 0
        for location, data in location_map.items():
            avg_risk = (sum(data['riskScores']) / len(data['riskScores'])) if data['riskScores'] else 0
            
            # Determine risk level
            if data['fraudCount'] > data['safeCount']:
                risk_level = 'High'
            elif avg_risk > 60:
                risk_level = 'High'
            elif avg_risk > 30 or data['fraudCount'] > 0:
                risk_level = 'Medium'
            else:
                risk_level = 'Low'
            
            locations.append({
                'name': location,
                'location': location,
                'fraudCount': data['fraudCount'],
                'safeCount': data['safeCount'],
                'suspiciousCount': data['suspiciousCount'],
                'totalCount': data['totalCount'],
                'avgRiskScore': round(avg_risk, 2),
                'riskLevel': risk_level,
                'fraudRate': round((data['fraudCount'] / data['totalCount'] * 100), 1) if data['totalCount'] > 0 else 0
            })
            
            total_fraud += data['fraudCount']
        
        # Sort by fraud count descending
        locations.sort(key=lambda x: x['fraudCount'], reverse=True)
        
        return jsonify({
            'status': 'success',
            'locations': locations,
            'summary': {
                'total_locations': len(locations),
                'total_transactions': len(transactions),
                'total_fraud': total_fraud,
                'safe_transactions': len([t for t in transactions if t.get('prediction') == 'Safe']),
                'overall_fraud_rate': round((total_fraud / len(transactions) * 100), 1) if transactions else 0
            }
        }), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'status': 'error', 'message': str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True)
