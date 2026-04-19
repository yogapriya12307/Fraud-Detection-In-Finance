/* ========== ANOMALY DETECTION REPLAY SIMULATION ========== */

const anomalyReplay = {
    canvas: null,
    ctx: null,
    isReplaying: false,
    replayData: [],
    animationFrame: null,
    currentIndex: 0,
    maxPoints: 48,
    spikes: [], // Array of spike objects
    startTime: null,
    duration: 3500, // 3.5 seconds for full replay - FAST
    hoveredSpike: null,
    tooltip: null,
    
    init: function() {
        console.log('🧠 Anomaly Replay System initialized');
        this.canvas = document.getElementById('anomalyTrendChart');
        if (!this.canvas) {
            console.error('❌ Canvas element not found');
            return;
        }
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();
        this.generateInitialData();
        this.drawChart();
        this.updateMetrics(0);
    },
    
    setupCanvas: function() {
        const width = this.canvas.parentElement.offsetWidth;
        const height = this.canvas.offsetHeight;
        this.canvas.width = width;
        this.canvas.height = height;
    },
    
    generateInitialData: function() {
        // Create completely fresh data (30-45 range for "Normal" state)
        this.replayData = [];
        for (let i = 0; i < this.maxPoints; i++) {
            // Random normal variation
            const baseValue = 32 + Math.random() * 3; // 32-35 baseline
            const variation = (Math.random() - 0.5) * 8; // ±4 variation
            this.replayData.push(Math.max(20, baseValue + variation));
        }
        
        // Generate 1-3 spikes with different intensities
        this.spikes = [];
        const numSpikes = Math.random() < 0.5 ? 1 : (Math.random() < 0.5 ? 2 : 1); // Mostly 1-2 spikes
        
        for (let s = 0; s < numSpikes; s++) {
            // Ensure spikes don't overlap
            let spikePos;
            let validPosition = false;
            while (!validPosition) {
                spikePos = Math.floor(this.maxPoints * (0.45 + Math.random() * 0.45)); // 45-90% range
                validPosition = !this.spikes.some(spike => Math.abs(spike.index - spikePos) < 4);
            }
            
            // Spike intensity varies
            const spikeIntensity = Math.random(); // 0-1
            const spikeValue = 70 + spikeIntensity * 25; // 70-95
            const spikeColor = spikeIntensity > 0.7 ? '#ef4444' : (spikeIntensity > 0.4 ? '#f59e0b' : '#f97316'); // Red, Orange, Darker Orange
            
            const spike = {
                index: spikePos,
                value: spikeValue,
                intensity: spikeIntensity,
                color: spikeColor,
                amount: Math.floor(30000 + spikeIntensity * 70000) // $30K-$100K
            };
            
            this.spikes.push(spike);
            this.replayData[spike.index] = spike.value;
            
            // Smooth transition back to normal after spike
            for (let i = spike.index + 1; i < spike.index + 3 && i < this.maxPoints; i++) {
                const decay = (i - spike.index) / 3;
                this.replayData[i] = spike.value - (spike.value - 35) * decay;
            }
        }
        
        // Sort spikes by index for consistency
        this.spikes.sort((a, b) => a.index - b.index);
        
        console.log(`🔴 Generated ${this.spikes.length} spike(s) at positions: ${this.spikes.map(s => s.index).join(', ')}`);
    },
    
    drawChart: function(upToIndex = null) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        const padding = 16; // Extra padding for spike marker clipping prevention
        const effectivePadding = 20; // Internal padding within drawing area
        const drawHeight = height - (effectivePadding * 2);
        const drawTop = effectivePadding;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, width, height);
        
        // Draw background gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.08)');
        gradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.02)');
        gradient.addColorStop(1, 'rgba(100, 200, 255, 0.02)');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, width, height);
        
        // Draw subtle grid lines with better spacing
        this.ctx.strokeStyle = 'rgba(59, 130, 246, 0.08)';
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = (drawHeight / 5) * i + drawTop;
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(width, y);
            this.ctx.stroke();
        }
        
        // Determine how many points to draw
        let pointsToShow = 0;
        if (upToIndex === null) {
            pointsToShow = this.replayData.length;
        } else if (upToIndex < 0) {
            pointsToShow = 0; // Initial empty state
        } else {
            pointsToShow = Math.min(upToIndex + 1, this.replayData.length);
        }
        
        if (pointsToShow < 2) {
            // Not enough points to draw yet, just show background
            return;
        }
        
        // Find min and max for scaling with improved range
        const visibleData = this.replayData.slice(0, pointsToShow);
        const minV = Math.min(...visibleData);
        const maxV = Math.max(...visibleData);
        let range = maxV - minV;
        if (range < 10) range = 10; // Minimum range for better visibility
        
        // Add 10% margin above and below for better scaling
        const scaledMin = minV - range * 0.1;
        const scaledMax = maxV + range * 0.1;
        const scaledRange = scaledMax - scaledMin;
        
        // Helper function to convert data value to canvas Y position
        const getYPosition = (value) => {
            return height - ((value - scaledMin) / scaledRange) * drawHeight - effectivePadding;
        };
        
        // Draw vertical spike indicators BEFORE the main line
        if (this.spikes && this.spikes.length > 0) {
            for (const spike of this.spikes) {
                if (upToIndex !== null && spike.index > upToIndex) continue;
                if (spike.index >= pointsToShow) continue;
                
                const spikeX = (spike.index / (this.maxPoints - 1)) * width;
                
                // Draw vertical line from top to bottom with spike color and transparency
                this.ctx.strokeStyle = spike.color.replace(')', ', 0.15)').replace('rgb', 'rgba');
                this.ctx.lineWidth = 3;
                this.ctx.lineCap = 'round';
                this.ctx.beginPath();
                this.ctx.moveTo(spikeX, drawTop);
                this.ctx.lineTo(spikeX, height);
                this.ctx.stroke();
            }
        }
        
        // Draw main line with increased thickness for better visibility
        this.ctx.strokeStyle = '#3b82f6';
        this.ctx.lineWidth = 4; // Increased from 3
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.beginPath();
        
        for (let i = 0; i < pointsToShow; i++) {
            const x = (i / (this.maxPoints - 1)) * width;
            const y = getYPosition(this.replayData[i]);
            
            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        }
        this.ctx.stroke();
        
        // Draw spike markers with enhanced visibility
        if (this.spikes && this.spikes.length > 0) {
            for (const spike of this.spikes) {
                // Only draw spike if it's in the visible range
                if (upToIndex !== null && spike.index > upToIndex) continue;
                if (spike.index >= pointsToShow) continue;
                
                const spikeX = (spike.index / (this.maxPoints - 1)) * width;
                const spikeY = getYPosition(this.replayData[spike.index]);
                
                // 1. Draw outer glow (largest - subtle shadow)
                this.ctx.fillStyle = spike.color.replace(')', ', 0.12)').replace('rgb', 'rgba');
                this.ctx.beginPath();
                this.ctx.arc(spikeX, spikeY, 16, 0, Math.PI * 2);
                this.ctx.fill();
                
                // 2. Draw mid glow layer
                this.ctx.fillStyle = spike.color.replace(')', ', 0.25)').replace('rgb', 'rgba');
                this.ctx.beginPath();
                this.ctx.arc(spikeX, spikeY, 12, 0, Math.PI * 2);
                this.ctx.fill();
                
                // 3. Draw main spike circle (larger, highly visible)
                this.ctx.fillStyle = spike.color;
                this.ctx.beginPath();
                this.ctx.arc(spikeX, spikeY, 8, 0, Math.PI * 2);
                this.ctx.fill();
                
                // 4. Draw white outline/border (thicker)
                this.ctx.strokeStyle = '#ffffff';
                this.ctx.lineWidth = 2.5;
                this.ctx.beginPath();
                this.ctx.arc(spikeX, spikeY, 8, 0, Math.PI * 2);
                this.ctx.stroke();
                
                // 5. Inner highlight for depth effect
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                this.ctx.beginPath();
                this.ctx.arc(spikeX - 2, spikeY - 2, 2.5, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    },
    
    updateMetrics: function(progress) {
        // progress: 0 to 1
        
        // Anomaly Score: starts at 20, gradually increases, spikes to 85+ on spike
        let anomalyScore;
        if (progress < 0.5) {
            // First half: slow increase from 20 to 35
            anomalyScore = 20 + (progress / 0.5) * 15;
        } else if (progress < 0.65) {
            // Pre-spike: subtle increase
            anomalyScore = 35 + ((progress - 0.5) / 0.15) * 20;
        } else if (progress <= 0.75) {
            // Spike zone: rapid increase
            anomalyScore = 55 + ((progress - 0.65) / 0.1) * 35;
        } else {
            // Post-spike: high stable value, gradually decreasing
            const decay = 1 - ((progress - 0.75) / 0.25);
            anomalyScore = 90 * decay + 40 * (1 - decay);
        }
        anomalyScore = Math.min(99, Math.max(10, anomalyScore));
        
        // Z-Score: correlated with anomaly score
        const zScore = -2 + (anomalyScore / 100) * 4;
        
        // Confidence: starts at 60%, increases to 95%
        const confidence = 60 + progress * 35;
        
        // Pattern status
        let pattern = 'Normal';
        if (progress < 0.4) {
            pattern = 'Normal';
        } else if (progress < 0.7) {
            pattern = 'Analyzing';
        } else {
            pattern = 'Anomaly Detected';
        }
        
        // Update DOM
        document.getElementById('anomalyScore').textContent = Math.round(anomalyScore);
        document.getElementById('zScore').textContent = zScore.toFixed(2);
        document.getElementById('modelConfidence').textContent = Math.round(confidence) + '%';
        document.getElementById('patternStatus').textContent = pattern;
        
        // Update color based on anomaly score
        const scoreEl = document.getElementById('anomalyScore');
        if (anomalyScore > 70) {
            scoreEl.style.color = '#ef4444'; // Red
        } else if (anomalyScore > 50) {
            scoreEl.style.color = '#f59e0b'; // Orange
        } else {
            scoreEl.style.color = '#06b6d4'; // Cyan
        }
        
        // Color pattern status
        const patternEl = document.getElementById('patternStatus');
        if (pattern === 'Anomaly Detected') {
            patternEl.style.color = '#ef4444';
        } else if (pattern === 'Analyzing') {
            patternEl.style.color = '#f59e0b';
        } else {
            patternEl.style.color = '#10b981';
        }
    },
    
    showSpikeAlert: function(spikeData = null) {
        const spikeAlert = document.getElementById('spikeAlert');
        if (!spikeAlert) return;
        
        // Update alert with specific spike data
        if (spikeData) {
            const titleEl = spikeAlert.querySelector('.alert-title');
            const detailsEl = spikeAlert.querySelector('.alert-details');
            
            // Determine risk level and styling
            const isHigh = spikeData.intensity > 0.7;
            const isMedium = spikeData.intensity > 0.4;
            const riskLevel = isHigh ? 'high-risk' : (isMedium ? 'medium-risk' : 'low-risk');
            const riskText = isHigh ? 'CRITICAL' : (isMedium ? 'HIGH' : 'MEDIUM');
            const riskColor = isHigh ? '#ef4444' : (isMedium ? '#f59e0b' : '#f97316');
            
            // Update alert styling based on risk
            spikeAlert.className = 'spike-alert-box ' + riskLevel;
            
            if (detailsEl) {
                const amount = (spikeData.amount / 1000).toFixed(0) + 'K';
                detailsEl.textContent = `₹${amount} transaction - ${riskText} risk`;
                detailsEl.style.color = riskColor;
            }
        }
        
        // Show alert with animation
        spikeAlert.style.display = 'flex';
        spikeAlert.style.animation = 'none';
        spikeAlert.style.opacity = '1';
        
        // Trigger animation after brief delay
        setTimeout(() => {
            spikeAlert.style.animation = 'alertFlash 1s infinite';
        }, 10);
        
        // Fade out gradually after 3.5 seconds
        setTimeout(() => {
            spikeAlert.style.animation = 'none';
            spikeAlert.style.opacity = '0.4';
        }, 3500);
    },
    
    animateReplay: function(timestamp) {
        if (!this.startTime) this.startTime = timestamp;
        const elapsed = timestamp - this.startTime;
        const progress = Math.min(elapsed / this.duration, 1);
        
        // Calculate how many points to show based on progress
        const pointsToShow = Math.floor(progress * this.maxPoints);
        
        // Draw up to current point
        this.drawChart(pointsToShow - 1);
        
        // Update metrics
        this.updateMetrics(progress);
        
        // Trigger spike alerts when we reach spike points
        if (this.spikes && this.spikes.length > 0) {
            for (const spike of this.spikes) {
                // Check if we just reached this spike
                if (
                    pointsToShow - 1 >= spike.index &&
                    pointsToShow - 1 < spike.index + 2 &&
                    !spike.alerted
                ) {
                    spike.alerted = true;
                    this.showSpikeAlert(spike);
                    console.log(`🚨 Spike detected at index ${spike.index} with value ${spike.value.toFixed(1)}`);
                }
            }
        }
        
        // Continue animation if not done
        if (progress < 1) {
            this.animationFrame = requestAnimationFrame((ts) => this.animateReplay(ts));
        } else {
            // Animation complete
            this.isReplaying = false;
            console.log('✅ Replay complete');
            this.updateReplayButton();
        }
    },
    
    startReplay: function() {
        console.log('🎬 Replay button clicked, isReplaying:', this.isReplaying);
        
        if (this.isReplaying) {
            console.log('⚠️ Already replaying, ignoring click');
            return;
        }
        
        if (!this.canvas) {
            console.error('❌ Canvas not available');
            return;
        }
        
        console.log('▶️ Starting anomaly replay...');
        
        // Cancel previous animation FIRST before resetting state
        if (this.animationFrame) {
            console.log('🔄 Canceling previous animation');
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
        
        // Reset state completely
        this.isReplaying = true;
        this.currentIndex = 0;
        this.startTime = null;
        
        // Generate brand new spike data (completely fresh and random)
        console.log('🔨 Generating completely new data...');
        this.generateInitialData();
        console.log(`📊 Generated data with ${this.spikes.length} spike(s) at positions: ${this.spikes.map(s => s.index).join(', ')}`);
        
        // Reset spike alert flags to ensure alerts trigger again
        if (this.spikes) {
            this.spikes.forEach(spike => {
                spike.alerted = false;
            });
        }
        
        // Update button UI with replaying state
        const replayBtn = document.getElementById('replayBtn');
        if (replayBtn) {
            console.log('🔴 Updating button UI');
            replayBtn.disabled = true;
            replayBtn.classList.add('replaying');
            replayBtn.innerHTML = '<span class="replay-icon">⟳</span><span class="replay-text">Replaying...</span>';
        }
        
        // Reset and hide spike alert
        const spikeAlert = document.getElementById('spikeAlert');
        if (spikeAlert) {
            spikeAlert.style.opacity = '1';
            spikeAlert.style.animation = 'none';
            spikeAlert.style.display = 'none'; // Hide until spike detected
        }
        
        // Reset metrics display to initial state
        this.resetMetricsDisplay();
        console.log('📈 Metrics reset');
        
        // Draw initial empty chart
        console.log('🎨 Drawing initial chart');
        this.drawChart(-1);
        
        // Start animation
        console.log('⏰ Starting animation frame');
        this.animationFrame = requestAnimationFrame((ts) => {
            console.log('📽️ Animation frame started');
            this.animateReplay(ts);
        });
    },
    
    resetMetricsDisplay: function() {
        const scoreEl = document.getElementById('anomalyScore');
        const zScoreEl = document.getElementById('zScore');
        const confEl = document.getElementById('modelConfidence');
        const patternEl = document.getElementById('patternStatus');
        
        if (scoreEl) {
            scoreEl.textContent = '20';
            scoreEl.style.color = '#06b6d4';
        }
        if (zScoreEl) zScoreEl.textContent = '-2.00';
        if (confEl) confEl.textContent = '60%';
        if (patternEl) {
            patternEl.textContent = 'Normal';
            patternEl.style.color = '#10b981';
        }
    },
    
    updateReplayButton: function() {
        const replayBtn = document.getElementById('replayBtn');
        if (replayBtn) {
            replayBtn.disabled = false;
            replayBtn.classList.remove('replaying');
            replayBtn.innerHTML = '<span class="replay-icon">⏮️</span><span class="replay-text">Replay</span>';
        }
    }
};

// Initialize on DOM ready
function initAnomalyReplay() {
    try {
        console.log('🔍 Checking for anomalyTrendChart...');
        const canvas = document.getElementById('anomalyTrendChart');
        if (canvas) {
            console.log('✅ Canvas found, initializing...');
            anomalyReplay.init();
            console.log('✅ Anomaly replay system ready');
            return true;
        } else {
            console.error('❌ Canvas element not found');
            return false;
        }
    } catch (e) {
        console.error('❌ Anomaly replay init error:', e);
    }
    return false;
}

// Try initialization with multiple fallbacks
console.log('📌 Anomaly replay script loaded');

if (document.readyState === 'loading') {
    console.log('📍 DOM still loading, waiting for DOMContentLoaded...');
    document.addEventListener('DOMContentLoaded', () => {
        console.log('📍 DOMContentLoaded fired');
        if (!initAnomalyReplay()) {
            setTimeout(() => {
                console.log('📍 Retrying initialization (100ms)');
                initAnomalyReplay();
            }, 100);
        }
    });
} else {
    console.log('📍 DOM already loaded, initializing immediately');
    if (!initAnomalyReplay()) {
        setTimeout(() => {
            console.log('📍 Retrying initialization (100ms)');
            initAnomalyReplay();
        }, 100);
        setTimeout(() => {
            console.log('📍 Retrying initialization (500ms)');
            initAnomalyReplay();
        }, 500);
    }
}
