
/**
 * Storage keys used in localStorage for this application.
 * @readonly
 * @enum {string}
 */
const STORAGE_KEYS = {
    STATE: 'geartrack_state',
    EQUIPMENT: 'geartrack_equipment',
    LOANS: 'geartrack_loans'
};

/**
 * @typedef {Object} Equipment
 * @property {string} id - Unique equipment identifier.
 * @property {string} name - Human-readable equipment name.
 * @property {string} category - The equipment category, such as Cameras or Laptops.
 * @property {'available'|'loaned'} status - Current availability of the equipment.
 */

/**
 * @typedef {Object} Loan
 * @property {string} id - Unique loan identifier.
 * @property {string} equipmentId - The ID of the equipment being loaned.
 * @property {string} borrowerName - Name of the person borrowing the equipment.
 * @property {string} borrowerEmail - Email address of the borrower.
 * @property {string} dueDate - Due date for returning the equipment.
 * @property {'active'|'returned'} status - Current status of the loan.
 */

/**
 * @typedef {Object} NewLoanData
 * @property {string} equipmentId - The ID of the equipment being loaned.
 * @property {string} borrowerName - Name of the person borrowing the equipment.
 * @property {string} borrowerEmail - Email address of the borrower.
 * @property {string} dueDate - Due date for returning the equipment.
 */

/**
 * The initial equipment list used when localStorage is empty.
 * @type {Equipment[]}
 */
const initialEquipment = [
    { id: 'EQ-101', name: 'Canon EOS R6', category: 'Cameras', status: 'available' },
    { id: 'EQ-102', name: 'Sony FX3', category: 'Cameras', status: 'loaned' },
    { id: 'EQ-103', name: 'Manfrotto Tripod', category: 'Accessories', status: 'available' },
    { id: 'EQ-104', name: 'MacBook Pro 16"', category: 'Laptops', status: 'available' }
];

/**
 * The initial loan list used when localStorage is empty.
 * @type {Loan[]}
 */
const initialLoans = [
    {
        id: 'LN-501',
        equipmentId: 'EQ-102',
        borrowerName: 'Alex Root',
        borrowerEmail: 'alexroot@college.ac.uk',
        dueDate: '2026-08-15',
        status: 'active'
    }
];

/**
 * Seed localStorage with default equipment and loans if none exist yet.
 * This ensures the app has initial data to display on first load.
 */
function seedInitialData() {
    if (localStorage.getItem(STORAGE_KEYS.STATE)) {
        return;
    }

    if (!localStorage.getItem(STORAGE_KEYS.EQUIPMENT)) {
        localStorage.setItem(STORAGE_KEYS.EQUIPMENT, JSON.stringify(initialEquipment));
    }
    if (!localStorage.getItem(STORAGE_KEYS.LOANS)) {
        localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(initialLoans));
    }
}

seedInitialData();

function readRecords(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
}

function readState() {
    const state = localStorage.getItem(STORAGE_KEYS.STATE);
    return state ? JSON.parse(state) : {
        equipment: readRecords(STORAGE_KEYS.EQUIPMENT),
        loans: readRecords(STORAGE_KEYS.LOANS)
    };
}

function saveState(equipment, loans) {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify({ equipment, loans }));
}

export const dataService = {
    /**
     * Load equipment data from localStorage.
     * @returns {Promise<Equipment[]>} Array of equipment items.
     */
    async getEquipment() {
        return readState().equipment;
    },

    /**
     * Load loan data from localStorage.
     * @returns {Promise<Loan[]>} Array of loan records.
     */
    async getLoans() {
        return readState().loans;
    },

    /**
     * Save a new loan record and update the equipment status.
     * @param {NewLoanData} loanData - Information about the new loan.
     * @returns {Promise<Loan>} The newly created loan record.
     */
    async saveLoan(loanData) {
        const { equipment, loans } = readState();
        const item = equipment.find(e => e.id === loanData.equipmentId);
        if (!item || item.status !== 'available') {
            throw new Error('Equipment is unavailable.');
        }

        const newLoan = {
            id: `LN-${Date.now()}-${loans.length}`,
            status: 'active',
            ...loanData
        };
        loans.push(newLoan);
        item.status = 'loaned';
        saveState(equipment, loans);

        return newLoan;
    },

    /**
     * Record a return and update the equipment availability together.
     * @param {string} loanId - ID of the active loan to return.
     * @returns {Promise<void>}
     */
    async returnLoan(loanId) {
        const { equipment, loans } = readState();
        const loan = loans.find(record => record.id === loanId && record.status === 'active');
        const item = loan && equipment.find(record => record.id === loan.equipmentId);
        if (!item) {
            throw new Error('Active loan or equipment could not be found.');
        }

        loan.status = 'returned';
        const stillLoaned = loans.some(record =>
            record.equipmentId === item.id && record.status === 'active'
        );
        item.status = stillLoaned ? 'loaned' : 'available';
        saveState(equipment, loans);
    }
};
