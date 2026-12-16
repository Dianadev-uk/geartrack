
/**
 * Application entry point for rendering equipment and loan data.
 * @module app
 */

import { dataService } from './dataService.js';

const categoryFilter = document.getElementById('equipment-category');
const equipmentSearch = document.getElementById('equipment-search');
const checkoutDialog = document.getElementById('checkout-dialog');
const checkoutForm = document.getElementById('checkout-form');
const checkoutError = document.getElementById('checkout-error');
const cancelCheckout = document.getElementById('checkout-cancel');
const submitCheckout = checkoutForm.querySelector('button[type="submit"]');
let equipmentItems = [];
let searchTimer;
let checkoutItem;

window.addEventListener('DOMContentLoaded', start);

/**
 * Render the equipment and loans.
 */
function start() {
    categoryFilter.addEventListener('change', renderEquipmentList);
    equipmentSearch.addEventListener('input', scheduleEquipmentSearch);
    checkoutForm.addEventListener('submit', saveCheckout);
    cancelCheckout.addEventListener('click', () => checkoutDialog.close());
    checkoutDialog.addEventListener('cancel', event => {
        if (submitCheckout.disabled) {
            event.preventDefault();
        }
    });
    refreshEquipmentList();
    renderActiveLoans();
}

function openCheckout(item) {
    checkoutItem = item;
    checkoutForm.reset();
    checkoutError.textContent = '';
    document.getElementById('checkout-equipment').textContent = item.name;
    checkoutDialog.showModal();
}

async function saveCheckout(event) {
    event.preventDefault();
    if (submitCheckout.disabled) {
        return;
    }

    const fields = new FormData(checkoutForm);
    const borrowerName = fields.get('borrowerName').trim();
    if (!borrowerName) {
        checkoutError.textContent = 'Enter the borrower’s name.';
        document.getElementById('borrower-name').focus();
        return;
    }

    checkoutError.textContent = '';
    submitCheckout.disabled = true;
    cancelCheckout.disabled = true;

    try {
        await dataService.saveLoan({
            equipmentId: checkoutItem.id,
            borrowerName,
            borrowerEmail: fields.get('borrowerEmail'),
            dueDate: fields.get('dueDate')
        });
    } catch {
        checkoutError.textContent = 'Checkout could not be saved. Check that the equipment is still available and try again.';
        return;
    } finally {
        submitCheckout.disabled = false;
        cancelCheckout.disabled = false;
    }

    checkoutDialog.close();
    await Promise.all([refreshEquipmentList(), renderActiveLoans()]);
    document.getElementById('equipment-heading').focus({ preventScroll: true });
}

async function markReturned(loanId, button) {
    const errorMessage = document.getElementById('return-error');
    errorMessage.textContent = '';
    button.disabled = true;

    try {
        await dataService.returnLoan(loanId);
    } catch {
        errorMessage.textContent = 'The return could not be saved. Refresh the page or try again.';
        button.disabled = false;
        button.focus();
        return;
    }

    await Promise.all([refreshEquipmentList(), renderActiveLoans()]);
    document.getElementById('active-loans-heading').focus();
}

/**
 * Reload inventory and rebuild the category options from all equipment.
 */
async function refreshEquipmentList() {
    equipmentItems = await dataService.getEquipment();
    const selectedCategory = categoryFilter.value;
    const categories = new Set(equipmentItems.map(item => item.category).filter(Boolean));
    const allOption = categoryFilter.options[0];
    categoryFilter.replaceChildren(allOption);

    for (const category of [...categories].sort((a, b) => a.localeCompare(b))) {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        categoryFilter.append(option);
    }

    categoryFilter.value = categories.has(selectedCategory) ? selectedCategory : '';
    renderEquipmentList();
}

/**
 * Wait for a pause in typing before applying the latest query.
 */
function scheduleEquipmentSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderEquipmentList, 275);
}

/**
 * Render equipment matching both the selected category and the search query.
 */
