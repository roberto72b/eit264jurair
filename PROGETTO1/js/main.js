// Main Initialization Script

document.addEventListener('DOMContentLoaded', () => {
    console.log('Bilancio Analytics inizializzazione...');

    // --- Theme Toggle Management ---
    const themeToggle = document.getElementById('themeToggle');
    const html = document.documentElement;
    const themeIcon = themeToggle ? themeToggle.querySelector('.theme-icon') : null;

    // Funzione per aggiornare icona
    const updateThemeIcon = (isDark) => {
        if (themeIcon) {
            themeIcon.textContent = isDark ? 'abc' : 'xyz'; // Placeholder, useremo icone SVG o emoji
            // Meglio: emoji
            themeToggle.innerHTML = isDark ? '☀️' : '🌙';
        }
    };

    // Check saved preference
    const savedTheme = localStorage.getItem('theme');
    const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && sysDark)) {
        html.dataset.theme = 'dark';
        if (themeToggle) themeToggle.innerHTML = '☀️';
    } else {
        html.dataset.theme = 'light';
        if (themeToggle) themeToggle.innerHTML = '🌙';
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            if (html.dataset.theme === 'dark') {
                html.dataset.theme = 'light';
                localStorage.setItem('theme', 'light');
                themeToggle.innerHTML = '🌙';
            } else {
                html.dataset.theme = 'dark';
                localStorage.setItem('theme', 'dark');
                themeToggle.innerHTML = '☀️';
            }
        });
    }

    // --- App Initialization ---
    // Inizializza Database e poi interfaccia
    if (window.dbModule) {
        window.dbModule.init()
            .then(() => {
                console.log("DB inizializzato, caricamento dati...");
                return window.dbModule.getAllCompanies();
            })
            .then(savedCompanies => {
                if (savedCompanies && savedCompanies.length > 0) {
                    console.log(`Caricate ${savedCompanies.length} aziende dal DB.`);
                    companies = savedCompanies;
                    // Seleziona tutto di default SOLO se non c'è una selezione salvata
                    if (selectedCompanies.length === 0 && selectedYears.length === 0) {
                        companies.forEach(c => {
                            if (!selectedCompanies.includes(String(c.id))) selectedCompanies.push(String(c.id));
                            if (!selectedYears.includes(c.anno)) selectedYears.push(c.anno);
                        });
                        saveSelectionState();
                    }

                    // Rimuovi empty state, mostra UI
                    document.getElementById('importForm').classList.add('hidden');
                    document.getElementById('emptyState').classList.add('hidden');
                    document.getElementById('selectionControls').classList.remove('hidden');
                    document.getElementById('analysisSection').classList.remove('hidden');
                } else {
                    console.log("Nessun dato salvato trovato.");
                }
                updateUI();
            })
            .catch(err => {
                console.error("Errore inizializzazione DB:", err);
                updateUI(); // Procedi comunque
            });
    } else {
        console.warn("Modulo DB non trovato.");
        updateUI();
    }

    // Gestione input file Import
    const fileInput = document.getElementById('fileImport');
    if (fileInput) {
        fileInput.addEventListener('change', handleFileImport);
    }

    // Gestione input ricerca
    const companySearch = document.getElementById('companySearch');
    if (companySearch) {
        companySearch.addEventListener('input', filterCompanies);
    }

    const yearSearch = document.getElementById('yearSearch');
    if (yearSearch) {
        yearSearch.addEventListener('input', filterYears);
    }

    // Inizializza Chart.js defaults
    if (typeof Chart !== 'undefined') {
        Chart.defaults.font.family = "'Inter', 'Segoe UI', 'Roboto', sans-serif";
        Chart.defaults.color = '#6b7280'; // gray-500
        Chart.defaults.scale.grid.color = '#e5e7eb'; // gray-200

        // Dark mode awareness for charts could be added here involving a listener on theme change,
        // but typically requires chart update. For now static init.
    }

    console.log('Bilancio Analytics inizializzato.');
});
