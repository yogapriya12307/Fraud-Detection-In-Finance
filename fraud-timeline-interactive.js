/**
 * ========================================
 * FRAUD ALERT TIMELINE - INTERACTIVE
 * ========================================
 * Comprehensive interactive timeline component with:
 * - Interactive markers (color-coded by severity)
 * - Rich tooltips on hover
 * - Side panel with full transaction details
 * - Pattern insights and analysis
 * - Advanced filtering and time range controls
 * - Responsive design with smooth animations
 */

// ========== DUMMY TRANSACTION DATA ==========
const dummyTransactionData = [
    {
        id: "TXN-2026-001847",
        amount: 2500,
        timestamp: new Date(Date.now() - 2 * 60 * 1000), // 2 min ago
        paymentMethod: "UPI",
        fraudType: "unauthorized",
        riskScore: 15,
        severity: "low",
        location: "Mumbai",
        country: "India",
        accountNumber: "****5678",
        userStatus: "Existing User",
        accountAge: "3 years",
        deviceType: "Mobile",
        deviceStatus: "Known Device",
        ipAddress: "203.0.*.***",
        actionTaken: "Approved",
        patterns: ["Normal transaction volume", "Expected merchant"],
        suspicious: false
    },
    {
        id: "TXN-2026-001848",
        amount: 15000,
        timestamp: new Date(Date.now() - 8 * 60 * 1000),
        paymentMethod: "Card",
        fraudType: "location",
        riskScore: 45,
        severity: "medium",
        location: "Delhi",
        country: "India",
        accountNumber: "****5678",
        userStatus: "Existing User",
        accountAge: "3 years",
        deviceType: "Desktop",
        deviceStatus: "New Device",
        ipAddress: "183.82.*.***",
        actionTaken: "Flagged",
        patterns: ["Login from new device", "Location deviation"],
        suspicious: true
    },
    {
        id: "TXN-2026-001849",
        amount: 45000,
        timestamp: new Date(Date.now() - 15 * 60 * 1000),
        paymentMethod: "Net Banking",
        fraudType: "spike",
        riskScore: 72,
        severity: "high",
        location: "Bangalore",
        country: "India",
        accountNumber: "****5678",
        userStatus: "New User",
        accountAge: "2 weeks",
        deviceType: "Mobile",
        deviceStatus: "Unknown Device",
        ipAddress: "58.131.*.***",
        actionTaken: "Blocked",
        patterns: ["High-value spike (5x average)", "Multiple transactions in 3 mins", "First-time user high spend"],
        suspicious: true
    },
    {
        id: "TXN-2026-001850",
        amount: 5500,
        timestamp: new Date(Date.now() - 18 * 60 * 1000),
        paymentMethod: "UPI",
        fraudType: "velocity",
        riskScore: 38,
        severity: "medium",
        location: "Pune",
        country: "India",
        accountNumber: "****5678",
        userStatus: "Existing User",
        accountAge: "5 years",
        deviceType: "Mobile",
        deviceStatus: "Known Device",
        ipAddress: "218.190.*.***",
        actionTaken: "Flagged",
        patterns: ["3 transactions in 2 minutes", "Similar merchants", "High frequency"],
        suspicious: true
    },
    {
        id: "TXN-2026-001851",
        amount: 1200,
        timestamp: new Date(Date.now() - 22 * 60 * 1000),
        paymentMethod: "Card",
        fraudType: "unauthorized",
        riskScore: 22,
        severity: "low",
        location: "Hyderabad",
        country: "India",
        accountNumber: "****5678",
        userStatus: "Existing User",
        accountAge: "1.5 years",
        deviceType: "Mobile",
        deviceStatus: "Known Device",
        ipAddress: "180.207.*.***",
        actionTaken: "Approved",
        patterns: ["Regular merchant", "Consistent amount"],
        suspicious: false
    },
    {
        id: "TXN-2026-001852",
        amount: 88000,
        timestamp: new Date(Date.now() - 35 * 60 * 1000),
        paymentMethod: "Net Banking",
        fraudType: "spike",
        riskScore: 85,
        severity: "high",
        location: "Singapore",
        country: "Singapore",
        accountNumber: "****5678",
        userStatus: "Existing User",
        accountAge: "3 years",
        deviceType: "Desktop",
        deviceStatus: "Unknown Device",
        ipAddress: "159.65.*.***",
        actionTaken: "Under Review",
        patterns: ["International transaction", "Large amount", "Unknown location", "Impossible travel time (30 mins from Pune)"],
        suspicious: true
    },
    {
        id: "TXN-2026-001853",
        amount: 750,
        timestamp: new Date(Date.now() - 42 * 60 * 1000),
        paymentMethod: "UPI",
        fraudType: "unauthorized",
        riskScore: 10,
        severity: "low",
        location: "Chennai",
        country: "India",
        accountNumber: "****5678",
        userStatus: "Existing User",
        accountAge: "4 years",
        deviceType: "Mobile",
        deviceStatus: "Known Device",
        ipAddress: "49.206.*.***",
        actionTaken: "Approved",
        patterns: ["Small amount", "Expected pattern"],
        suspicious: false
    },
    {
        id: "TXN-2026-001854",
        amount: 32500,
        timestamp: new Date(Date.now() - 55 * 60 * 1000),
        paymentMethod: "Card",
        fraudType: "location",
        riskScore: 60,
        severity: "high",
        location: "Kolkata",
        country: "India",
        accountNumber: "****5678",
        userStatus: "New User",
        accountAge: "1 week",
        deviceType: "Mobile",
        deviceStatus: "New Device",
        ipAddress: "106.202.*.***",
        actionTaken: "Blocked",
        patterns: ["New user with high spend", "Geographic anomaly", "First-time transaction in this location"],
        suspicious: true
    },
    {
        id: "TXN-2026-001855",
        amount: 3200,
        timestamp: new Date(Date.now() - 68 * 60 * 1000),
        paymentMethod: "UPI",
        fraudType: "unauthorized",
        riskScore: 18,
        severity: "low",
        location: "Ahmedabad",
        country: "India",
        accountNumber: "****5678",
        userStatus: "Existing User",
        accountAge: "2 years",
        deviceType: "Mobile",
        deviceStatus: "Known Device",
        ipAddress: "202.68.*.***",
        actionTaken: "Approved",
        patterns: ["Normal behavior", "Regular amount"],
        suspicious: false
    },
    {
        id: "TXN-2026-001856",
        amount: 12000,
        timestamp: new Date(Date.now() - 75 * 60 * 1000),
        paymentMethod: "Net Banking",
        fraudType: "velocity",
        riskScore: 55,
        severity: "medium",
        location: "Mumbai",
        country: "India",
        accountNumber: "****5678",
        userStatus: "Existing User",
        accountAge: "3 years",
        deviceType: "Desktop",
        deviceStatus: "Known Device",
        ipAddress: "203.0.*.***",
        actionTaken: "Flagged",
        patterns: ["Back-to-back transactions", "Short intervals between transfers"],
        suspicious: true
    }
];

