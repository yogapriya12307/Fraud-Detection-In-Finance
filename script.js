// Global utility functions
function showToast(message, type = 'error') {
    const toast = document.getElementById('alertToast');
    if (toast) {
        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.classList.remove('hidden');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }
}

function showLoader() {
    const loader = document.getElementById('loaderOverlay');
    if (loader) {
        loader.classList.remove('hidden');
    }
}

function hideLoader() {
    const loader = document.getElementById('loaderOverlay');
    if (loader) {
        loader.classList.add('hidden');
    }
}

// Navigation active state
document.addEventListener('DOMContentLoaded', function() {
    // Add any global initialization here
    console.log('Smart Fraud Detection System loaded');
});