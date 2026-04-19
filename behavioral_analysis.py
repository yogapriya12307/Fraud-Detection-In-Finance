import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from datetime import datetime, timedelta
import json

class BehavioralBaselineAnalyzer:
    """
    ML-powered behavioral analysis module that learns normal transaction patterns
    and detects anomalies using Isolation Forest and Z-score approaches.
    """
    
    def __init__(self, contamination=0.1):
        """
        Initialize the behavioral analyzer.
        
        Args:
            contamination: Expected proportion of outliers in the dataset (0.0-0.5)
        """
        self.contamination = contamination
        self.isolation_forest = IsolationForest(
            contamination=contamination,
            random_state=42,
            n_estimators=100
        )
        self.scaler = StandardScaler()
        self.baseline_data = None
        self.hourly_patterns = {}
        self.daily_patterns = {}
        self.amount_stats = {
            'mean': 0,
            'std': 0,
            'min': 0,
            'max': 0
        }
        self.is_trained = False
        
    def fit_baseline(self, transactions_df):
        """
        Learn normal behavior patterns from historical transactions.
        
        Args:
            transactions_df: DataFrame with columns ['amount', 'time', 'timestamp', 'location', 'payment_method']
        """
        if len(transactions_df) < 10:
            print("[BehavioralAnalyzer] Warning: Less than 10 transactions for training")
            return False
        
        # Clean and prepare data
        df = transactions_df.copy()
        df = self._prepare_data(df)
        
        # Store baseline statistics
        self._calculate_amount_statistics(df)
        self._calculate_temporal_patterns(df)
        
        # Train Isolation Forest
        features = self._extract_features(df)
        if len(features) > 0:
            scaled_features = self.scaler.fit_transform(features)
            self.isolation_forest.fit(scaled_features)
            self.baseline_data = df
            self.is_trained = True
            return True
        return False
    
    def _prepare_data(self, df):
        """Prepare and clean transaction data."""
        df = df.copy()
        
        # Handle timestamp columns safely
        if 'timestamp' in df.columns:
            try:
                df['timestamp'] = pd.to_datetime(df['timestamp'], errors='coerce')
                df['hour'] = df['timestamp'].dt.hour
            except:
                df['hour'] = 12
        elif 'time' in df.columns:
            df['hour'] = df['time'].apply(self._extract_hour)
        else:
            df['hour'] = 12  # Default hour
        
        # Ensure amount is numeric
        df['amount'] = pd.to_numeric(df['amount'], errors='coerce').fillna(0)
        
        # Remove invalid records
        df = df[(df['amount'] > 0) & (df['amount'] < 1e8)]
        
        # Fill any NaT timestamps with a default
        if 'timestamp' in df.columns:
            df['timestamp'] = df['timestamp'].fillna(pd.Timestamp('2026-04-13'))
        
        return df
    
    def _extract_hour(self, time_str):
        """Extract hour from time string (HH:MM format)."""
        try:
            return int(str(time_str).split(':')[0])
        except:
            return 12
    
    def _calculate_amount_statistics(self, df):
        """Calculate statistics for transaction amounts."""
        amounts = df['amount'].dropna()
        self.amount_stats = {
            'mean': float(amounts.mean()),
            'std': float(amounts.std()),
            'min': float(amounts.min()),
            'max': float(amounts.max()),
            'q25': float(amounts.quantile(0.25)),
            'q75': float(amounts.quantile(0.75))
        }
    
    def _calculate_temporal_patterns(self, df):
        """Learn hourly and daily patterns."""
        # Hourly patterns
        hourly_stats = df.groupby('hour')['amount'].agg(['count', 'mean', 'std']).reset_index()
        self.hourly_patterns = {
            int(row['hour']): {
                'count': int(row['count']),
                'mean': float(row['mean']),
                'std': float(row['std'])
            }
            for _, row in hourly_stats.iterrows()
        }
        
        # Daily patterns (transaction count per day)
        if 'timestamp' in df.columns:
            df['date'] = pd.to_datetime(df['timestamp']).dt.date
            daily_stats = df.groupby('date').size()
            self.daily_patterns = {
                str(date): int(count)
                for date, count in daily_stats.items()
            }
    
    def _extract_features(self, df):
        """Extract features for anomaly detection."""
        features = []
        
        for _, row in df.iterrows():
            hour = int(row.get('hour', 12))
            amount = row['amount']
            
            # Normalized amount
            norm_amount = (amount - self.amount_stats['mean']) / (self.amount_stats['std'] + 1e-6)
            
            # Hour of day (cyclical encoding)
            hour_sin = np.sin(2 * np.pi * hour / 24)
            hour_cos = np.cos(2 * np.pi * hour / 24)
            
            # Is night time (high risk)
            is_night = 1 if hour < 6 or hour >= 20 else 0
            
            # Amount deviation indicator
            amount_zscore = (amount - self.amount_stats['mean']) / (self.amount_stats['std'] + 1e-6)
            
            features.append([
                norm_amount,
                hour_sin,
                hour_cos,
                is_night,
                amount_zscore
            ])
        
        return np.array(features) if features else np.array([])
    
    def detect_anomaly(self, transaction):
        """
        Detect if a transaction is anomalous.
        
        Args:
            transaction: Dict with keys ['amount', 'time', 'timestamp', 'location', 'payment_method']
            
        Returns:
            Dict with anomaly_score (0-100), anomaly_flag, and details
        """
        if not self.is_trained:
            return {
                'anomaly_score': 0,
                'anomaly_flag': False,
                'reason': 'Model not trained',
                'z_score': 0
            }
        
        # Prepare transaction data
        df = pd.DataFrame([transaction])
        df = self._prepare_data(df)
        
        if len(df) == 0:
            return {
                'anomaly_score': 0,
                'anomaly_flag': False,
                'reason': 'Invalid transaction data',
                'z_score': 0
            }
        
        # Extract features
        features = self._extract_features(df)
        scaled_features = self.scaler.transform(features)
        
        # Get anomaly prediction from Isolation Forest
        anomaly_pred = self.isolation_forest.predict(scaled_features)[0]
        anomaly_score_if = self.isolation_forest.score_samples(scaled_features)[0]
        
        # Calculate Z-score based anomaly
        amount = df['amount'].iloc[0]
        z_score = (amount - self.amount_stats['mean']) / (self.amount_stats['std'] + 1e-6)
        z_anomaly_flag = abs(z_score) > 2.5  # 2.5 std deviations
        
        # Normalize Isolation Forest score to 0-100
        # score_samples returns negative values for anomalies
        is_anomaly_if = anomaly_pred == -1
        anomaly_score = self._normalize_anomaly_score(anomaly_score_if, z_score)
        
        # Detect temporal anomalies
        hour = df['hour'].iloc[0]
        temporal_anomaly = self._detect_temporal_anomaly(hour, amount)
        
        # Detect spike
        spike_detected = self._detect_spike(amount)
        
        # Combine indicators
        anomaly_flag = is_anomaly_if or z_anomaly_flag or temporal_anomaly or spike_detected
        
        details = {
            'iso_forest_anomaly': bool(is_anomaly_if),
            'z_score_anomaly': bool(z_anomaly_flag),
            'temporal_anomaly': temporal_anomaly,
            'spike_detected': spike_detected,
            'z_score': float(z_score),
            'amount': float(amount),
            'expected_amount': float(self.amount_stats['mean']),
            'deviation_percent': float((abs(amount - self.amount_stats['mean']) / self.amount_stats['mean']) * 100) if self.amount_stats['mean'] > 0 else 0,
            'hour': int(hour)
        }
        
        return {
            'anomaly_score': anomaly_score,
            'anomaly_flag': anomaly_flag,
            'z_score': float(z_score),
            'details': details
        }
    
    def _normalize_anomaly_score(self, if_score, z_score):
        """Normalize anomaly scores to 0-100 range."""
        # Isolation Forest score is typically between -1 and 0.1
        # Convert to 0-100 scale
        if_normalized = max(0, min(100, (-if_score * 100)))
        
        # Z-score based scoring
        z_normalized = min(100, max(0, abs(z_score) * 20))
        
        # Combined score (weighted average)
        combined_score = (if_normalized * 0.6 + z_normalized * 0.4)
        
        return float(combined_score)
    
    def _detect_temporal_anomaly(self, hour, amount):
        """Detect unusual behavior based on time of day."""
        # Late night/early morning transactions are high risk
        if hour < 6 or hour >= 22:
            # Check if amount is significantly higher than normal
            if amount > self.amount_stats['mean'] * 1.5:
                return True
        
        # Check against hourly patterns
        if hour in self.hourly_patterns:
            pattern = self.hourly_patterns[hour]
            expected_amount = pattern['mean']
            std = pattern['std'] + 1e-6
            if abs(amount - expected_amount) > 2.5 * std:
                return True
        
        return False
    
    def _detect_spike(self, amount):
        """Detect sudden spike in transaction amount."""
        # Flag if amount is more than 3x the mean
        return amount > self.amount_stats['mean'] * 3
    
    def get_behavioral_baseline_summary(self):
        """
        Get summary statistics for visualization.
        
        Returns:
            Dict with baseline metrics for frontend visualization
        """
        return {
            'amount_stats': self.amount_stats,
            'hourly_patterns': self.hourly_patterns,
            'daily_patterns': self.daily_patterns,
            'total_transactions': len(self.baseline_data) if self.baseline_data is not None else 0,
            'is_trained': self.is_trained,
            'rolling_average_7day': self._calculate_rolling_average(days=7) if self.baseline_data is not None else None,
            'rolling_average_30day': self._calculate_rolling_average(days=30) if self.baseline_data is not None else None
        }
    
    def _calculate_rolling_average(self, days=7):
        """Calculate rolling average for specified days."""
        if self.baseline_data is None or 'timestamp' not in self.baseline_data.columns:
            return None
        
        df = self.baseline_data.copy()
        df['timestamp'] = pd.to_datetime(df['timestamp'], errors='coerce')
        df = df.sort_values('timestamp')
        
        # Set date as index
        df.set_index('timestamp', inplace=True)
        
        # Calculate rolling mean
        rolling_mean = df['amount'].rolling(window=f'{days}D').mean()
        
        return rolling_mean.to_dict()
    
    def get_time_series_data_for_visualization(self, include_anomalies=True):
        """
        Prepare time-series data for visualization.
        
        Returns:
            Dict with time-series data points and anomalies
        """
        if self.baseline_data is None:
            return {'timeSeriesData': [], 'anomalies': []}
        
        df = self.baseline_data.copy()
        
        # Sort by timestamp
        if 'timestamp' in df.columns:
            df['timestamp'] = pd.to_datetime(df['timestamp'], errors='coerce')
            df = df.sort_values('timestamp')
        
        timeseries_data = []
        anomalies = []
        
        for idx, row in df.iterrows():
            data_point = {
                'timestamp': str(row.get('timestamp', datetime.now())),
                'amount': float(row['amount']),
                'hour': int(row.get('hour', 12)),
                'location': str(row.get('location', 'Unknown')),
            }
            timeseries_data.append(data_point)
            
            if include_anomalies:
                # Detect anomaly for this point
                anomaly_result = self.detect_anomaly(row.to_dict())
                if anomaly_result['anomaly_flag']:
                    anomalies.append({
                        'timestamp': str(row.get('timestamp', datetime.now())),
                        'amount': float(row['amount']),
                        'anomaly_score': anomaly_result['anomaly_score'],
                        'reason': anomaly_result['details']
                    })
        
        return {
            'timeSeriesData': timeseries_data,
            'anomalies': anomalies,
            'baseline_mean': self.amount_stats['mean'],
            'baseline_std': self.amount_stats['std'],
            'rolling_average_window': self._calculate_rolling_average(days=7)
        }
    
    def compute_anomaly_score(self, transactions_list):
        """
        Compute overall anomaly score from a list of transactions.
        Uses Isolation Forest model and statistical methods.
        
        Args:
            transactions_list: List of transaction dicts
            
        Returns:
            Anomaly score (0-100)
        """
        if not self.is_trained or len(transactions_list) == 0:
            return 0.0
        
        try:
            # Convert to DataFrame
            df = pd.DataFrame(transactions_list)
            df = self._prepare_data(df)
            
            if len(df) == 0:
                return 0.0
            
            # Extract features
            features = self._extract_features(df)
            if len(features) == 0:
                return 0.0
            
            scaled_features = self.scaler.transform(features)
            
            # Get predictions and scores from Isolation Forest
            predictions = self.isolation_forest.predict(scaled_features)
            scores = self.isolation_forest.score_samples(scaled_features)
            
            # Count anomalies detected by Isolation Forest
            anomaly_count = sum(predictions == -1)
            anomaly_percentage = (anomaly_count / len(predictions)) * 100 if len(predictions) > 0 else 0
            
            # Calculate statistical anomaly score based on Z-scores
            amounts = df['amount'].values
            mean_amount = amounts.mean()
            std_amount = amounts.std() + 1e-6
            
            z_scores = np.abs((amounts - mean_amount) / std_amount)
            high_z_score_count = sum(z_scores > 2.5)
            high_z_score_percentage = (high_z_score_count / len(z_scores)) * 100 if len(z_scores) > 0 else 0
            
            # Combine scores with weighted average
            # IF score weight: 70%, Z-score weight: 30%
            combined_anomaly_score = (anomaly_percentage * 0.7 + high_z_score_percentage * 0.3)
            
            # Normalize to 0-100
            final_score = min(100.0, max(0.0, combined_anomaly_score))
            
            return float(final_score)
        
        except Exception as e:
            print(f"[BehavioralAnalyzer] Error computing anomaly score: {e}")
            return 0.0


