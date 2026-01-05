const DB_NAME = 'XBRLAnalysisDB';
const DB_VERSION = 1;
const STORE_NAME = 'companies';

const dbModule = {
    db: null,

    // Inizializza il database
    init: function () {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = (event) => {
                console.error("Errore apertura DB:", event.target.error);
                reject(event.target.error);
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                console.log("Database aperto con successo");
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                // Crea un object store chiamato 'companies' con 'id' come chiave primaria
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                    console.log("Object store 'companies' creato");
                }
            };
        });
    },

    // Salva o aggiorna un'azienda
    saveCompany: function (company) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject("Database non inizializzato");
                return;
            }
            const transaction = this.db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.put(company); // put aggiorna se esiste, inserisce se nuovo

            request.onsuccess = () => {
                console.log(`Azienda ${company.id} salvata`);
                resolve(company);
            };

            request.onerror = (event) => {
                console.error("Errore salvataggio:", event.target.error);
                reject(event.target.error);
            };
        });
    },

    // Carica tutte le aziende
    getAllCompanies: function () {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject("Database non inizializzato");
                return;
            }
            const transaction = this.db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.getAll();

            request.onsuccess = () => {
                resolve(request.result);
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    },

    // Elimina un'azienda per ID
    deleteCompany: function (id) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject("Database non inizializzato");
                return;
            }
            const transaction = this.db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.delete(id);

            request.onsuccess = () => {
                console.log(`Azienda ${id} eliminata`);
                resolve();
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    },

    // Cancella tutto il database (opzionale, per reset)
    clearAll: function () {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject("Database non inizializzato");
                return;
            }
            const transaction = this.db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.clear();

            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e);
        });
    }
};

// Esporta globalmente per uso negli altri script (non usando moduli ES6 per semplicità browser)
window.dbModule = dbModule;
