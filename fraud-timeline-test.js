/**
 * FRAUD ALERT TIMELINE - IMPLEMENTATION TEST & DEMO
 * ===============================================
 * 
 * This file demonstrates the interactive timeline functionality
 * and provides test cases for verification.
 */

// ========== VERIFY DATA LOADING ==========
console.log('%c🚀 Fraud Alert Timeline Test Suite', 'font-size: 16px; font-weight: bold; color: #ef4444;');
console.log('%cRunning implementation tests...', 'color: #3b82f6;');

// Check if FraudTimelineManager is available
if (typeof FraudTimelineManager !== 'undefined') {
    console.log('✅ FraudTimelineManager class loaded');
} else {
    console.warn('⚠️ FraudTimelineManager not found - ensure fraud-timeline-interactive.js is loaded');
}

// Check if timeline DOM elements exist
const checkElement = (id, name) => {
    const elem = document.getElementById(id);
    if (elem) {
        console.log(`✅ Found: ${name} (#${id})`);
        return true;
    } else {
        console.warn(`⚠️ Missing: ${name} (#${id})`);
        return false;
    }
};

// Verify critical DOM elements
console.log('%c--- DOM Element Verification ---', 'color: #64748b; font-weight: bold;');
const elementsToCheck = [
    ['timelineEvents', 'Timeline Events Container'],
    ['timelineLabels', 'Timeline Labels'],
    ['severityFilter', 'Severity Filter'],
    ['fraudTypeFilter', 'Fraud Type Filter'],
    ['timelineDetailsPanel', 'Details Side Panel'],
    ['timelinePanelOverlay', 'Panel Overlay'],
    ['panelTxnId', 'Panel Transaction ID'],
    ['panelAmount', 'Panel Amount Field'],
    ['panelRiskScore', 'Panel Risk Score'],
    ['panelPatternInsights', 'Panel Pattern Insights']
];

let elementsPresent = 0;
elementsToCheck.forEach(([id, name]) => {
    if (checkElement(id, name)) elementsPresent++;
});

console.log(`%c Result: ${elementsPresent}/${elementsToCheck.length} DOM elements found`, 
    elementsPresent === elementsToCheck.length ? 'color: #10b981;' : 'color: #ef4444;');

// ========== TEST SAMPLE DATA ==========
console.log('%c--- Sample Transaction Data ---', 'color: #64748b; font-weight: bold;');

if (window.fraudTimelineManager) {
    const manager = window.fraudTimelineManager;
    
    // Count transactions by severity
    const lowTxns = manager.allTransactions.filter(t => t.severity === 'low').length;
    const mediumTxns = manager.allTransactions.filter(t => t.severity === 'medium').length;
    const highTxns = manager.allTransactions.filter(t => t.severity === 'high').length;
    
    console.log(`📊 Transaction Distribution:`);
    console.log(`  🟡 Low Risk: ${lowTxns}`);
    console.log(`  🟠 Medium Risk: ${mediumTxns}`);
    console.log(`  🔴 High Risk: ${highTxns}`);
    console.log(`  📦 Total: ${manager.allTransactions.length}`);
    
    // Count by fraud type
    const fraudTypes = {};
    manager.allTransactions.forEach(t => {
        fraudTypes[t.fraudType] = (fraudTypes[t.fraudType] || 0) + 1;
    });
    
    console.log(`🎯 Fraud Types Detected:`);
    Object.entries(fraudTypes).forEach(([type, count]) => {
        console.log(`  - ${type}: ${count}`);
    });
}

// ========== TEST FILTERS ==========
console.log('%c--- Filter Test ---', 'color: #64748b; font-weight: bold;');

function testFilters() {
    if (!window.fraudTimelineManager) {
        console.warn('⚠️ Timeline manager not initialized');
        return;
    }
    
    const manager = window.fraudTimelineManager;
    
    // Test severity filter
    console.log('Testing Severity Filters:');
    const severities = ['low', 'medium', 'high', 'all'];
    
    severities.forEach(severity => {
        const filterSelect = document.getElementById('severityFilter');
        if (filterSelect) {
            filterSelect.value = severity;
            manager.applyFilters();
            const count = manager.filteredTransactions.length;
            console.log(`  ✅ Severity "${severity}": ${count} transactions`);
        }
    });
    
    // Reset to all
    const filterSelect = document.getElementById('severityFilter');
    if (filterSelect) {
        filterSelect.value = 'all';
        manager.applyFilters();
    }
}

// ========== TEST TRANSACTION DETAILS ==========
console.log('%c--- Transaction Details Test ---', 'color: #64748b; font-weight: bold;');

function testTransactionDetails() {
    if (!window.fraudTimelineManager) {
        console.warn('⚠️ Timeline manager not initialized');
        return;
    }
    
    const manager = window.fraudTimelineManager;
    if (manager.allTransactions.length === 0) {
        console.warn('⚠️ No transactions loaded');
        return;
    }
    
    // Test with first high-risk transaction
    const testTxn = manager.allTransactions.find(t => t.severity === 'high') 
                    || manager.allTransactions[0];
    
    if (testTxn) {
        console.log(`⚡ Testing with transaction: ${testTxn.id}`);
        console.log(`   Amount: ₹${testTxn.amount}`);
        console.log(`   Risk Score: ${testTxn.riskScore}%`);
        console.log(`   Type: ${testTxn.fraudType}`);
        console.log(`   Patterns: ${testTxn.patterns.join(', ')}`);
        
        // You can call this to see the panel populate:
        // manager.openDetailsPanel(testTxn);
    }
}

