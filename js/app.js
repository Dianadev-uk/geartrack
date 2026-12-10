
/**
 * Application entry point for rendering equipment and loan data.
 * @module app
 */

import { dataService } from './dataService.js';

window.addEventListener('DOMContentLoaded', start);

/**
 * Render the equipment and loans.
 */
function start() {
    renderEquipmentList();
    renderActiveLoans();
}

/**
 * Load equipment through dataService and render it safely.
 */
async function renderEquipmentList() {
    const container = document.getElementById('equipment-list');
    const items = await dataService.getEquipment();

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
        container.append(card);
    });
}

/**
 * Load loan records and their equipment names, then render safely.
 * Active-only filtering will be added as part of GT-104.
 */
async function renderActiveLoans() {
    const container = document.getElementById('active-loans-list');
    const loans = await dataService.getLoans();
    const equipment = await dataService.getEquipment();

    container.replaceChildren();

    if (loans.length === 0) {
        const message = document.createElement('p');
        message.textContent = 'No active loans.';
        container.append(message);
        return;
    }

    loans.forEach(loan => {
        const item = equipment.find(e => e.id === loan.equipmentId);

        const card = document.createElement('div');
        card.classList.add('loan-card');
        card.dataset.loanId = loan.id;

        const heading = document.createElement('h4');
        heading.textContent = item ? item.name : 'Unknown Equipment';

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
        card.append(heading, borrower, dueDate);
        container.append(card);
    });
}
