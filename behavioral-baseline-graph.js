const { useState, useEffect } = React;
const { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } = window.Recharts || {};

// Animated number component
const AnimatedNumber = ({ value, duration = 800 }) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let startTime;
    let animationFrame;

    const animate = (currentTime) => {
      if (!startTime) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      setDisplayValue(Math.floor(value * progress));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setDisplayValue(value);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span>{displayValue}</span>;
};

const BehavioralBaselineGraph = () => {
  const [anomalyScore, setAnomalyScore] = useState(0);
  const [zScore, setZScore] = useState(0);
  const [patternStatus, setPatternStatus] = useState('Normal Behavior');
  const [confidence, setConfidence] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeSeriesData, setTimeSeriesData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [baselineMetrics, setBaselineMetrics] = useState({});

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/behavioral-baseline');
      
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status !== 'success') {
        throw new Error(data.message || 'Failed to load data');
      }

      // Set core metrics
      setAnomalyScore(data.anomaly_score || 0);
      setZScore(Math.round((data.z_score || 0) * 100) / 100);
      setPatternStatus(data.pattern_status || 'Normal Behavior');
      setConfidence(data.confidence || 0);

      // Set time series data for chart
      if (data.timeSeriesData && Array.isArray(data.timeSeriesData)) {
        const chartData = data.timeSeriesData.map((item, idx) => ({
          name: `Txn ${idx + 1}`,
          amount: item.amount || 0,
          timestamp: item.timestamp || ''
        }));
        setTimeSeriesData(chartData);
      }

      // Set anomalies
      if (data.anomalies && Array.isArray(data.anomalies)) {
        setAnomalies(data.anomalies);
      }

      // Set baseline metrics
      setBaselineMetrics({
        mean: data.baseline_mean || 0,
        std: data.baseline_std || 0,
        total: data.total_transactions || 0,
        anomalies_detected: data.anomalies_detected || 0
      });

      // Generate category data (mock for now, can be enhanced)
      const categories = ['Online', 'Retail', 'Dining', 'Travel', 'Utilities'];
      const categoryDistribution = categories.map(cat => ({
        name: cat,
        value: Math.floor(Math.random() * 30) + 10
      }));
      setCategoryData(categoryDistribution);

      setLoading(false);
    } catch (err) {
      console.error('Error fetching behavioral data:', err);
      setError(err.message || 'Failed to load behavioral analysis');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  // Error state
  if (error) {
    return (
      <div style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{
          backgroundColor: '#fee2e2',
          border: '2px solid #ef4444',
          borderRadius: '8px',
          padding: '24px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>⚠️</div>
          <h3 style={{ color: '#991b1b', margin: '0 0 10px 0' }}>Failed to load behavioral analysis</h3>
          <p style={{ color: '#7f1d1d', margin: '0 0 20px 0' }}>{error}</p>
          <button
            onClick={() => fetchData()}
            style={{
              backgroundColor: '#ef4444',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 'bold'
            }}
          >
            🔄 Retry
          </button>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
        <div style={{ fontSize: '36px', marginBottom: '10px' }}>📊</div>
        <p style={{ fontSize: '18px' }}>Loading behavioral analysis...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px', maxWidth: '1400px', margin: '0 auto', fontFamily: 'Poppins, sans-serif' }}>
      {/* Header */}
      <div style={{ marginBottom: '40px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 8px 0' }}>
          Behavioral Baseline Analysis
        </h1>
        <p style={{ color: '#6b7280', margin: 0, fontSize: '16px' }}>
          Transaction spending patterns and anomaly detection using ML
        </p>
      </div>

      {/* Metric Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '20px',
        marginBottom: '40px'
      }}>
        {/* Anomaly Score Card */}
        <div style={{
          backgroundColor: anomalyScore < 30 ? '#ecfdf5' : anomalyScore < 60 ? '#fffbeb' : '#fef2f2',
          border: `2px solid ${anomalyScore < 30 ? '#10b981' : anomalyScore < 60 ? '#f59e0b' : '#ef4444'}`,
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#6b7280', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            Anomaly Score
          </div>
          <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
            <AnimatedNumber value={anomalyScore} />
            <span style={{ fontSize: '24px', color: '#9ca3af', marginLeft: '4px' }}>/100</span>
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>
            {anomalyScore < 30 ? '✅ Low Risk' : anomalyScore < 60 ? '⚠️ Medium Risk' : '🚨 High Risk'}
          </div>
          <div style={{ marginTop: '10px', height: '4px', backgroundColor: '#e5e7eb', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{
              width: `${anomalyScore}%`,
              height: '100%',
              backgroundColor: anomalyScore < 30 ? '#10b981' : anomalyScore < 60 ? '#f59e0b' : '#ef4444',
              transition: 'width 0.3s ease'
            }} />
          </div>
        </div>

        {/* Z-Score Card */}
        <div style={{
          backgroundColor: zScore < 2 ? '#ecfdf5' : zScore < 3 ? '#fffbeb' : '#fef2f2',
          border: `2px solid ${zScore < 2 ? '#10b981' : zScore < 3 ? '#f59e0b' : '#ef4444'}`,
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#6b7280', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            Z-Score (Deviation)
          </div>
          <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
            <AnimatedNumber value={Math.round(zScore * 100) / 100} />
          </div>
          <div style={{ fontSize: '12px', color: '#6b7280', lineHeight: '1.4' }}>
            {zScore < 2 ? '✅ Within normal range' : zScore < 3 ? '⚠️ Notable deviation' : '🚨 Extreme deviation'}
            <br/>
            <span style={{ fontSize: '11px' }}>σ = {Math.round(baselineMetrics.std * 100) / 100}</span>
          </div>
        </div>

        {/* Pattern Status Card */}
        <div style={{
          backgroundColor: patternStatus === 'Normal Behavior' ? '#ecfdf5' : patternStatus === 'Slight Deviation' ? '#fffbeb' : '#fef2f2',
          border: `2px solid ${patternStatus === 'Normal Behavior' ? '#10b981' : patternStatus === 'Slight Deviation' ? '#f59e0b' : '#ef4444'}`,
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#6b7280', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            Pattern Status
          </div>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px', wordBreak: 'break-word' }}>
            {patternStatus}
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>
            {patternStatus === 'Normal Behavior' ? '✓ User spending is normal' : patternStatus === 'Slight Deviation' ? '⚠️ Minor changes detected' : '🚨 Significant changes detected'}
          </div>
        </div>

        {/* Confidence Card */}
        <div style={{
          backgroundColor: confidence >= 85 ? '#dbeafe' : confidence >= 75 ? '#f0f9ff' : '#f9fafb',
          border: `2px solid ${confidence >= 85 ? '#3b82f6' : '#e5e7eb'}`,
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#6b7280', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            Model Confidence
          </div>
          <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#1f2937', marginBottom: '8px' }}>
            <AnimatedNumber value={confidence} />
            <span style={{ fontSize: '24px', color: '#9ca3af', marginLeft: '4px' }}>%</span>
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>
            {confidence >= 85 ? '✅ High confidence' : confidence >= 75 ? '👍 Good confidence' : '📊 Building'}
          </div>
          <div style={{ marginTop: '10px', height: '4px', backgroundColor: '#e5e7eb', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{
              width: `${confidence}%`,
              height: '100%',
              backgroundColor: '#3b82f6',
              transition: 'width 0.3s ease'
            }} />
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: '20px',
        marginBottom: '40px'
      }}>
        {/* Spending Trend Chart */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <h3 style={{ margin: '0 0 20px 0', color: '#1f2937', fontSize: '16px', fontWeight: 'bold' }}>
            💰 Spending Trend
          </h3>
          {timeSeriesData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb' }} />
                <Line type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6' }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
              No transaction data available
            </div>
          )}
        </div>

        {/* Category Distribution Chart */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <h3 style={{ margin: '0 0 20px 0', color: '#1f2937', fontSize: '16px', fontWeight: 'bold' }}>
            📊 Category Distribution
          </h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" labelLine={false} label={({ name, value }) => `${name}: ${value}%`} outerRadius={80} fill="#8884d8" dataKey="value">
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
              No category data available
            </div>
          )}
        </div>
      </div>

      {/* Baseline Metrics */}
      <div style={{
        backgroundColor: '#f9fafb',
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '40px'
      }}>
        <h3 style={{ margin: '0 0 16px 0', color: '#1f2937', fontSize: '16px', fontWeight: 'bold' }}>
          📈 Baseline Metrics
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px'
        }}>
          <div style={{ padding: '12px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>Average Transaction Amount</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937' }}>
              ${Math.round(baselineMetrics.mean * 100) / 100}
            </div>
          </div>
          <div style={{ padding: '12px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>Standard Deviation</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937' }}>
              ±${Math.round(baselineMetrics.std * 100) / 100}
            </div>
          </div>
          <div style={{ padding: '12px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>Total Transactions</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937' }}>
              {baselineMetrics.total}
            </div>
          </div>
          <div style={{ padding: '12px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>Anomalies Detected</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: baselineMetrics.anomalies_detected > 0 ? '#ef4444' : '#10b981' }}>
              {baselineMetrics.anomalies_detected}
            </div>
          </div>
        </div>
      </div>

      {/* Anomalies Section */}
      {anomalies.length > 0 && (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '2px solid #fecaca',
          borderRadius: '12px',
          padding: '24px'
        }}>
          <h3 style={{ margin: '0 0 16px 0', color: '#991b1b', fontSize: '16px', fontWeight: 'bold' }}>
            🚨 Detected Anomalies ({anomalies.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {anomalies.map((anomaly, idx) => (
              <div key={idx} style={{
                backgroundColor: '#ffffff',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                padding: '16px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#1f2937' }}>
                      {anomaly.reason || 'Anomaly Detected'}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                      {anomaly.timestamp}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#ef4444' }}>
                      ${Math.round(anomaly.amount * 100) / 100}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                      Risk: {Math.round(anomaly.risk_score)}%
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{
        marginTop: '40px',
        paddingTop: '20px',
        borderTop: '1px solid #e5e7eb',
        textAlign: 'center',
        fontSize: '12px',
        color: '#9ca3af'
      }}>
        🔄 Auto-refreshing every 5 seconds • Last updated: {new Date().toLocaleTimeString()}
      </div>
    </div>
  );
};

// Render component
const root = ReactDOM.createRoot(document.getElementById('react-root'));
root.render(<BehavioralBaselineGraph />);
        marginBottom: '30px'
      }}>
        {/* Anomaly Score Card */}
        <div style={{
          padding: '24px',
          border: `2px solid ${anomalyScore < 30 ? '#10b981' : anomalyScore < 60 ? '#f59e0b' : '#ef4444'}`,
          backgroundColor: anomalyScore < 30 ? '#ecfdf5' : anomalyScore < 60 ? '#fffbeb' : '#fef2f2',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#6b7280', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            Anomaly Score
          </div>
          <div style={{ fontSize: '48px', fontWeight: '700', color: '#1f2937', marginBottom: '12px' }}>
            <AnimatedNumber value={anomalyScore} duration={1200} />
            <span style={{ fontSize: '20px', color: '#9ca3af', marginLeft: '8px' }}> / 100</span>
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>
            {anomalyScore < 30 ? '✅ Low Risk' : anomalyScore < 60 ? '⚠️ Medium Risk' : '🚨 High Risk'}
          </div>
        </div>

        {/* Z-Score Card */}
        <div style={{
          padding: '24px',
          border: `2px solid ${zScore < 2 ? '#10b981' : zScore < 3 ? '#f59e0b' : '#ef4444'}`,
          backgroundColor: zScore < 2 ? '#ecfdf5' : zScore < 3 ? '#fffbeb' : '#fef2f2',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#6b7280', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            Z-Score
          </div>
          <div style={{ fontSize: '48px', fontWeight: '700', color: '#1f2937', marginBottom: '12px' }}>
            <AnimatedNumber value={zScore} duration={1200} />
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>
            {zScore < 2 ? '✅ Normal' : zScore < 3 ? '⚠️ Unusual' : '🚨 Extreme'}
          </div>
        </div>

        {/* Pattern Status Card */}
        <div style={{
          padding: '24px',
          border: `2px solid ${patternStatus === 'Normal Behavior' ? '#10b981' : patternStatus === 'Slight Deviation' ? '#f59e0b' : '#ef4444'}`,
          backgroundColor: patternStatus === 'Normal Behavior' ? '#ecfdf5' : patternStatus === 'Slight Deviation' ? '#fffbeb' : '#fef2f2',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#6b7280', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            Pattern Status
          </div>
          <div style={{ fontSize: '28px', fontWeight: '700', color: '#1f2937', marginBottom: '12px', wordBreak: 'break-word' }}>
            {patternStatus}
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>
            {patternStatus === 'Normal Behavior' ? '✓ All Good' : patternStatus === 'Slight Deviation' ? '⚠️ Watch' : '🗂️ Alert'}
          </div>
        </div>

        {/* Confidence Card */}
        <div style={{
          padding: '24px',
          border: '2px solid #3b82f6',
          backgroundColor: confidence >= 85 ? '#dbeafe' : '#f0f9ff',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ color: '#6b7280', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            Confidence
          </div>
          <div style={{ fontSize: '48px', fontWeight: '700', color: '#1f2937', marginBottom: '12px' }}>
            <AnimatedNumber value={confidence} duration={1200} />
            <span style={{ fontSize: '20px', color: '#9ca3af', marginLeft: '4px' }}>%</span>
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>
            {confidence >= 85 ? '✅ High' : confidence >= 75 ? '👍 Good' : '📊 Building'}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        textAlign: 'center',
        fontSize: '12px',
        color: '#9ca3af',
        borderTop: '1px solid #e5e7eb',
        paddingTop: '15px',
        marginTop: '20px'
      }}>
        🔄 Auto-refreshing every 5 seconds
      </div>
    </div>
  );
};

// Render the component
const root = ReactDOM.createRoot(document.getElementById('react-root'));
root.render(<BehavioralBaselineGraph />);
