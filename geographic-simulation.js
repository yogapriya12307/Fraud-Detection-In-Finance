/* ========== GEOGRAPHIC RISK SIMULATION SYSTEM ========== */

const geoSimulation = {
    isRunning: true,
    regionData: {
        'Delhi': { risk: 85, fraud: 12, transactions: 450, lastTime: 'now', fraudCount: 54 },
        'Mumbai': { risk: 62, fraud: 8, transactions: 380, lastTime: 'now', fraudCount: 30 },
        'Bangalore': { risk: 35, fraud: 3, transactions: 280, lastTime: '2m ago', fraudCount: 8 },
        'Singapore': { risk: 58, fraud: 7, transactions: 220, lastTime: '1m ago', fraudCount: 15 }
    },
    riskHistory: {},
    
    init: function() {
        Object.keys(this.regionData).forEach(region => {
            this.riskHistory[region] = this.regionData[region].risk;
        });
        this.setupSimulationToggle();
        this.initTooltips();
        this.startSimulation();
    },
    
    setupSimulationToggle: function() {
        const toggleBtn = document.getElementById('geoSimToggle');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                this.isRunning = !this.isRunning;
                toggleBtn.classList.toggle('off');
            });
        }
    },
    
    simulateTransaction: function() {
        const regions = Object.keys(this.regionData);
        const region = regions[Math.floor(Math.random() * regions.length)];
        const amount = Math.floor(Math.random() * 99500 + 500);
        const isFraud = Math.random() < 0.15;
        const isOddHour = [1,2,3,4,5,23].includes(new Date().getHours());
        
        // Risk calculation rules
        let riskIncrease = 0;
        if (isFraud) riskIncrease += 8;
        if (amount > 50000) riskIncrease += 5;
        if (isOddHour && isFraud) riskIncrease += 7;
        
        // Apply risk increase with decay
        this.regionData[region].risk = Math.min(95, this.regionData[region].risk + riskIncrease * 0.3);
        this.regionData[region].fraudCount += isFraud ? 1 : 0;
        this.regionData[region].transactions += 1;
        this.regionData[region].lastTime = 'now';
    },
    
    decayRisks: function() {
        // Gradual risk decay over time
        Object.keys(this.regionData).forEach(region => {
            this.regionData[region].risk = Math.max(10, this.regionData[region].risk * 0.97);
        });
    },
    
    updateRegionCard: function(region) {
        const card = document.querySelector(`[data-region="${region}"]`);
        if (!card) return;
        
        const data = this.regionData[region];
        const riskValue = card.querySelector('.region-value');
        const riskHistory = this.riskHistory[region] || data.risk;
        
        // Determine risk level
        let riskLevel = 'low-risk';
        if (data.risk >= 70) riskLevel = 'high-risk';
        else if (data.risk >= 45) riskLevel = 'medium-risk';
        
        // Update risk level classes
        card.className = `region-card ${riskLevel}`;
        
        // Flash effect if risk suddenly increases
        if (data.risk > riskHistory + 10) {
            card.classList.add('flash');
            setTimeout(() => card.classList.remove('flash'), 600);
        }
        
        // Smooth number animation
        this.animateNumber(riskValue, Math.round(riskHistory), Math.round(data.risk), 300);
        this.riskHistory[region] = data.risk;
        
        // Update marker animation classes
        const marker = card.querySelector('.region-marker');
        marker.className = 'region-marker';
        if (data.risk >= 70) {
            marker.classList.add('pulse-high');
        } else if (data.risk >= 45) {
            marker.classList.add('pulse-medium');
        }
    },
    
    updateTopRiskRegion: function() {
        let topRegion = 'Delhi';
        let maxRisk = 0;
        
        Object.keys(this.regionData).forEach(region => {
            if (this.regionData[region].risk > maxRisk) {
                maxRisk = this.regionData[region].risk;
                topRegion = region;
            }
        });
        
        const topRiskBox = document.getElementById('topRiskBox');
        const topRiskName = document.getElementById('topRiskRegion');
        const topRiskAlert = document.getElementById('topRiskAlert');
        
        if (topRiskName.textContent !== topRegion + ' NCR') {
            topRiskName.textContent = topRegion + ' NCR';
            topRiskBox.classList.add('high-flash');
            setTimeout(() => topRiskBox.classList.remove('high-flash'), 800);
            
            if (maxRisk > 80) {
                topRiskAlert.style.display = 'flex';
            } else {
                topRiskAlert.style.display = 'none';
            }
        }
    },
    
    updateBottomStats: function() {
        const riskScores = Object.values(this.regionData).map(r => r.risk);
        const avgRisk = (riskScores.reduce((a,b) => a+b, 0) / riskScores.length).toFixed(1);
        const totalFraud = Object.values(this.regionData).reduce((a,r) => a + r.fraudCount, 0);
        const totalTrans = Object.values(this.regionData).reduce((a,r) => a + r.transactions, 0);
        const fraudDensity = ((totalFraud / totalTrans) * 100).toFixed(1);
        const activeRegions = Object.values(this.regionData).filter(r => r.transactions > 0).length;
        const highRiskCount = riskScores.filter(r => r > 75).length;
        
        document.getElementById('geoRiskScore').textContent = avgRisk;
        document.getElementById('fraudDensity').textContent = fraudDensity + '%';
        document.getElementById('clusterCount').textContent = activeRegions;
        document.getElementById('highRiskCount').textContent = highRiskCount;
    },
    
    animateNumber: function(element, from, to, duration = 300) {
        if (!element || from === to) return;
        
        const startTime = Date.now();
        const diff = to - from;
        
        element.classList.add('updating');
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const current = Math.round(from + diff * this.easeInOutQuad(progress));
            element.textContent = current;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.classList.remove('updating');
            }
        };
        
        animate();
    },
    
    easeInOutQuad: function(t) {
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    },
    
    initTooltips: function() {
        const regionCards = document.querySelectorAll('.region-card');
        const tooltip = document.getElementById('geoTooltip');
        let tooltipTimeout;
        
        regionCards.forEach(card => {
            card.addEventListener('mouseenter', (e) => {
                clearTimeout(tooltipTimeout);
                const region = card.dataset.region;
                const data = this.regionData[region];
                
                document.getElementById('tooltipRegion').textContent = region;
                document.getElementById('tooltipTransactions').textContent = data.transactions;
                document.getElementById('tooltipFraudRate').textContent = ((data.fraudCount / data.transactions) * 100).toFixed(1) + '%';
                document.getElementById('tooltipActivity').textContent = data.lastTime;
                
                // Show alert if fraud rate spike
                const alertDiv = document.getElementById('tooltipAlert');
                if (data.fraudCount / data.transactions > 0.15) {
                    alertDiv.style.display = 'flex';
                } else {
                    alertDiv.style.display = 'none';
                }
                
                // Position tooltip
                const rect = card.getBoundingClientRect();
                const parentRect = card.parentElement.getBoundingClientRect();
                tooltip.style.display = 'block';
                tooltip.style.left = (rect.left - parentRect.left + rect.width / 2 - 95) + 'px';
                tooltip.style.top = (rect.bottom - parentRect.top + 10) + 'px';
            });
            
            card.addEventListener('mouseleave', () => {
                tooltipTimeout = setTimeout(() => {
                    tooltip.style.display = 'none';
                }, 200);
            });
        });
    },
    
    startSimulation: function() {
        setInterval(() => {
            if (!this.isRunning) return;
            
            // Simulate 2-3 transactions every 2-3 seconds
            const transCount = Math.floor(Math.random() * 2 + 2);
            for (let i = 0; i < transCount; i++) {
                this.simulateTransaction();
            }
            
            // Decay risks gradually
            this.decayRisks();
            
            // Update all region cards
            Object.keys(this.regionData).forEach(region => {
                this.updateRegionCard(region);
            });
            
            // Update top risk region
            this.updateTopRiskRegion();
            
            // Update bottom stats
            this.updateBottomStats();
        }, 2500); // Update every 2.5 seconds
    }
};

// Initialize on load - with robust timing
function initializeGeoSimulation() {
    try {
        const checkElements = () => {
            const geoHeatmap = document.getElementById('geoHeatmap');
            const toggleBtn = document.getElementById('geoSimToggle');
            const geoRiskScore = document.getElementById('geoRiskScore');
            
            if (geoHeatmap && toggleBtn && geoRiskScore) {
                geoSimulation.init();
                console.log('✅ Geographic simulation initialized successfully');
                return true;
            }
            return false;
        };
        
        if (!checkElements()) {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', checkElements);
            } else {
                setTimeout(checkElements, 100);
            }
        }
    } catch (e) {
        console.error('❌ Geographic simulation error:', e);
    }
}

// Start initialization immediately
initializeGeoSimulation();

// Fallback initialization after 1 second
setTimeout(() => {
    if (!geoSimulation.regionData['Delhi'].transactions) {
        console.log('⚠️ Fallback initialization triggered');
        initializeGeoSimulation();
    }
}, 1000);