def create_behavioral_analyzer_from_transactions(transactions_json_path, contamination=0.1):
    """
    Convenience function to create and train a BehavioralBaselineAnalyzer from transactions.json.
    
    Args:
        transactions_json_path: Path to transactions.json file
        contamination: Expected proportion of outliers
        
    Returns:
        Trained BehavioralBaselineAnalyzer instance
    """
    analyzer = BehavioralBaselineAnalyzer(contamination=contamination)
    
    try:
        with open(transactions_json_path, 'r') as f:
            transactions = json.load(f)
        
        # Convert to DataFrame
        df = pd.DataFrame(transactions)
        
        # Rename columns for compatibility - try multiple timestamp formats
        if 'timestamp' not in df.columns:
            if 'time' in df.columns:
                # Try parsing with multiple formats
                for fmt in ['%H:%M', '%H:%M:%S', '%Y-%m-%dT%H:%M:%S', '%Y-%m-%d %H:%M:%S']:
                    try:
                        df['timestamp'] = pd.to_datetime(df['time'], format=fmt, errors='coerce')
                        if df['timestamp'].notna().sum() > 0:
                            break
                    except:
                        continue
            
            # If still no valid timestamps, create synthetic ones
            if 'timestamp' not in df.columns or df['timestamp'].isna().all():
                df['timestamp'] = pd.date_range(start='2026-04-13', periods=len(df), freq='2H')
        
        # Remove rows with NaT timestamps
        df = df[df['timestamp'].notna()]
        
        if len(df) >= 5:
            analyzer.fit_baseline(df)
        
        return analyzer
    except Exception as e:
        print(f"[BehavioralAnalyzer] Error creating analyzer: {e}")
        import traceback
        traceback.print_exc()
        return analyzer