function renderEquipmentList() {
    clearTimeout(searchTimer);
    const container = document.getElementById('equipment-list');
    const searchStatus = document.getElementById('equipment-search-status');
    const category = categoryFilter.value;
    const query = equipmentSearch.value.trim().toLowerCase();
    const items = equipmentItems.filter(item => {
        const matchesCategory = !category || item.category === category;
        const matchesQuery = !query ||
            item.name.toLowerCase().includes(query) ||
            item.id.toLowerCase().includes(query);
        return matchesCategory && matchesQuery;
    });

    const message = items.length === 0
        ? 'No equipment matching your search.'
        : '';
    if (searchStatus.textContent !== message) {
        searchStatus.textContent = message;
    }

    // Remove old cards before rebuilding the list.
    container.replaceChildren();

    items.forEach(item => {
        const card = document.createElement('li');
        card.classList.add('equipment-card');

        // Only use recognised values for status styling.
        if (item.status === 'available' || item.status === 'loaned') {
            card.classList.add(`status-${item.status}`);
        }

        const heading = document.createElement('h3');
        heading.textContent = item.name;

        const category = document.createElement('span');
        category.classList.add('badge');
        category.textContent = item.category;

        const status = document.createElement('p');
        const statusValue = document.createElement('strong');
        statusValue.textContent = item.status;
        status.append('Status: ', statusValue);

        card.append(heading, category, status);
        if (item.status === 'available') {
            const checkoutButton = document.createElement('button');
            checkoutButton.classList.add('btn', 'checkout-button');
            checkoutButton.type = 'button';
            checkoutButton.textContent = 'Checkout';
            checkoutButton.setAttribute('aria-label', `Checkout ${item.name}`);
            checkoutButton.addEventListener('click', () => openCheckout(item));
            card.append(checkoutButton);
        }
        container.append(card);
    });
}

/**
 * Render active loan records and their equipment names safely.
 */
async function renderActiveLoans() {
    const container = document.getElementById('active-loans-list');
    const loans = (await dataService.getLoans()).filter(loan => loan.status === 'active');
    const equipment = await dataService.getEquipment();
    const summary = document.getElementById('overdue-summary');
    const now = new Date();
    const year = String(now.getFullYear()).padStart(4, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const today = `${year}-${month}-${day}`;
    let overdueCount = 0;

    container.replaceChildren();

    loans.forEach(loan => {
        const item = equipment.find(e => e.id === loan.equipmentId);

        const card = document.createElement('div');
        card.classList.add('loan-card');
        card.dataset.loanId = loan.id;

        const heading = document.createElement('h3');
        heading.textContent = item ? item.name : 'Unknown Equipment';
        card.append(heading);

        // Date inputs store zero-padded calendar dates, which sort chronologically.
        if (/^\d{4}-\d{2}-\d{2}$/.test(loan.dueDate) && loan.dueDate < today) {
            overdueCount += 1;
            card.classList.add('overdue');
            const overdueLabel = document.createElement('p');
            overdueLabel.classList.add('overdue-label');
            overdueLabel.textContent = 'Overdue';
            card.append(overdueLabel);
        }

        const borrower = document.createElement('p');
        const borrowerLabel = document.createElement('strong');
        borrowerLabel.textContent = 'Borrower:';

        const borrowerDetails = document.createElement('span');
        borrowerDetails.textContent =
            ` ${loan.borrowerName} (${loan.borrowerEmail})`;

        borrower.append(borrowerLabel, borrowerDetails);

        const dueDate = document.createElement('p');
        const dueDateLabel = document.createElement('strong');
        dueDateLabel.textContent = 'Due Date:';

        const dueDateValue = document.createElement('span');
        dueDateValue.textContent = ` ${loan.dueDate}`;

        dueDate.append(dueDateLabel, dueDateValue);

        const returnButton = document.createElement('button');
        returnButton.classList.add('btn', 'return-button');
        returnButton.type = 'button';
        returnButton.textContent = 'Mark Returned';
        returnButton.setAttribute('aria-label', `Mark Returned: ${heading.textContent}`);
        returnButton.addEventListener('click', () => markReturned(loan.id, returnButton));

        card.append(borrower, dueDate, returnButton);
        container.append(card);
    });

    const loanLabel = overdueCount === 1 ? 'Loan' : 'Loans';
    const summaryText = `${overdueCount} Overdue ${loanLabel}`;
    if (summary.textContent !== summaryText) {
        summary.textContent = summaryText;
    }

    if (loans.length === 0) {
        const message = document.createElement('p');
        message.textContent = 'No active loans.';
        container.append(message);
    }
}
