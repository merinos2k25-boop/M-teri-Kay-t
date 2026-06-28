// app.js - Main Application Logic
import { 
    initDB, 
    addCustomer, 
    getAllCustomers, 
    updateCustomer, 
    deleteCustomer 
} from './db.js';

// Application state
let customers = [];
let editModalInstance = null;

// DOM Elements
const loginContainer = document.getElementById('login-container');
const appContainer = document.getElementById('app-container');
const loginForm = document.getElementById('login-form');
const loginUsernameInput = document.getElementById('login-username');
const loginPasswordInput = document.getElementById('login-password');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');

const customerForm = document.getElementById('customer-form');
const editCustomerForm = document.getElementById('edit-customer-form');
const searchInput = document.getElementById('search-input');
const customersListBody = document.getElementById('customers-list-body');
const tableEmptyState = document.getElementById('table-empty-state');
const registrationDateInput = document.getElementById('registrationDate');

// Summary Card Elements
const summaryTotalDebtTRY = document.getElementById('summary-total-debt-try');
const summaryTotalDebtUSD = document.getElementById('summary-total-debt-usd');
const summaryTotalDebtEUR = document.getElementById('summary-total-debt-eur');

const summaryTotalCreditTRY = document.getElementById('summary-total-credit-try');
const summaryTotalCreditUSD = document.getElementById('summary-total-credit-usd');
const summaryTotalCreditEUR = document.getElementById('summary-total-credit-eur');

const summaryNetBalanceTRY = document.getElementById('summary-net-balance-try');
const summaryNetBalanceUSD = document.getElementById('summary-net-balance-usd');
const summaryNetBalanceEUR = document.getElementById('summary-net-balance-eur');

const netTryItem = document.getElementById('net-try-item');
const netUsdItem = document.getElementById('net-usd-item');
const netEurItem = document.getElementById('net-eur-item');

const summaryBalanceCard = document.getElementById('summary-balance-card');
const balanceIcon = document.getElementById('balance-icon');

// Modal Elements
const editModal = document.getElementById('edit-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalCancelBtn = document.getElementById('modal-cancel-btn');

// Initialize application on load
document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication state
    if (sessionStorage.getItem('isLoggedIn') === 'true') {
        showDashboard();
    } else {
        showLogin();
    }

    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    registrationDateInput.value = today;

    // Bind currency formatting to input fields
    setupCurrencyFormatting(document.getElementById('debtAmount'));
    setupCurrencyFormatting(document.getElementById('creditAmount'));
    setupCurrencyFormatting(document.getElementById('edit-debtAmount'));
    setupCurrencyFormatting(document.getElementById('edit-creditAmount'));

    // Start Live Clock
    startClock();

    // Event Listeners for Forms & Search
    customerForm.addEventListener('submit', handleAddCustomer);
    editCustomerForm.addEventListener('submit', handleUpdateCustomer);
    searchInput.addEventListener('input', handleSearch);
    
    // Auth Form submissions
    loginForm.addEventListener('submit', handleLoginSubmit);
    logoutBtn.addEventListener('click', handleLogout);

    // Modal events
    modalCloseBtn.addEventListener('click', hideEditModal);
    modalCancelBtn.addEventListener('click', hideEditModal);
    
    // Close modal on click outside content
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) hideEditModal();
    });
});

/**
 * Show the main application dashboard and initialize data
 */
async function showDashboard() {
    loginContainer.style.display = 'none';
    appContainer.style.display = 'block';
    
    try {
        await initDB();
        await refreshData();
    } catch (err) {
        console.error("Veri tabanı yüklenirken hata oluştu:", err);
    }
}

/**
 * Show the login overlay screen and hide dashboard
 */
function showLogin() {
    appContainer.style.display = 'none';
    loginContainer.style.display = 'flex';
    loginForm.reset();
    loginError.style.display = 'none';
}

/**
 * Handles the login validation (Hakan / 7777)
 */
function handleLoginSubmit(e) {
    e.preventDefault();
    const username = loginUsernameInput.value.trim();
    const password = loginPasswordInput.value.trim();

    if (username === 'Hakan' && password === '7777') {
        sessionStorage.setItem('isLoggedIn', 'true');
        showDashboard();
    } else {
        loginError.style.display = 'flex';
        loginPasswordInput.value = '';
        loginPasswordInput.focus();
    }
}

/**
 * Handles secure logout action
 */
function handleLogout() {
    if (confirm("Güvenli çıkış yapmak istiyor musunuz?")) {
        sessionStorage.removeItem('isLoggedIn');
        showLogin();
    }
}

/**
 * Clock updater
 */