// ========== TIMELINE MANAGER ==========
class FraudTimelineManager {
    constructor() {
        this.allTransactions = [...dummyTransactionData];
        this.filteredTransactions = [...dummyTransactionData];
        this.currentTimeRange = '24h';
        this.filters = {
            severity: 'all',
            fraudType: 'all',
            timeRange: '24h'
        };
        this.selectedTransaction = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderTimeline();
        this.setupTimelineInteractions();
    }

    setupEventListeners() {
        // Filter controls
        const severityFilter = document.getElementById('severityFilter');
        const fraudTypeFilter = document.getElementById('fraudTypeFilter');
        
        if (severityFilter) {
            severityFilter.addEventListener('change', () => this.applyFilters());
        }
        if (fraudTypeFilter) {
            fraudTypeFilter.addEventListener('change', () => this.applyFilters());
        }

        // Close panel handlers
        const panelOverlay = document.getElementById('timelinePanelOverlay');
        if (panelOverlay) {
            panelOverlay.addEventListener('click', () => this.closeDetailsPanel());
        }
    }

    applyFilters() {
        const severity = document.getElementById('severityFilter')?.value || 'all';
        const fraudType = document.getElementById('fraudTypeFilter')?.value || 'all';

        this.filteredTransactions = this.allTransactions.filter(txn => {
            const severityMatch = severity === 'all' || txn.severity === severity;
            const fraudTypeMatch = fraudType === 'all' || txn.fraudType === fraudType;
            return severityMatch && fraudTypeMatch;
        });

        this.renderTimeline();
    }

