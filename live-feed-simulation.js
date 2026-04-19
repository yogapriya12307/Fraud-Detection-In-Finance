/* ========== LIVE TRANSACTION FEED SIMULATION ========== */

const liveTransactionFeed = {
    isRunning: true,
    transactions: [],
    currentFilter: 'all',
    locations: ['Delhi', 'Mumbai', 'Bangalore', 'Singapore', 'Hyderabad', 'Pune', 'Chennai'],
    
    init: function() {
        console.log('🚀 Live Transaction Feed initialized');
        // Setup filter listener
        const filterSelect = document.getElementById('transactionFilter');
        if (filterSelect) {
            filterSelect.addEventListener('change', (e) => {
                this.currentFilter = e.target.value;
                this.renderTransactions();
                console.log(`🔍 Filter changed to: ${this.currentFilter}`);
            });
        }
        // Pre-populate with some initial transactions
        this.addInitialTransactions();
        // Start simulation
        this.startLiveUpdates();
    },
    
    addInitialTransactions: function() {
        const now = new Date();
        this.transactions = [
            {
                time: this.formatTime(new Date(now - 6 * 60000)),
                location: 'Delhi',
                amount: 85000,
                isFraud: true
            },
            {
                time: this.formatTime(new Date(now - 4 * 60000)),
                location: 'Mumbai',
                amount: 45000,
                isFraud: false
            },
            {
                time: this.formatTime(new Date(now - 2 * 60000)),
                location: 'Bangalore',
                amount: 12000,
                isFraud: false
            }
        ];
        this.renderTransactions();
    },
    
    formatTime: function(date) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    },
    
    generateRandomTransaction: function() {
        const location = this.locations[Math.floor(Math.random() * this.locations.length)];
        const amount = Math.floor(Math.random() * 99500 + 500);
        // Higher fraud chance for higher amounts and Delhi
        let fraudChance = 0.15;
        if (amount > 50000) fraudChance += 0.1;
        if (location === 'Delhi') fraudChance += 0.05;
        
        const isFraud = Math.random() < fraudChance;
        const now = new Date();
        
        return {
            time: this.formatTime(now),
            location: location,
            amount: amount,
            isFraud: isFraud
        };
    },
    
    formatAmount: function(amount) {
        if (amount >= 100000) return '₹' + (amount / 100000).toFixed(0) + 'L';
        if (amount >= 1000) return '₹' + (amount / 1000).toFixed(0) + 'K';
        return '₹' + amount;
    },
    
    getFilteredTransactions: function() {
        switch (this.currentFilter) {
            case 'fraud':
                return this.transactions.filter(t => t.isFraud);
            case 'safe':
                return this.transactions.filter(t => !t.isFraud);
            default:
                return this.transactions;
        }
    },
    
    renderTransactions: function() {
        const scroll = document.getElementById('transactionScroll');
        if (!scroll) return;
        
        scroll.innerHTML = '';
        
        // Get filtered transactions and show last 10, reversed (newest first)
        const filtered = this.getFilteredTransactions();
        const toShow = filtered.slice(-10).reverse();
        
        toShow.forEach((txn, index) => {
            const row = document.createElement('div');
            row.className = 'transaction-row-pro';
            if (txn.isFraud) row.classList.add('fraud-row');
            else row.classList.add('safe-row');
            
            // Create colored indicator bar
            const indicator = document.createElement('div');
            indicator.className = `trans-indicator ${txn.isFraud ? 'fraud' : 'safe'}`;
            row.appendChild(indicator);
            
            // Create row content wrapper (grid structure)
            const rowContent = document.createElement('div');
            rowContent.className = 'row-content';
            
            // Time element
            const timeEl = document.createElement('div');
            timeEl.className = 'trans-time-pro';
            timeEl.textContent = txn.time;
            rowContent.appendChild(timeEl);
            
            // Location element
            const locEl = document.createElement('div');
            locEl.className = 'trans-location-pro';
            locEl.textContent = '📍 ' + txn.location;
            rowContent.appendChild(locEl);
            
            // Amount element
            const amtEl = document.createElement('div');
            amtEl.className = 'trans-amount-pro';
            amtEl.textContent = this.formatAmount(txn.amount);
            rowContent.appendChild(amtEl);
            
            // Status badge element
            const statusEl = document.createElement('div');
            statusEl.className = `trans-status-pro ${txn.isFraud ? 'fraud-badge' : 'safe-badge'}`;
            const badgeIcon = document.createElement('span');
            badgeIcon.className = 'badge-icon';
            badgeIcon.textContent = txn.isFraud ? '⚠' : '✔';
            statusEl.appendChild(badgeIcon);
            statusEl.appendChild(document.createTextNode(txn.isFraud ? ' FRAUD' : ' SAFE'));
            rowContent.appendChild(statusEl);
            
            row.appendChild(rowContent);
            
            // Add slide-in animation with stagger
            row.style.animationDelay = `${index * 0.05}s`;
            scroll.appendChild(row);
        });
        
        // Show/hide empty state
        const emptyState = document.getElementById('emptyState');
        if (emptyState) {
            emptyState.style.display = this.transactions.length === 0 ? 'flex' : 'none';
        }
    },
    
    startLiveUpdates: function() {
        console.log('⏱️ Starting live transaction updates every 3 seconds');
        
        // Add first transaction immediately
        if (this.transactions.length > 0) {
            this.renderTransactions();
        }
        
        // Then add new transactions every 1.5-2 seconds
        this.feedInterval = setInterval(() => {
            if (!this.isRunning) return;
            
            try {
                // Add 1-2 new transactions per cycle
                const newTxnCount = Math.random() < 0.7 ? 1 : 2;
                for (let i = 0; i < newTxnCount; i++) {
                    const newTxn = this.generateRandomTransaction();
                    this.transactions.push(newTxn);
                    
                    // Keep max 50 transactions in memory
                    if (this.transactions.length > 50) {
                        this.transactions.shift();
                    }
                }
                
                // Render updated transactions
                this.renderTransactions();
                
                // Log periodically
                if (window.feedCycleCount === undefined) window.feedCycleCount = 0;
                window.feedCycleCount++;
                if (window.feedCycleCount % 4 === 0) {
                    const fraudCount = this.transactions.filter(t => t.isFraud).length;
                    console.log(`📊 Feed Update #${window.feedCycleCount}: ${this.transactions.length} transactions (${fraudCount} fraud)`);
                }
            } catch (e) {
                console.error('❌ Transaction feed error:', e);
            }
        }, 1500); // Update every 1.5 seconds
    },
    
    stop: function() {
        if (this.feedInterval) {
            clearInterval(this.feedInterval);
            console.log('⏹️ Feed stopped');
        }
    }
};

// Add CSS animations for slide-in effect
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateX(20px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }
    
    .transaction-row {
        animation: slideIn 0.3s ease-out !important;
    }
    
    .fraud-row {
        border-left: 3px solid #ef4444;
        background: rgba(254, 226, 226, 0.3);
    }
    
    .safe-row {
        border-left: 3px solid #10b981;
        background: rgba(240, 253, 244, 0.2);
    }
`;
document.head.appendChild(style);

// Initialize when DOM is ready
function initLiveTransactionFeed() {
    try {
        const scroll = document.getElementById('transactionScroll');
        if (scroll) {
            liveTransactionFeed.init();
            console.log('✅ Live Transaction Feed initialized');
            return true;
        } else {
            return false;
        }
    } catch (e) {
        console.error('❌ Feed initialization error:', e);
        return false;
    }
}

// Try initialization with fallback timing
if (!initLiveTransactionFeed()) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLiveTransactionFeed);
    } else {
        setTimeout(initLiveTransactionFeed, 100);
        setTimeout(initLiveTransactionFeed, 1000);
    }
}