function startClock() {
    const dateEl = document.getElementById('current-date');
    const timeEl = document.getElementById('current-time');

    const update = () => {
        const now = new Date();
        
        // Format Turkish date
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = now.toLocaleDateString('tr-TR', options);
        
        // Format time
        timeEl.textContent = now.toLocaleTimeString('tr-TR');
    };

    update();
    setInterval(update, 1000);
}

/**
 * Fetch data from DB and refresh interface
 */
async function refreshData() {
    customers = await getAllCustomers();
    renderCustomers(customers);
    updateSummaryWidgets(customers);
}

/**
 * Update financial summary widgets
 */
function updateSummaryWidgets(customerList) {
    let totalDebtTRY = 0, totalDebtUSD = 0, totalDebtEUR = 0;
    let totalCreditTRY = 0, totalCreditUSD = 0, totalCreditEUR = 0;

    customerList.forEach(c => {
        const currency = c.currency || 'TRY';
        const debt = parseFloat(c.debtAmount) || 0;
        const credit = parseFloat(c.creditAmount) || 0;

        if (currency === 'TRY') {
            totalDebtTRY += debt;
            totalCreditTRY += credit;
        } else if (currency === 'USD') {
            totalDebtUSD += debt;
            totalCreditUSD += credit;
        } else if (currency === 'EUR') {
            totalDebtEUR += debt;
            totalCreditEUR += credit;
        }
    });

    // Format display helper (numbers only, since symbols are static in the HTML layout)
    const formatNumberOnly = (val) => {
        return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
    };

    summaryTotalDebtTRY.textContent = formatNumberOnly(totalDebtTRY);
    summaryTotalDebtUSD.textContent = formatNumberOnly(totalDebtUSD);
    summaryTotalDebtEUR.textContent = formatNumberOnly(totalDebtEUR);

    summaryTotalCreditTRY.textContent = formatNumberOnly(totalCreditTRY);
    summaryTotalCreditUSD.textContent = formatNumberOnly(totalCreditUSD);
    summaryTotalCreditEUR.textContent = formatNumberOnly(totalCreditEUR);

    // Calculate Nets (Debt - Credit)
    const netTRY = totalDebtTRY - totalCreditTRY;
    const netUSD = totalDebtUSD - totalCreditUSD;
    const netEUR = totalDebtEUR - totalCreditEUR;

    summaryNetBalanceTRY.textContent = formatNumberOnly(Math.abs(netTRY));
    summaryNetBalanceUSD.textContent = formatNumberOnly(Math.abs(netUSD));
    summaryNetBalanceEUR.textContent = formatNumberOnly(Math.abs(netEUR));

    // Update styling for net balance items
    const updateNetItemStyle = (el, val) => {
        el.className = 'val-item';
        if (val > 0) {
            el.classList.add('positive'); // Receivable
        } else if (val < 0) {
            el.classList.add('negative'); // Payable
        } else {
            el.classList.add('neutral'); // Balanced
        }
    };

    updateNetItemStyle(netTryItem, netTRY);
    updateNetItemStyle(netUsdItem, netUSD);
    updateNetItemStyle(netEurItem, netEUR);

    // Update main card state (uses TRY as general indicator, or positive if any is positive)
    summaryBalanceCard.className = 'summary-card balance';
    if (netTRY > 0 || netUSD > 0 || netEUR > 0) {
        summaryBalanceCard.classList.add('positive');
        summaryBalanceCard.querySelector('span').textContent = 'Net Cari Durum (Alacaklıyız)';
        balanceIcon.className = 'bi bi-arrow-up-right-circle-fill';
    } else if (netTRY < 0 || netUSD < 0 || netEUR < 0) {
        summaryBalanceCard.classList.add('negative');
        summaryBalanceCard.querySelector('span').textContent = 'Net Cari Durum (Borçluyuz)';
        balanceIcon.className = 'bi bi-arrow-down-left-circle-fill';
    } else {
        summaryBalanceCard.classList.add('neutral');
        summaryBalanceCard.querySelector('span').textContent = 'Net Cari Durum (Dengede)';
        balanceIcon.className = 'bi bi-check-circle-fill';
    }
}

/**
 * Format helper for currency
 */
function formatCurrency(val, currency = 'TRY') {
    const localeMap = {
        'TRY': { locale: 'tr-TR', currency: 'TRY' },
        'USD': { locale: 'en-US', currency: 'USD' },
        'EUR': { locale: 'de-DE', currency: 'EUR' }
    };
    const cfg = localeMap[currency] || localeMap['TRY'];
    return new Intl.NumberFormat(cfg.locale, { style: 'currency', currency: cfg.currency }).format(val);
}

