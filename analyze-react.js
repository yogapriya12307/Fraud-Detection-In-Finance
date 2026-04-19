const { useState, useEffect } = React;

function App() {
  const [transactionAmount, setTransactionAmount] = useState('');
  const [location, setLocation] = useState('');
  const [time, setTime] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [warnings, setWarnings] = useState([]);
  const [simulationMode, setSimulationMode] = useState(false);
  const [recentTransactions, setRecentTransactions] = useState([
    { id: 1, amount: 1500, location: 'Delhi', prediction: 'Fraud' },
    { id: 2, amount: 200, location: 'Mumbai', prediction: 'Safe' },
    { id: 3, amount: 5000, location: 'Bangalore', prediction: 'Fraud' },
  ]);

  const validateInputs = () => {
    const newWarnings = [];
    if (transactionAmount && parseFloat(transactionAmount) > 10000) {
      newWarnings.push('High transaction amount detected');
    }
    if (location && !['Delhi', 'Mumbai', 'Bangalore', 'Chennai'].includes(location.trim())) {
      newWarnings.push('Unusual location detected');
    }
    if (time) {
      const hour = new Date(time).getHours();
      if (hour < 6 || hour > 22) {
        newWarnings.push('Odd transaction time detected');
      }
    }
    setWarnings(newWarnings);
  };

  useEffect(() => {
    validateInputs();
  }, [transactionAmount, location, time]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setResult(null);

    if (!transactionAmount || !location || !time || !paymentMethod) {
      setError('Please complete all fields before submitting.');
      return;
    }

    setLoading(true);
    const steps = ['Analyzing data...', 'Checking fraud patterns...', 'Generating prediction...'];
    for (let i = 0; i < steps.length; i++) {
      setLoadingStep(steps[i]);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Dynamic calculation based on inputs
    const amount = parseFloat(transactionAmount);
    const loc = location.trim();
    const timeObj = new Date(time);
    const hour = timeObj.getHours();
    const payment = paymentMethod;

    // Normal ranges
    const normalAmount = 1000;
    const normalLocations = ['Delhi', 'Mumbai', 'Bangalore', 'Chennai'];
    const normalTimeStart = 9;
    const normalTimeEnd = 17;

    // Check anomalies
    const amountAnomaly = amount > normalAmount * 2;
    const locationAnomaly = !normalLocations.includes(loc);
    const timeAnomaly = hour < normalTimeStart || hour > normalTimeEnd;
    const paymentAnomaly = payment === 'Digital Wallet'; // Digital wallet slightly suspicious

    // Generate reasons dynamically
    const reasons = [];
    if (amountAnomaly) reasons.push('High transaction amount');
    if (locationAnomaly) reasons.push('Unusual location');
    if (timeAnomaly) reasons.push('Abnormal transaction time');

    // Calculate risk score
    let anomalyCount = 0;
    if (amountAnomaly) anomalyCount++;
    if (locationAnomaly) anomalyCount++;
    if (timeAnomaly) anomalyCount++;
    if (paymentAnomaly) anomalyCount += 0.5; // Partial

    let riskScore;
    let prediction;
    if (anomalyCount === 0) {
      riskScore = 15;
      prediction = 'Safe';
    } else if (anomalyCount <= 1.5) {
      riskScore = 45;
      prediction = 'Safe';
    } else {
      riskScore = 85;
      prediction = 'Fraud';
    }

    // Comparison data
    const comparison = {
      amount: {
        normal: normalAmount,
        current: amount,
        deviation: amountAnomaly,
        status: amountAnomaly ? 'warning' : 'normal'
      },
      location: {
        normal: 'Delhi',
        current: loc,
        deviation: locationAnomaly,
        status: locationAnomaly ? 'warning' : 'normal'
      },
      time: {
        normal: `${normalTimeStart}:00 - ${normalTimeEnd}:00`,
        current: timeObj.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
        deviation: timeAnomaly,
        status: timeAnomaly ? 'warning' : 'normal'
      }
    };

    // Graph data - normalize to percentages
    const graphData = [
      { 
        label: 'Amount', 
        normal: 100, 
        current: Math.min((amount / normalAmount) * 100, 200), // Cap at 200% for visibility
        isAbnormal: amountAnomaly 
      },
      { 
        label: 'Location', 
        normal: 100, 
        current: locationAnomaly ? 30 : 100, 
        isAbnormal: locationAnomaly 
      },
      { 
        label: 'Time', 
        normal: 100, 
        current: timeAnomaly ? 30 : 100, 
        isAbnormal: timeAnomaly 
      }
    ];

    const result = {
      prediction,
      risk_score: riskScore,
      confidence: 95,
      reasons,
      comparison,
      graphData
    };

    setResult(result);
    setLoading(false);
    setLoadingStep('');
  };

  const resetForm = () => {
    setTransactionAmount('');
    setLocation('');
    setTime('');
    setPaymentMethod('Credit Card');
    setResult(null);
    setError('');
    setWarnings([]);
  };

  const toggleSimulation = () => {
    setSimulationMode(!simulationMode);
  };

  const loadScenario = (scenario) => {
    if (scenario === 'Normal') {
      setTransactionAmount('500');
      setLocation('Delhi');
      setTime(new Date().toISOString().slice(0, 16));
      setPaymentMethod('Credit Card');
    } else if (scenario === 'Suspicious') {
      setTransactionAmount('15000');
      setLocation('Unknown');
      setTime(new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString().slice(0, 16)); // 2 hours ago
      setPaymentMethod('Digital Wallet');
    } else if (scenario === 'High-risk') {
      setTransactionAmount('50000');
      setLocation('Abroad');
      setTime(new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16)); // 3 hours future
      setPaymentMethod('Bank Transfer');
    }
  };

  return (
    <div className="analyze-page">
      <div className="page-shell">
        <div className="page-header">
          <div className="header-main">
            <span className="eyebrow">AI-POWERED FRAUD DETECTION</span>
            <h1>Transaction Risk Analysis Dashboard</h1>
          </div>
        </div>

        <div className="page-grid">
          <div className="left-column">
            <section className="card">
              <div className="card-header">
                <h2>Analyze a transaction</h2>
                <button className="simulation-toggle" onClick={toggleSimulation}>
                  {simulationMode ? 'Exit Simulation' : 'Simulation Mode'}
                </button>
              </div>
              {simulationMode && (
                <div className="simulation-panel">
                  <h3>Quick Test Scenarios</h3>
                  <div className="scenario-buttons">
                    <button onClick={() => loadScenario('Normal')}>Normal</button>
                    <button onClick={() => loadScenario('Suspicious')}>Suspicious</button>
                    <button onClick={() => loadScenario('High-risk')}>High-risk</button>
                  </div>
                </div>
              )}
              <form className="transaction-form" onSubmit={handleSubmit}>
                <label>
                  Transaction amount
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={transactionAmount}
                    onChange={(event) => setTransactionAmount(event.target.value)}
                    placeholder="Enter amount"
                  />
                </label>

                <label>
                  Location
                  <input
                    type="text"
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder="City, country or region"
                  />
                </label>

                <label>
                  Transaction time
                  <input
                    type="datetime-local"
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                  />
                </label>

                <label>
                  Payment method
                  <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                    <option>Credit Card</option>
                    <option>Debit Card</option>
                    <option>Bank Transfer</option>
                    <option>Digital Wallet</option>
                    <option>Cash</option>
                  </select>
                </label>

                {warnings.length > 0 && (
                  <div className="warnings">
                    {warnings.map((warning, index) => (
                      <p key={index} className="warning">{warning}</p>
                    ))}
                  </div>
                )}

                {error && <p style={{ color: '#b91c1c', margin: '0' }}>{error}</p>}

                <button type="submit" className="primary-button" disabled={loading}>
                  {loading ? loadingStep : 'Analyze transaction'}
                </button>

                <button type="button" className="secondary-button" onClick={resetForm}>
                  Reset form
                </button>
              </form>
            </section>
          </div>

          <div className="right-column">
            {result && (
              <>
                <RiskScoreCard result={result} />
                <ComparisonCard result={result} />
                <ComparisonGraph graphData={result.graphData} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CircularProgress({ value }) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (value / 100) * circumference;
  const color = value < 30 ? '#22c55e' : value < 70 ? '#f59e0b' : '#ef4444';

  return (
    <svg width="120" height="120" className="circular-progress">
      <circle
        cx="60"
        cy="60"
        r={radius}
        stroke="#e5e7eb"
        strokeWidth="8"
        fill="none"
      />
      <circle
        cx="60"
        cy="60"
        r={radius}
        stroke={color}
        strokeWidth="8"
        fill="none"
        strokeDasharray={strokeDasharray}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
        className="progress-circle"
      />
      <text x="60" y="65" textAnchor="middle" className="progress-text">{value}%</text>
    </svg>
  );
}

function RiskScoreCard({ result }) {
  const reasons = result.reasons || [];
  let message = '';
  let colorClass = '';

  if (reasons.length === 0) {
    message = 'Transaction appears normal';
    colorClass = 'safe';
  } else {
    const reasonMap = {
      'High transaction amount': 'high amount',
      'Unusual location': 'unusual location',
      'Abnormal transaction time': 'abnormal time'
    };

    const shortReasons = reasons.map(r => reasonMap[r] || r);
    message = `Transaction flagged due to ${shortReasons.join(' and ')}`;

    if (result.risk_score >= 70) {
      colorClass = 'high-risk';
    } else if (result.risk_score >= 30) {
      colorClass = 'medium-risk';
    } else {
      colorClass = 'safe';
    }
  }

  return (
    <section className="card result-card">
      <h2>Risk Score</h2>
      <div className="risk-score-content">
        <CircularProgress value={result.risk_score} />
        <div className="risk-score-details">
          <div className="risk-percentage">{result.risk_score}%</div>
          <div className={`risk-label ${result.risk_score < 30 ? 'low' : result.risk_score < 70 ? 'medium' : 'high'}`}>
            {result.risk_score < 30 ? 'Low' : result.risk_score < 70 ? 'Medium' : 'High'}
          </div>
        </div>
      </div>
      <div className={`flagged-summary ${colorClass}`}>
        {message}
      </div>
    </section>
  );
}

function ComparisonCard({ result }) {
  return (
    <section className="card result-card">
      <h2>Transaction Comparison</h2>
      <div className="comparison-rows">
        <div className="comparison-row">
          <div className="comparison-label">
            Amount {result.comparison.amount.status === 'warning' ? '⚠️' : '✔'}
          </div>
          <div className="comparison-values">
            <span className="normal-value">Normal: ₹{result.comparison.amount.normal}</span>
            <span className={`current-value ${result.comparison.amount.status === 'warning' ? 'abnormal' : ''}`}>
              Current: ₹{result.comparison.amount.current}
            </span>
          </div>
        </div>
        <div className="comparison-row">
          <div className="comparison-label">
            Location {result.comparison.location.status === 'warning' ? '⚠️' : '✔'}
          </div>
          <div className="comparison-values">
            <span className="normal-value">Normal: {result.comparison.location.normal}</span>
            <span className={`current-value ${result.comparison.location.status === 'warning' ? 'abnormal' : ''}`}>
              Current: {result.comparison.location.current}
            </span>
          </div>
        </div>
        <div className="comparison-row">
          <div className="comparison-label">
            Time {result.comparison.time.status === 'warning' ? '⚠️' : '✔'}
          </div>
          <div className="comparison-values">
            <span className="normal-value">Normal: {result.comparison.time.normal}</span>
            <span className={`current-value ${result.comparison.time.status === 'warning' ? 'abnormal' : ''}`}>
              Current: {result.comparison.time.current}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ComparisonGraph({ graphData }) {
  return (
    <section className="card result-card">
      <h2>Normal vs Current Comparison</h2>
      <div className="graph-container">
        {graphData.map((item, index) => (
          <div key={index} className="graph-bar">
            <div className="bar-label">{item.label}</div>
            <div className="bar-values">
              <div className="bar normal-bar" style={{ height: `${item.normal}%` }}>
                <span>Normal</span>
              </div>
              <div className={`bar current-bar ${item.isAbnormal ? 'abnormal' : 'normal'}`} style={{ height: `${item.current}%` }}>
                <span>Current</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

ReactDOM.createRoot(document.getElementById('react-root')).render(<App />);
