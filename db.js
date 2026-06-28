// db.js - IndexedDB Helper Module

const DB_NAME = 'CustomerRegistryDB';
const DB_VERSION = 1;
const STORE_NAME = 'customers';

let dbInstance = null;

/**
 * Initializes the IndexedDB database.
 * @returns {Promise<IDBDatabase>}
 */
export function initDB() {
    return new Promise((resolve, reject) => {
        if (dbInstance) {
            resolve(dbInstance);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
                // Create indexes for searching
                store.createIndex('companyRegNo', 'companyRegNo', { unique: false });
                store.createIndex('nameSurname', 'nameSurname', { unique: false });
                store.createIndex('companyName', 'companyName', { unique: false });
            }
        };

        request.onsuccess = (event) => {
            dbInstance = event.target.result;
            resolve(dbInstance);
        };

        request.onerror = (event) => {
            console.error('Database failed to open:', event.target.error);
            reject(event.target.error);
        };
    });
}

/**
 * Adds a new customer to the database.
 * @param {Object} customer
 * @returns {Promise<number>} The ID of the newly added customer
 */
export async function addCustomer(customer) {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.add(customer);

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

/**
 * Gets all customers from the database.
 * @returns {Promise<Array>}
 */
export async function getAllCustomers() {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result || []);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

/**
 * Updates an existing customer's details.
 * @param {Object} customer Must include the 'id' field
 * @returns {Promise<void>}
 */
export async function updateCustomer(customer) {
    if (!customer.id) {
        throw new Error("Customer ID is required for update.");
    }
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put(customer);

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

/**
 * Deletes a customer by ID.
 * @param {number} id
 * @returns {Promise<void>}
 */
export async function deleteCustomer(id) {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}