/**
 * Render customer list inside the table
 */
function renderCustomers(listToRender) {
    customersListBody.innerHTML = '';

    if (listToRender.length === 0) {
        tableEmptyState.style.display = 'block';
        return;
    }

    tableEmptyState.style.display = 'none';

    listToRender.forEach(cust => {
        const row = document.createElement('tr');
        row.id = `row-${cust.id}`;
        
        row.innerHTML = `
            <td><span class="badge badge-id">${escapeHtml(cust.companyRegNo)}</span></td>
            <td>
                <div style="font-weight: 600;">${escapeHtml(cust.nameSurname)}</div>
                ${cust.description ? `<div style="font-size: 0.78rem; color: var(--text-secondary); margin-top: 4px; font-style: italic; max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(cust.description)}"><i class="bi bi-chat-left-text text-muted"></i> ${escapeHtml(cust.description)}</div>` : ''}
            </td>
            <td>
                <div>${escapeHtml(cust.companyName)}</div>
            </td>
            <td>
                <div class="cell-phone" title="Şirket Tel"><i class="bi bi-telephone text-muted"></i> ${escapeHtml(cust.companyPhone)}</div>
                <div class="cell-phone" title="Müşteri Cep"><i class="bi bi-phone text-muted"></i> ${escapeHtml(cust.customerPhone)}</div>
            </td>
            <td class="cell-debt">${formatCurrency(cust.debtAmount, cust.currency)}</td>
            <td class="cell-credit">${formatCurrency(cust.creditAmount, cust.currency)}</td>
            <td class="cell-date">${formatDate(cust.registrationDate)}</td>
            <td>
                <div class="cell-actions">
                    <button class="btn btn-secondary btn-sm edit-btn" data-id="${cust.id}" title="Düzenle">
                        <i class="bi bi-pencil-fill"></i>
                    </button>
                    <button class="btn btn-danger-outline btn-sm delete-btn" data-id="${cust.id}" title="Sil">
                        <i class="bi bi-trash-fill"></i>
                    </button>
                </div>
            </td>
        `;

        // Bind delete action
        row.querySelector('.delete-btn').addEventListener('click', () => handleDelete(cust.id));
        // Bind edit action
        row.querySelector('.edit-btn').addEventListener('click', () => showEditModal(cust));

        customersListBody.appendChild(row);
    });
}

/**
 * Handle new customer registration
 */
async function handleAddCustomer(e) {
    e.preventDefault();

    if (!customerForm.checkValidity()) {
        customerForm.reportValidity();
        return;
    }

    const newCustomer = {
        companyRegNo: document.getElementById('companyRegNo').value.trim(),
        nameSurname: document.getElementById('nameSurname').value.trim(),
        companyName: document.getElementById('companyName').value.trim(),
        companyPhone: document.getElementById('companyPhone').value.trim(),
        customerPhone: document.getElementById('customerPhone').value.trim(),
        debtAmount: parseFormattedAmount(document.getElementById('debtAmount').value),
        creditAmount: parseFormattedAmount(document.getElementById('creditAmount').value),
        currency: document.getElementById('currency').value,
        registrationDate: document.getElementById('registrationDate').value,
        description: document.getElementById('description').value.trim()
    };

    try {
        await addCustomer(newCustomer);
        
        // Reset form
        customerForm.reset();
        // Reset date to today
        registrationDateInput.value = new Date().toISOString().split('T')[0];
        
        // Refresh interface
        await refreshData();
    } catch (err) {
        console.error("Müşteri eklenirken hata oluştu:", err);
        alert("Müşteri kaydedilemedi. Hata: " + err.message);
    }
}

/**
 * Handle updating existing customer details
 */
async function handleUpdateCustomer(e) {
    e.preventDefault();

    if (!editCustomerForm.checkValidity()) {
        editCustomerForm.reportValidity();
        return;
    }

    const updatedCustomer = {
        id: parseInt(document.getElementById('edit-id').value, 10),
        companyRegNo: document.getElementById('edit-companyRegNo').value.trim(),
        nameSurname: document.getElementById('edit-nameSurname').value.trim(),
        companyName: document.getElementById('edit-companyName').value.trim(),
        companyPhone: document.getElementById('edit-companyPhone').value.trim(),
        customerPhone: document.getElementById('edit-customerPhone').value.trim(),
        debtAmount: parseFormattedAmount(document.getElementById('edit-debtAmount').value),
        creditAmount: parseFormattedAmount(document.getElementById('edit-creditAmount').value),
        currency: document.getElementById('edit-currency').value,
        registrationDate: document.getElementById('edit-registrationDate').value,
        description: document.getElementById('edit-description').value.trim()
    };

    try {
        await updateCustomer(updatedCustomer);
        hideEditModal();
        await refreshData();
    } catch (err) {
        console.error("Müşteri güncellenirken hata oluştu:", err);
        alert("Müşteri bilgileri güncellenemedi. Hata: " + err.message);
    }
}

