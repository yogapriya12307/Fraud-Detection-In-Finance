import numpy as np
import pandas as pd
from sklearn.cluster import KMeans, DBSCAN
from sklearn.preprocessing import StandardScaler
from math import radians, cos, sin, asin, sqrt
import json

class GeoRiskAnalyzer:
    """
    Geo-spatial fraud detection module that analyzes transaction locations
    and detects suspicious geographic behavior.
    """
    
    def __init__(self, n_clusters=5, max_distance_km=50):
        """
        Initialize the geo risk analyzer.
        
        Args:
            n_clusters: Number of location clusters to learn
            max_distance_km: Maximum normal distance from usual location (km)
        """
        self.n_clusters = n_clusters
        self.max_distance_km = max_distance_km
        self.kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        self.scaler = StandardScaler()
        self.location_data = None
        self.clusters = None
        self.cluster_centers = None
        self.typical_locations = []
        self.is_trained = False
        
        # Location database (latitude, longitude)
        self.location_coords = {
            'Mumbai': (19.0760, 72.8777),
            'Delhi': (28.7041, 77.1025),
            'Bangalore': (12.9716, 77.5946),
            'Hyderabad': (17.3850, 78.4867),
            'Chennai': (13.0827, 80.2707),
            'Kolkata': (22.5726, 88.3639),
            'Pune': (18.5204, 73.8567),
            'Ahmedabad': (23.0225, 72.5714),
            'Jaipur': (26.9124, 75.7873),
            'Lucknow': (26.8467, 80.9462),
        }
        
        # Country mapping for certain coordinates
        self.country_map = {
            'India': self._is_india_coords,
            'USA': self._is_usa_coords,
            'Europe': self._is_europe_coords,
            'UK': self._is_uk_coords,
            'Singapore': self._is_singapore_coords,
            'Dubai': self._is_dubai_coords,
        }
    
    def fit_baseline(self, transactions_df):
        """
        Learn normal location patterns from historical transactions.
        
        Args:
            transactions_df: DataFrame with columns ['location', 'latitude', 'longitude']
        """
        if len(transactions_df) < 5:
            print("[GeoRiskAnalyzer] Warning: Less than 5 transactions for training")
            return False
        
        df = transactions_df.copy()
        
        # Enrich with coordinates
        df = self._enrich_with_coordinates(df)
        
        # Extract coordinates
        coords = df[['latitude', 'longitude']].values
        
        if len(coords) < self.n_clusters:
            # Not enough data, reduce clusters
            n_clusters_adjusted = max(1, min(self.n_clusters, len(coords)))
            self.kmeans = KMeans(n_clusters=n_clusters_adjusted, random_state=42, n_init=10)
        
        try:
            # Train KMeans clustering
            self.kmeans.fit(coords)
            self.cluster_centers = self.kmeans.cluster_centers_
            self.location_data = df
            
            # Extract typical locations
            self._extract_typical_locations(df)
            
            self.is_trained = True
            return True
        except Exception as e:
            print(f"[GeoRiskAnalyzer] Error training: {e}")
            return False
    
    def _enrich_with_coordinates(self, df):
        """Add latitude/longitude to DataFrame."""
        df = df.copy()
        
        # Initialize coordinates
        if 'latitude' not in df.columns:
            df['latitude'] = 0.0
        if 'longitude' not in df.columns:
            df['longitude'] = 0.0
        
        # Fill in known locations
        for idx, row in df.iterrows():
            location = str(row.get('location', 'Unknown')).strip()
            
            if location in self.location_coords:
                lat, lon = self.location_coords[location]
                df.at[idx, 'latitude'] = lat
                df.at[idx, 'longitude'] = lon
            elif row['latitude'] == 0 and row['longitude'] == 0:
                # Add slight variation for unknown locations
                df.at[idx, 'latitude'] = 20.0 + np.random.uniform(-5, 5)
                df.at[idx, 'longitude'] = 77.0 + np.random.uniform(-5, 5)
        
        return df
    
    def _extract_typical_locations(self, df):
        """Extract and characterize typical user locations."""
        self.typical_locations = []
        
        # Get unique locations with counts
        location_counts = df['location'].value_counts()
        
        for location, count in location_counts.head(self.n_clusters).items():
            location_subset = df[df['location'] == location]
            
            lat = location_subset['latitude'].mean()
            lon = location_subset['longitude'].mean()
            frequency = count / len(df)
            
            self.typical_locations.append({
                'location': str(location),
                'latitude': float(lat),
                'longitude': float(lon),
                'frequency': float(frequency),
                'transaction_count': int(count)
            })
    
    def haversine_distance(self, lat1, lon1, lat2, lon2):
        """
        Calculate great circle distance between two points on earth (in km).
        
        Args:
            lat1, lon1: Latitude and longitude of point 1
            lat2, lon2: Latitude and longitude of point 2
            
        Returns:
            Distance in kilometers
        """
        # Convert decimal degrees to radians
        lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
        
        # Haversine formula
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
        c = 2 * asin(sqrt(a))
        r = 6371  # Radius of earth in kilometers
        
        return c * r
    
    def detect_geo_risk(self, transaction):
        """
        Detect geographic risk for a transaction.
        
        Args:
            transaction: Dict with keys ['amount', 'location', 'latitude', 'longitude', 'time']
            
        Returns:
            Dict with geo_risk_score (0-100), geo_risk_level, and details
        """
        if not self.is_trained or self.cluster_centers is None:
            return {
                'geo_risk_score': 0,
                'geo_risk_level': 'Low',
                'reason': 'Model not trained',
                'details': {}
            }
        
        # Prepare transaction data
        df = pd.DataFrame([transaction])
        df = self._enrich_with_coordinates(df)
        
        if len(df) == 0:
            return {
                'geo_risk_score': 0,
                'geo_risk_level': 'Low',
                'reason': 'Invalid transaction data',
                'details': {}
            }
        
        lat = df['latitude'].iloc[0]
        lon = df['longitude'].iloc[0]
        location = str(df['location'].iloc[0])
        
        # Calculate distance to nearest known location
        nearest_distance = self._get_nearest_cluster_distance(lat, lon)
        
        # Check for new/unusual location
        is_new_location = self._is_new_location(location)
        
        # Detect impossible travel
        impossible_travel, travel_speed = self._detect_impossible_travel(
            lat, lon, transaction.get('time', '12:00')
        )
        
        # Assign geo-risk score
        geo_risk_score = self._calculate_geo_risk_score(
            nearest_distance,
            is_new_location,
            impossible_travel,
            travel_speed
        )
        
        # Determine risk level
        geo_risk_level = self._get_risk_level(geo_risk_score)
        
        details = {
            'nearest_distance_km': float(nearest_distance),
            'is_new_location': bool(is_new_location),
            'impossible_travel': bool(impossible_travel),
            'estimated_travel_speed_kmh': float(travel_speed) if travel_speed > 0 else 0,
            'location': location,
            'latitude': float(lat),
            'longitude': float(lon),
            'distance_threshold_km': float(self.max_distance_km)
        }
        
        return {
            'geo_risk_score': geo_risk_score,
            'geo_risk_level': geo_risk_level,
            'details': details
        }
    
    def _get_nearest_cluster_distance(self, lat, lon):
        """Calculate distance to nearest cluster center."""
        if self.cluster_centers is None:
            return 0.0
        
        min_distance = float('inf')
        
        for cluster_center in self.cluster_centers:
            distance = self.haversine_distance(
                lat, lon,
                cluster_center[0], cluster_center[1]
            )
            min_distance = min(min_distance, distance)
        
        return min_distance if min_distance != float('inf') else 0.0
    
    def _is_new_location(self, location):
        """Check if location is new/unusual."""
        if self.location_data is None:
            return False
        
        known_locations = set(self.location_data['location'].unique())
        return location not in known_locations
    
    def _detect_impossible_travel(self, current_lat, current_lon, current_time):
        """
        Detect if transaction involves impossible travel (too fast between locations).
        
        Returns:
            (impossible_travel_flag, estimated_speed_kmh)
        """
        if self.location_data is None or len(self.location_data) < 2:
            return False, 0.0
        
        # Get last transaction
        last_transaction = self.location_data.iloc[-1]
        last_lat = last_transaction['latitude']
        last_lon = last_transaction['longitude']
        last_time = last_transaction.get('time', '00:00')
        
        # Calculate distance
        distance_km = self.haversine_distance(
            current_lat, current_lon,
            last_lat, last_lon
        )
        
        # Calculate time difference (simplified: assumes same day)
        try:
            curr_hour = int(current_time.split(':')[0])
            last_hour = int(last_time.split(':')[0])
            time_diff_hours = max(abs(curr_hour - last_hour), 0.5)  # Minimum 30 min
        except:
            time_diff_hours = 1.0
        
        # Calculate speed
        speed_kmh = distance_km / time_diff_hours
        
        # Impossible if speed > 900 km/h (faster than commercial flight)
        is_impossible = speed_kmh > 900
        
        return is_impossible, speed_kmh
    
    def _calculate_geo_risk_score(self, distance, is_new, is_impossible, speed):
        """
        Calculate geo-risk score combining multiple factors.
        
        Args:
            distance: Distance to nearest cluster (km)
            is_new: Whether location is new
            is_impossible: Whether travel is impossible
            speed: Estimated travel speed (km/h)
            
        Returns:
            Risk score 0-100
        """
        score = 0.0
        weights_sum = 0.0
        
        # Factor 1: Distance anomaly (40% weight)
        if distance > self.max_distance_km:
            distance_score = min(100, (distance / self.max_distance_km) * 50)
            score += distance_score * 0.4
        weights_sum += 0.4
        
        # Factor 2: New location (25% weight)
        if is_new:
            score += 60 * 0.25  # Medium-high risk for new location
        weights_sum += 0.25
        
        # Factor 3: Impossible travel (35% weight)
        if is_impossible:
            score += 100 * 0.35  # Maximum risk for impossible travel
        weights_sum += 0.35
        
        # Normalize
        final_score = score / weights_sum if weights_sum > 0 else 0
        
        return float(min(100, max(0, final_score)))
    
    def _get_risk_level(self, score):
        """Map risk score to risk level."""
        if score < 30:
            return 'Low'
        elif score < 60:
            return 'Medium'
        else:
            return 'High'
    
    def _is_india_coords(self, lat, lon):
        return 8 <= lat <= 35 and 68 <= lon <= 97
    
    def _is_usa_coords(self, lat, lon):
        return 25 <= lat <= 49 and -125 <= lon <= -66
    
    def _is_europe_coords(self, lat, lon):
        return 35 <= lat <= 60 and -10 <= lon <= 40
    
    def _is_uk_coords(self, lat, lon):
        return 50 <= lat <= 59 and -8 <= lon <= 2
    
    def _is_singapore_coords(self, lat, lon):
        return 1.25 <= lat <= 1.47 and 103.6 <= lon <= 104.0
    
    def _is_dubai_coords(self, lat, lon):
        return 24.7 <= lat <= 25.3 and 54.9 <= lon <= 55.5
    
    def get_geo_baseline_summary(self):
        """
        Get summary of geographic baseline for visualization.
        
        Returns:
            Dict with baseline metrics
        """
        return {
            'typical_locations': self.typical_locations,
            'cluster_centers': [
                {'latitude': float(center[0]), 'longitude': float(center[1])}
                for center in (self.cluster_centers if self.cluster_centers is not None else [])
            ],
            'total_unique_locations': len(self.typical_locations),
            'is_trained': self.is_trained,
            'max_distance_threshold_km': self.max_distance_km
        }
    
    def get_geo_visualization_data(self):
        """
        Prepare geographic data for map visualization.
        
        Returns:
            Dict with location points and clusters
        """
        if self.location_data is None:
            return {
                'transactions': [],
                'clusters': [],
                'typical_locations': []
            }
        
        df = self.location_data.copy()
        
        transaction_points = []
        for idx, row in df.iterrows():
            transaction_points.append({
                'latitude': float(row['latitude']),
                'longitude': float(row['longitude']),
                'location': str(row['location']),
                'amount': float(row.get('amount', 0)),
                'timestamp': str(row.get('timestamp', '')),
                'color': 'green'  # Will be assigned based on risk
            })
        
        cluster_points = [
            {
                'latitude': float(center[0]),
                'longitude': float(center[1]),
                'label': f'Cluster {i+1}',
                'marker': 'cluster'
            }
            for i, center in enumerate(self.cluster_centers if self.cluster_centers is not None else [])
        ]
        
        return {
            'transactions': transaction_points,
            'clusters': cluster_points,
            'typical_locations': self.typical_locations
        }


def create_geo_analyzer_from_transactions(transactions_json_path, n_clusters=5):
    """
    Convenience function to create and train a GeoRiskAnalyzer from transactions.json.
    
    Args:
        transactions_json_path: Path to transactions.json file
        n_clusters: Number of clusters to learn
        
    Returns:
        Trained GeoRiskAnalyzer instance
    """
    analyzer = GeoRiskAnalyzer(n_clusters=n_clusters)
    
    try:
        with open(transactions_json_path, 'r') as f:
            transactions = json.load(f)
        
        # Convert to DataFrame
        df = pd.DataFrame(transactions)
        
        analyzer.fit_baseline(df)
        return analyzer
    except Exception as e:
        print(f"[GeoRiskAnalyzer] Error creating analyzer: {e}")
        return analyzer