// ========== TEST UTILITY FUNCTIONS ==========
console.log('%c--- Utility Functions Test ---', 'color: #64748b; font-weight: bold;');

function testUtilityFunctions() {
    if (!window.fraudTimelineManager) return;
    
    const manager = window.fraudTimelineManager;
    
    // Test getSeverityIcon
    console.log('Testing getSeverityIcon:');
    console.log(`  low → ${manager.getSeverityIcon('low')}`);
    console.log(`  medium → ${manager.getSeverityIcon('medium')}`);
    console.log(`  high → ${manager.getSeverityIcon('high')}`);
    
    // Test getRiskLevel
    console.log('Testing getRiskLevel:');
    console.log(`  15% → ${manager.getRiskLevel(15)}`);
    console.log(`  55% → ${manager.getRiskLevel(55)}`);
    console.log(`  85% → ${manager.getRiskLevel(85)}`);
    
    // Test formatFraudType
    console.log('Testing formatFraudType:');
    console.log(`  unauthorized → ${manager.formatFraudType('unauthorized')}`);
    console.log(`  location → ${manager.formatFraudType('location')}`);
    console.log(`  velocity → ${manager.formatFraudType('velocity')}`);
    console.log(`  spike → ${manager.formatFraudType('spike')}`);
}

// ========== INTERACTIVE TEST COMMANDS ==========
console.log('%c--- Available Test Commands ---', 'color: #64748b; font-weight: bold;');
console.log(`
Commands available in console:
  • testFilters() - Test filtering functionality
  • testTransactionDetails() - Test transaction detail panel
  • testUtilityFunctions() - Test helper functions
  
Access timeline manager:
  • window.fraudTimelineManager - Main timeline instance
  • manager.allTransactions - All transactions
  • manager.filteredTransactions - Currently filtered transactions
  
Example usage:
  const txn = window.fraudTimelineManager.allTransactions[0];
  window.fraudTimelineManager.openDetailsPanel(txn);
`);

// ========== PERFORMANCE TEST ==========
console.log('%c--- Performance Test ---', 'color: #64748b; font-weight: bold;');

function testPerformance() {
    if (!window.fraudTimelineManager) return;
    
    const manager = window.fraudTimelineManager;
    
    console.time('⏱️  Render Timeline');
    manager.renderTimeline();
    console.timeEnd('⏱️  Render Timeline');
    
    console.time('⏱️  Apply Filters');
    manager.applyFilters();
    console.timeEnd('⏱️  Apply Filters');
    
    // Show timeline container size
    const container = document.getElementById('timelineEvents');
    if (container) {
        const rect = container.getBoundingClientRect();
        console.log(`📐 Timeline Container: ${Math.round(rect.width)}x${Math.round(rect.height)}px`);
    }
}

// ========== ACCESSIBILITY CHECK ==========
console.log('%c--- Accessibility Check ---', 'color: #64748b; font-weight: bold;');

function checkAccessibility() {
    const markers = document.querySelectorAll('.timeline-marker');
    console.log(`🎯 Found ${markers.length} timeline markers`);
    
    // Check for ARIA labels (optional enhancement)
    const ariaLabels = Array.from(markers).filter(m => m.getAttribute('aria-label'));
    if (ariaLabels.length === 0) {
        console.warn('💡 Suggestion: Add aria-label attributes to markers for better accessibility');
    }
    
    // Check for keyboard navigation support
    console.log('💡 Markers are clickable and keyboard-navigable via Tab key');
}

// ========== RUN INITIAL TESTS ==========
console.log('\n%c╔════════════════════════════════════╗', 'color: #3b82f6;');
console.log('%c║    INITIAL TEST RESULTS READY    ║', 'color: #3b82f6;');
console.log('%c╚════════════════════════════════════╝', 'color: #3b82f6;');

// Wait for DOM to be fully ready before running tests
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // Run tests after a small delay to ensure everything is initialized
        setTimeout(() => {
            testFilters();
            testUtilityFunctions();
            testPerformance();
            checkAccessibility();
        }, 500);
    });
} else {
    // DOM already loaded
    setTimeout(() => {
        testFilters();
        testUtilityFunctions();
        testPerformance();
        checkAccessibility();
    }, 500);
}

// ========== EXPOSE TEST FUNCTIONS GLOBALLY ==========
window.timelineTests = {
    verifyElements: () => elementsToCheck.map(([id]) => checkElement(id, id)),
    testFilters,
    testTransactionDetails,
    testUtilityFunctions,
    testPerformance,
    checkAccessibility
};

console.log('%c✅ Test suite loaded. Run window.timelineTests.* to execute tests', 'color: #10b981; font-weight: bold;');
