// Consolidated Import Engine

async function handleFileImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    const extension = fileName.split('.').pop();

    console.log('[IMPORT] File selezionato:', file.name, 'Size:', file.size, 'Type:', file.type);
    showStatus(`Analisi file ${file.name}...`, 'info');

    try {
        let result = null;
        if (['xml', 'xbrl'].includes(extension)) {
            console.log('[IMPORT] Rilevato formato XBRL/XML. Avvio parser...');
            // Existing XBRL logic
            const reader = new FileReader();
            reader.onload = (e) => {
                const xmlContent = e.target.result;
                const parseResult = parseXBRL(xmlContent);
                if (parseResult) {
                    finalizeImport(parseResult);
                }
            };
            reader.readAsText(file);
            return; // finalizeImport is called inside onload
        } else if (['xlsx', 'xls', 'csv'].includes(extension)) {
            console.log(`[IMPORT] Rilevato formato ${extension.toUpperCase()}. Avvio parser...`);
            result = await parseExcel(file);
        } else if (extension === 'pdf') {
            result = await parsePDF(file);
        } else {
            showStatus('Formato file non supportato', 'error');
            return;
        }

        if (result) {
            finalizeImport(result);
        } else {
            showStatus(`Impossibile estrarre dati validi dal file ${extension.toUpperCase()}. Funzionalità in fase di sviluppo.`, 'warning');
        }
    } catch (error) {
        console.error('Import error:', error);
        showStatus(`Errore durante l'importazione: ${error.message}`, 'error');
    }
}

function finalizeImport(result) {
    if (!result || !result.companiesData) {
        console.error('[IMPORT] Risultato importazione non valido o vuoto');
        return;
    }
    const { companiesData, denominazione } = result;
    console.log(`[IMPORT] Finalizzazione per "${denominazione}". Record trovati: ${companiesData.length}`);

    companiesData.forEach((data, index) => {
        console.log(`[IMPORT] Elaborazione record ${index + 1}/${companiesData.length} (Anno: ${data.anno})`);
        const newCompany = {
            id: Date.now() + data.anno + Math.random(),
            nome: denominazione,
            ragioneSociale: denominazione,
            anno: data.anno,
            statoPatrimoniale: data.statoPatrimoniale,
            contoEconomico: data.contoEconomico
        };
        companies.push(newCompany);

        // Add to selection
        if (!selectedCompanies.includes(newCompany.id)) {
            selectedCompanies.push(newCompany.id);
        }
        if (!selectedYears.includes(newCompany.anno)) {
            selectedYears.push(newCompany.anno);
        }

        // Save to DB
        if (window.dbModule) {
            window.dbModule.saveCompany(newCompany);
        }
    });

    document.getElementById('fileImport').value = '';
    if (typeof toggleForm === 'function') toggleForm();

    const anniImportati = companiesData.map(d => d.anno).join(', ');
    showModal('Importazione Completata', `Dati caricati per "${denominazione}" - Anni: ${anniImportati}`, 'success');

    updateUI();

    document.getElementById('selectionControls').classList.remove('hidden');
    document.getElementById('analysisSection').classList.add('hidden');
    document.getElementById('emptyState').classList.add('hidden');
}