/**
 * Handle delete customer request
 */
async function handleDelete(id) {
    if (confirm("Bu müşteriyi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.")) {
        try {
            await deleteCustomer(id);
            await refreshData();
        } catch (err) {
            console.error("Müşteri silinirken hata oluştu:", err);
            alert("Müşteri silinemedi. Hata: " + err.message);
        }
    }
}

/**
 * Handle search queries
 */
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    
    if (!query) {
        renderCustomers(customers);
        return;
    }

    const filtered = customers.filter(c => {
        return (
            (c.nameSurname && c.nameSurname.toLowerCase().includes(query)) ||
            (c.companyName && c.companyName.toLowerCase().includes(query)) ||
            (c.companyRegNo && c.companyRegNo.toLowerCase().includes(query)) ||
            (c.description && c.description.toLowerCase().includes(query))
        );
    });

    renderCustomers(filtered);
}

/**
 * Modal visibility controls
 */
function showEditModal(cust) {
    document.getElementById('edit-id').value = cust.id;
    document.getElementById('edit-companyRegNo').value = cust.companyRegNo;
    document.getElementById('edit-nameSurname').value = cust.nameSurname;
    document.getElementById('edit-companyName').value = cust.companyName;
    document.getElementById('edit-companyPhone').value = cust.companyPhone;
    document.getElementById('edit-customerPhone').value = cust.customerPhone;
    // Format numeric values to text with dot separator for editing
    document.getElementById('edit-debtAmount').value = formatNumberToInputVal(cust.debtAmount);
    document.getElementById('edit-creditAmount').value = formatNumberToInputVal(cust.creditAmount);
    document.getElementById('edit-currency').value = cust.currency || 'TRY';
    document.getElementById('edit-registrationDate').value = cust.registrationDate;
    document.getElementById('edit-description').value = cust.description || '';

    editModal.classList.add('active');
    editModal.setAttribute('aria-hidden', 'false');
}

function hideEditModal() {
    editModal.classList.remove('active');
    editModal.setAttribute('aria-hidden', 'true');
    editCustomerForm.reset();
}

/**
 * Helpers for visual cleanliness
 */
function escapeHtml(str) {
    if (!str) return '';
    return str.toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    try {
        const parts = dateStr.split('-');
        if (parts.length === 3) {
            return `${parts[2]}.${parts[1]}.${parts[0]}`; // Convert yyyy-mm-dd to dd.mm.yyyy
        }
        return dateStr;
    } catch (e) {
        return dateStr;
    }
}

/**
 * Attaches a dynamic dot thousands separator mask to text inputs.
 * Allows digits and a single comma for decimals (Turkish format).
 */
function setupCurrencyFormatting(inputEl) {
    if (!inputEl) return;

    inputEl.addEventListener('input', (e) => {
        let cursorPosition = inputEl.selectionStart;
        let originalLen = inputEl.value.length;
        
        // Clean characters except numbers and comma
        let cleanVal = inputEl.value.replace(/[^0-9,]/g, '');
        
        // Split integer and decimal parts (max 1 comma)
        const parts = cleanVal.split(',');
        let integerPart = parts[0];
        let decimalPart = parts.length > 1 ? parts[1].substring(0, 2) : null;
        
        // Add thousands separator dots to the integer part
        let formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        
        let finalVal = formattedInteger;
        if (decimalPart !== null) {
            finalVal += ',' + decimalPart;
        }
        
        inputEl.value = finalVal;
        
        // Adjust cursor position
        let newLen = finalVal.length;
        cursorPosition = cursorPosition + (newLen - originalLen);
        inputEl.setSelectionRange(cursorPosition, cursorPosition);
    });
}

/**
 * Parses Turkish formatted currency string ("1.250,50") back to a standard JavaScript float.
 */
function parseFormattedAmount(val) {
    if (!val) return 0;
    // Strip dots, replace comma with dot
    const cleaned = val.toString().replace(/\./g, '').replace(/,/g, '.');
    return parseFloat(cleaned) || 0;
}

/**
 * Formats a raw number to the Turkish text input format ("1.250,50") for editing.
 */
function formatNumberToInputVal(num) {
    if (num === undefined || num === null) return "0";
    return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(num);
}