    renderTimeline() {
        const timelineEvents = document.getElementById('timelineEvents');
        if (!timelineEvents) return;

        // Sort by timestamp
        const sorted = [...this.filteredTransactions].sort((a, b) => b.timestamp - a.timestamp);

        timelineEvents.innerHTML = '';

        sorted.forEach((txn, index) => {
            const eventWrapper = document.createElement('div');
            eventWrapper.className = 'timeline-event-wrapper';
            eventWrapper.style.flex = `0 0 ${80 + Math.random() * 40}px`;

            const marker = document.createElement('div');
            marker.className = `timeline-marker ${txn.severity}`;
            marker.innerHTML = `<span class="marker-icon">${this.getSeverityIcon(txn.severity)}</span>`;
            marker.style.cursor = 'pointer';
            marker.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';

            // Create rich tooltip
            const tooltip = this.createTooltip(txn);
            marker.appendChild(tooltip);

            // Click handler to open details panel
            marker.addEventListener('click', (e) => {
                e.stopPropagation();
                this.openDetailsPanel(txn);
            });

            // Hover animations
            marker.addEventListener('mouseenter', () => {
                marker.style.transform = 'scale(1.35)';
                marker.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.2)';
            });

            marker.addEventListener('mouseleave', () => {
                marker.style.transform = 'scale(1)';
                marker.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.12)';
            });

            // Add time label
            const timeLabel = document.createElement('div');
            timeLabel.style.fontSize = '11px';
            timeLabel.style.marginTop = '8px';
            timeLabel.style.color = '#64748b';
            timeLabel.style.fontWeight = '600';
            timeLabel.style.textAlign = 'center';
            timeLabel.style.whiteSpace = 'nowrap';
            timeLabel.textContent = this.formatTime(txn.timestamp);

            eventWrapper.appendChild(marker);
            eventWrapper.appendChild(timeLabel);
            timelineEvents.appendChild(eventWrapper);
        });

        // Generate time labels at bottom
        this.generateTimeLabels();
    }

    createTooltip(txn) {
        const tooltip = document.createElement('div');
        tooltip.className = 'timeline-tooltip';

        const riskLevel = this.getRiskLevel(txn.riskScore);
        const rows = [
            { label: 'Amount', value: `₹${txn.amount.toLocaleString()}` },
            { label: 'Risk', value: `${txn.riskScore}%` },
            { label: 'Method', value: txn.paymentMethod }
        ];

        tooltip.innerHTML = rows
            .map(row => `
                <div class="tooltip-row">
                    <span class="tooltip-label">${row.label}</span>
                    <span class="tooltip-value">${row.value}</span>
                </div>
            `)
            .join('');

        return tooltip;
    }

    openDetailsPanel(txn) {
        this.selectedTransaction = txn;
        const panel = document.getElementById('timelineDetailsPanel');
        const overlay = document.getElementById('timelinePanelOverlay');

        if (!panel) return;

        // Populate panel content
        this.populateDetailsPanel(txn);

        // Show panel and overlay
        panel.classList.add('active');
        if (overlay) overlay.classList.add('active');
        document.body.style.overflow = 'hidden';

        // Highlight corresponding alert card
        this.highlightAlertCard(txn.id);
    }

    highlightAlertCard(txnId) {
        // Remove previous highlights
        document.querySelectorAll('.alert-card').forEach(card => {
            card.style.opacity = '0.7';
            card.style.boxShadow = 'none';
        });

        // Highlight matching card
        const matchingCard = document.querySelector(`[data-txn-id="${txnId}"]`);
        if (matchingCard) {
            matchingCard.style.opacity = '1';
            matchingCard.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.5), 0 8px 20px rgba(0, 0, 0, 0.15)';
            
            // Scroll into view
            const container = matchingCard.closest('.action-items');
            if (container) {
                const scrollHeight = matchingCard.offsetHeight;
                const containerScroll = container.scrollTop;
                const containerHeight = container.clientHeight;
                const elementOffset = matchingCard.offsetTop - container.offsetTop;

                if (elementOffset < containerScroll) {
                    container.scrollTop = elementOffset - 10;
                } else if (elementOffset + scrollHeight > containerScroll + containerHeight) {
                    container.scrollTop = elementOffset + scrollHeight - containerHeight + 10;
                }
            }
        }
    }

    populateDetailsPanel(txn) {
        // Transaction Info
        document.getElementById('panelTxnId').textContent = txn.id;
        document.getElementById('panelAmount').textContent = `₹${txn.amount.toLocaleString()}`;
        document.getElementById('panelTime').textContent = this.formatDateTime(txn.timestamp);
        document.getElementById('panelPaymentMethod').textContent = txn.paymentMethod;

        // Risk Assessment
        const riskLevel = this.getRiskLevel(txn.riskScore);
        document.getElementById('panelRiskScore').textContent = `${txn.riskScore}% - ${riskLevel}`;
        document.getElementById('panelFraudType').textContent = this.formatFraudType(txn.fraudType);
        document.getElementById('panelFraudType').className = `badge-inline badge-${txn.severity}`;

        // User Information
        document.getElementById('panelAccountNumber').textContent = txn.accountNumber;
        document.getElementById('panelUserStatus').textContent = txn.userStatus;
        document.getElementById('panelAccountAge').textContent = txn.accountAge;

        // Location
        document.getElementById('panelCity').textContent = txn.location;
        document.getElementById('panelCountry').textContent = txn.country;

        // Device Information
        document.getElementById('panelDeviceType').textContent = txn.deviceType;
        document.getElementById('panelDeviceStatus').textContent = txn.deviceStatus;
        document.getElementById('panelIP').textContent = txn.ipAddress;

        // Pattern Insights
        const insightsContainer = document.getElementById('panelPatternInsights');
        if (insightsContainer) {
            insightsContainer.innerHTML = txn.patterns
                .map(pattern => `<div class="pattern-insight"><div class="pattern-text">💡 ${pattern}</div></div>`)
                .join('');
        }

        // Action Status
        document.getElementById('panelActionStatus').textContent = txn.actionTaken;
    }

    closeDetailsPanel() {
        const panel = document.getElementById('timelineDetailsPanel');
        const overlay = document.getElementById('timelinePanelOverlay');

        if (panel) panel.classList.remove('active');
        if (overlay) overlay.classList.remove('active');
        document.body.style.overflow = 'auto';
        
        // Remove alert card highlight
        document.querySelectorAll('.alert-card').forEach(card => {
            card.style.opacity = '1';
            card.style.boxShadow = '';
        });
        
        this.selectedTransaction = null;
    }

    generateTimeLabels() {
        const labelsContainer = document.getElementById('timelineLabels');
        if (!labelsContainer) return;

        labelsContainer.innerHTML = '';
        const labels = [];
        const now = new Date();

        // Generate labels for different intervals
        const intervals = [
            { mins: 0, label: 'Now' },
            { mins: 30, label: '30m ago' },
            { mins: 60, label: '1h ago' },
            { mins: 90, label: '1.5h ago' }
        ];

        intervals.forEach(interval => {
            const label = document.createElement('div');
            label.className = 'time-label';
            label.textContent = interval.label;
            labelsContainer.appendChild(label);
        });
    }

    setupTimelineInteractions() {
        const timelineViz = document.querySelector('.timeline-viz');
        if (timelineViz) {
            // Smooth scroll interaction
            timelineViz.addEventListener('wheel', (e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    e.preventDefault();
                    timelineViz.scrollLeft += e.deltaY;
                }
            });
        }
    }

    // ========== ALERT ACTION CENTER POPULATION ==========
    populateAlertActionCenter() {
        console.log('🔄 Populating Alert Action Center...');
        const immediateAlerts = this.getImmediateAlerts();
        const investigationAlerts = this.getInvestigationAlerts();
        const resolvedAlerts = this.getResolvedAlerts();

        console.log('📊 Alerts Found:', {
            immediate: immediateAlerts.length,
            investigation: investigationAlerts.length,
            resolved: resolvedAlerts.length
        });

        // Update counts
        const immCount = document.getElementById('immediateCount');
        const invCount = document.getElementById('investigationCount');
        const resCount = document.getElementById('resolvedCount');
        
        if (immCount) immCount.textContent = immediateAlerts.length;
        if (invCount) invCount.textContent = investigationAlerts.length;
        if (resCount) resCount.textContent = resolvedAlerts.length;

        // Populate action items
        this.populateAlertCategory('immediateActions', immediateAlerts, 'immediate');
        this.populateAlertCategory('investigationActions', investigationAlerts, 'investigation');
        this.populateAlertCategory('resolvedActions', resolvedAlerts, 'resolved');
        
        console.log('✅ Alert Action Center populated successfully');
    }

    getImmediateAlerts() {
        // Transactions with high risk score and not yet resolved
        return this.allTransactions.filter(txn => 
            txn.riskScore >= 70 || (txn.riskScore >= 60 && txn.actionTaken === 'Flagged')
        ).sort((a, b) => b.riskScore - a.riskScore);
    }

    getInvestigationAlerts() {
        // Transactions with medium risk or flagged for review
        return this.allTransactions.filter(txn => 
            (txn.riskScore >= 40 && txn.riskScore < 70) || txn.actionTaken === 'Under Review'
        ).sort((a, b) => b.riskScore - a.riskScore);
    }

    getResolvedAlerts() {
        // Transactions that have been approved, blocked, or actioned
        return this.allTransactions.filter(txn => 
            txn.actionTaken === 'Approved' || txn.actionTaken === 'Blocked' || (txn.riskScore < 40 && txn.actionTaken === 'Approved')
        ).sort((a, b) => b.timestamp - a.timestamp);
    }

    populateAlertCategory(elementId, alerts, category) {
        const container = document.getElementById(elementId);
        console.log(`🎨 Rendering ${category} alerts into #${elementId}:`, alerts.length, 'alerts');
        
        if (!container) {
            console.warn(`⚠️ Container #${elementId} not found in DOM`);
            return;
        }

        if (alerts.length === 0) {
            container.innerHTML = `<div class="action-item empty">No alerts in this category</div>`;
            return;
        }

        container.innerHTML = alerts.slice(0, 3).map(alert => this.createAlertCard(alert, category)).join('');

        // Add click handlers to connect with timeline
        container.querySelectorAll('.alert-card').forEach(card => {
            card.addEventListener('click', () => {
                const txnId = card.dataset.txnId;
                const txn = this.allTransactions.find(t => t.id === txnId);
                if (txn) this.openDetailsPanel(txn);
            });
        });
    }

    createAlertCard(txn, category) {
        const statusEmoji = {
            immediate: '🔴',
            investigation: '🟠',
            resolved: '🟢'
        }[category] || '⚪';

        const actionBadge = this.getActionBadge(txn.actionTaken);
        const riskLevel = this.getRiskLevel(txn.riskScore);

        return `
            <div class="alert-card" data-txn-id="${txn.id}" style="cursor: pointer; transition: all 0.3s ease;">
                <div class="alert-header">
                    <span class="alert-status-emoji">${statusEmoji}</span>
                    <span class="alert-id">${txn.id}</span>
                    <span class="alert-badge ${txn.severity}">${riskLevel} Risk</span>
                </div>
                <div class="alert-body">
                    <div class="alert-row">
                        <span class="alert-label">Type:</span>
                        <span class="alert-value">${this.formatFraudType(txn.fraudType)}</span>
                    </div>
                    <div class="alert-row">
                        <span class="alert-label">Amount:</span>
                        <span class="alert-value">₹${txn.amount.toLocaleString()}</span>
                    </div>
                    <div class="alert-row">
                        <span class="alert-label">Location:</span>
                        <span class="alert-value">${txn.location}</span>
                    </div>
                    <div class="alert-row">
                        <span class="alert-label">Risk Score:</span>
                        <span class="alert-value risk-score">${txn.riskScore}%</span>
                    </div>
                    <div class="alert-row">
                        <span class="alert-label">Status:</span>
                        <span class="alert-value ${actionBadge.className}">${actionBadge.text}</span>
                    </div>
                </div>
                <div class="alert-footer">
                    <span class="alert-time">${this.formatDateTime(txn.timestamp)}</span>
                    <span class="alert-click-hint">Click to view details →</span>
                </div>
            </div>
        `;
    }

    getActionBadge(action) {
        const badges = {
            'Approved': { text: '✓ Approved', className: 'action-approved' },
            'Blocked': { text: '✗ Blocked', className: 'action-blocked' },
            'Flagged': { text: '⚠ Flagged', className: 'action-flagged' },
            'Under Review': { text: '🔄 Reviewing', className: 'action-review' }
        };
        return badges[action] || { text: action, className: 'action-default' };
    }
    getSeverityIcon(severity) {
        const icons = {
            low: '🟡',
            medium: '🟠',
            high: '🔴'
        };
        return icons[severity] || '⚪';
    }

    getRiskLevel(score) {
        if (score >= 70) return 'High';
        if (score >= 40) return 'Medium';
        return 'Low';
    }

    formatFraudType(type) {
        const types = {
            unauthorized: 'Unauthorized Access',
            location: 'Suspicious Location',
            velocity: 'Velocity Fraud',
            spike: 'High-Value Spike'
        };
        return types[type] || type;
    }

    formatTime(date) {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    }

    formatDateTime(date) {
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    }
}

// ========== INITIALIZATION ==========
function initializeTimelineManager() {
    console.log('🚀 Initializing Fraud Timeline...');
    const timelineManager = new FraudTimelineManager();
    
    // Populate Alert Action Center with dynamic data
    console.log('📊 Populating alerts...');
    timelineManager.populateAlertActionCenter();
    
    // Expose to window for debugging
    window.fraudTimelineManager = timelineManager;
    
    console.log('✅ Fraud Timeline initialized successfully');
    console.log(`📊 Alert Summary:
        - Immediate: ${timelineManager.getImmediateAlerts().length}
        - Investigation: ${timelineManager.getInvestigationAlerts().length}
        - Resolved: ${timelineManager.getResolvedAlerts().length}`);
    
    return timelineManager;
}

// Check if document is already loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        console.log('📄 DOM Content Loaded - Initializing');
        initializeTimelineManager();
    });
} else {
    // Document already loaded (e.g., script loaded after HTML)
    console.log('📄 Document already loaded - Initializing immediately');
    setTimeout(initializeTimelineManager, 100);
}
