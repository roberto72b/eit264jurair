// js/ui.js - Core UI Logic for Financial Analysis App

// --- Global Selection State (already defined in state.js) ---

// --- Utility & Feedback Functions ---

function showStatus(message, type = 'info') {
    const statusEl = document.getElementById('statusMessage');
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.className = 'status-message ' + type;
    statusEl.classList.remove('hidden');

    setTimeout(() => {
        statusEl.classList.add('hidden');
    }, 5000);
}

function showModal(title, message, type = 'info') {
    const modal = document.getElementById('customModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = document.getElementById('modalMessage');
    if (!modal) return;

    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modal.classList.remove('hidden');
}

function closeModal() {
    const modal = document.getElementById('customModal');
    if (modal) modal.classList.add('hidden');
}

function toggleForm() {
    const form = document.getElementById('importForm');
    if (form) form.classList.toggle('hidden');
}

function switchTab(tabId) {
    // Nascondi tutte le tab content
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Disattiva tutti i bottoni tab
    document.querySelectorAll('.tab').forEach(btn => {
        btn.classList.remove('active');
    });

    // Mostra tab content selezionata
    const targetContent = document.getElementById(tabId);
    if (targetContent) targetContent.classList.add('active');

    // Attiva bottone tab corrispondente
    const activeBtn = Array.from(document.querySelectorAll('.tab')).find(btn =>
        btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(`'${tabId}'`)
    );

    if (activeBtn) {
        activeBtn.classList.add('active');
    }

    // Trigger resize per i grafici
    if (tabId === 'patrimoniale-grafici' || tabId === 'economico-grafici' || tabId === 'indici') {
        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
            if (tabId === 'patrimoniale-grafici' && typeof updatePatrimonialeGrafici === 'function') {
                updatePatrimonialeGrafici();
            } else if (tabId === 'economico-grafici' && typeof updateContoEconomicoGrafici === 'function') {
                updateContoEconomicoGrafici();
            } else if (tabId === 'indici' && typeof updateIndicesChart === 'function') {
                updateIndicesChart();
            }
        }, 100);
    }
}

// --- Form Formatting Helpers ---
function fmt(val) {
    if (val === undefined || val === null || isNaN(val)) return 'N/D';
    if (typeof val !== 'number') return val;
    return '€ ' + val.toLocaleString('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function fmtPerc(val) {
    if (val === undefined || val === null || isNaN(val)) return 'N/D';
    return val.toFixed(2) + '%';
}

// --- Fuzzy Logic for Metric Names ---
function findFuzzy(obj, label, rowId = null) {
    if (!obj) return 0;
    const lowerLabel = label.toLowerCase();

    // Sort keys by length (descending) to match more specific labels first
    const keys = Object.keys(obj).sort((a, b) => b.length - a.length);

    // 1. Exact Match (Case Insensitive)
    for (let k of keys) {
        if (k.toLowerCase() === lowerLabel) return obj[k];
    }

    // 2. RowId Match (if provided)
    if (rowId) {
        for (let k of keys) {
            if (k.trim().startsWith(rowId + ')') || k.trim().startsWith(rowId + ' ')) {
                return obj[k];
            }
        }
    }

    // 3. Partial / Keyword Match
    for (let k of keys) {
        const lowerK = k.toLowerCase();
        if (lowerK.includes(lowerLabel)) return obj[k];
    }

    return 0;
}

// --- Recursive Summation for totals (Fixed to prevent double counting) ---
const sumItem = (dataObj, item) => {
    if (item.isTotal || item.isGrandTotal) {
        if (dataObj[item.key] !== undefined && dataObj[item.key] !== 0) {
            return dataObj[item.key];
        }
    }

    if (item.subItems && item.subItems.length > 0) {
        let sum = 0;
        item.subItems.forEach(sub => {
            if (!sub.isTotal && !sub.isGrandTotal) {
                sum += sumItem(dataObj, sub);
            }
        });

        if (sum !== 0 && (dataObj[item.key] === undefined || dataObj[item.key] === 0)) {
            dataObj[item.key] = sum;
        }
        return sum || dataObj[item.key] || 0;
    }
    return dataObj[item.key] || 0;
};

// --- Metric Calculation Engine ---
function calculateMetrics(companies) {
    companies.forEach(c => {
        const ce = c.contoEconomico || {};
        const sp = c.statoPatrimoniale || {};

        // 1. Valore della Produzione
        if (!ce['Valore della produzione'] || ce['Valore della produzione'] === 0) {
            ce['Valore della produzione'] =
                ce['Totale valore della produzione'] ||
                findFuzzy(ce, 'valore della produzione', 'A') ||
                findFuzzy(ce, 'totale valore produzione') || 0;
        }

        // 2. Utile (Net Income) with formula fallback
        if (!ce['Utile/Perdita Esercizio'] || ce['Utile/Perdita Esercizio'] === 0) {
            let utileVal = ce['Utile (perdita) dell\'esercizio'] ||
                findFuzzy(ce, 'utile (perdita)', '21') ||
                findFuzzy(ce, 'utile (perdita)', '81');

            if (utileVal === 0) {
                const anteImposte = ce['Risultato prima delle imposte'] || findFuzzy(ce, 'prima delle imposte') || 0;
                const imposte = ce['Imposte sul reddito'] || findFuzzy(ce, 'imposte', '20') || 0;
                if (anteImposte !== 0) {
                    utileVal = anteImposte - imposte;
                }
            }
            ce['Utile/Perdita Esercizio'] = utileVal || findFuzzy(ce, 'risultato netto');
        }

        // 3. EBITDA
        if (!ce['EBITDA'] || ce['EBITDA'] === 0) {
            const ebit = ce['Differenza tra valore e costi della produzione'] ||
                (ce['Valore della produzione'] - (ce['Costi della produzione'] || findFuzzy(ce, 'costi della produzione', 'B'))) || 0;
            const ammortamenti = ce['Ammortamenti e svalutazioni'] || findFuzzy(ce, 'ammortamenti', '10') || 0;
            const accantonamenti = ce['Accantonamenti per rischi'] || findFuzzy(ce, 'accantonamenti', '12') || 0;

            ce['EBITDA'] = findFuzzy(ce, 'ebitda') || findFuzzy(ce, 'mol') || (ebit + ammortamenti + accantonamenti);
        }

        // 4. Ricavi Core (A.1)
        if (!ce['Ricavi delle Vendite'] || ce['Ricavi delle Vendite'] === 0) {
            ce['Ricavi delle Vendite'] =
                ce['Ricavi delle vendite e delle prestazioni'] ||
                findFuzzy(ce, 'ricavi delle vendite', '1') ||
                findFuzzy(ce, 'ricavi delle vendite', 'A1') || 0;
        }

        // 5. Altri Proventi (A.5)
        if (!ce['Altri Ricavi e Proventi'] || ce['Altri Ricavi e Proventi'] === 0) {
            ce['Altri Ricavi e Proventi'] =
                ce['Altri ricavi e proventi'] ||
                findFuzzy(ce, 'altri ricavi', '5') ||
                findFuzzy(ce, 'altri ricavi', 'A5') || 0;
        }

        // 6. Crediti
        if (!sp['Crediti'] || sp['Crediti'] === 0) {
            sp['Crediti'] = sp['Totale crediti'] || findFuzzy(sp, 'crediti', 'C') || 0;
        }
    });
}

// --- Selection Logic ---

function toggleCompanySelection(id) {
    const stringId = String(id);
    if (selectedCompanies.includes(stringId)) {
        selectedCompanies = selectedCompanies.filter(c => c !== stringId);
    } else {
        selectedCompanies.push(stringId);
    }
    saveSelectionState();
    updateUI();
}

function toggleYearSelection(year) {
    if (selectedYears.includes(year)) {
        selectedYears = selectedYears.filter(y => y !== year);
    } else {
        selectedYears.push(year);
    }
    saveSelectionState();
    updateUI();
}

function selectAllCompanies() {
    selectedCompanies = companies.map(c => String(c.id));
    saveSelectionState();
    updateUI();
}

function deselectAllCompanies() {
    selectedCompanies = [];
    saveSelectionState();
    updateUI();
}

function selectAllYears() {
    selectedYears = [...new Set(companies.map(c => c.anno))];
    saveSelectionState();
    updateUI();
}

function deselectAllYears() {
    selectedYears = [];
    saveSelectionState();
    updateUI();
}

function selectLatestYear() {
    const years = [...new Set(companies.map(c => c.anno))].sort((a, b) => b - a);
    selectedYears = years.length > 0 ? [years[0]] : [];
    saveSelectionState();
    updateUI();
}

function toggleCompanyMode() {
    comparisonMode = comparisonMode === 'company' ? 'year' : 'company';
    const btn = document.getElementById('companyModeBtn');
    if (btn) btn.innerHTML = comparisonMode === 'company' ? '<span>🏢</span> Modalità: Per Azienda' : '<span>📅</span> Modalità: Per Anno';
    updateUI();
}

function clearAllSelections() {
    selectedCompanies = [];
    selectedYears = [];
    saveSelectionState();
    updateUI();
}

function filterCompanies() {
    companyFilterText = document.getElementById('companySearch').value.toLowerCase();
    updateCompaniesList();
}

function filterYears() {
    yearFilterText = document.getElementById('yearSearch').value;
    updateYearsList();
}

function showSelectionControls() {
    const analysisSection = document.getElementById('analysisSection');
    const selectionControls = document.getElementById('selectionControls');
    if (analysisSection) analysisSection.classList.add('hidden');
    if (selectionControls) selectionControls.classList.remove('hidden');
    updateSelectionInfo();
}

// --- Main UI Update Functions ---

function updateUI() {
    const emptyState = document.getElementById('emptyState');
    const analysisSection = document.getElementById('analysisSection');
    const selectionControls = document.getElementById('selectionControls');

    const oldBtn = document.getElementById('btnDebugKeys');
    if (oldBtn) oldBtn.remove();

    if (companies.length === 0) {
        if (emptyState) emptyState.classList.remove('hidden');
        if (selectionControls) selectionControls.classList.add('hidden');
        if (analysisSection) analysisSection.classList.add('hidden');
        updateCompaniesList();
        updateYearsList();
        updateSelectionInfo();
        return;
    }

    // Modificato: Non prepopolare più se vuoto, per rispettare il "pulisci tutto"
    // if (selectedCompanies.length === 0) selectedCompanies = companies.map(c => String(c.id));
    // if (selectedYears.length === 0) selectedYears = [...new Set(companies.map(c => c.anno))];

    if (emptyState) emptyState.classList.add('hidden');
    if (selectionControls) selectionControls.classList.remove('hidden');

    if (selectionControls) {
        const debugBtn = document.createElement('button');
        debugBtn.id = 'btnDebugKeys';
        debugBtn.className = 'btn btn-secondary btn-sm';
        debugBtn.style.marginTop = '10px';
        debugBtn.innerHTML = '🐞 Debug Dati';
        debugBtn.onclick = () => {
            const c = companies[0];
            const ce = c.contoEconomico;
            const sp = c.statoPatrimoniale;
            let report = `🔎 DEEP DIAGNOSTIC - ${c.nome} (${c.anno})\n`;
            report += "========================================\n\n";
            const valA = ce['Valore della produzione'] || 0;
            const ricavi = ce['Ricavi delle Vendite'] || 0;
            const altriProventi = ce['Altri Ricavi e Proventi'] || (valA - ricavi);

            report += `[A] VALORE PRODUZIONE: ${valA.toLocaleString('it-IT')}\n`;
            report += `    ├─ Ricavi core (A1): ${ricavi.toLocaleString('it-IT')}\n`;
            report += `    └─ Altri proventi (A5): ${altriProventi.toLocaleString('it-IT')}\n\n`;
            const valB = ce['Costi della produzione'] || 0;
            report += `[B] COSTI PRODUZIONE: ${valB.toLocaleString('it-IT')}\n\n`;
            const ebit = (valA - valB);
            report += `[EBIT] (A-B): ${ebit.toLocaleString('it-IT')}\n`;
            const ebitda = ce['EBITDA'] || 0;
            report += `[EBITDA]: ${ebitda.toLocaleString('it-IT')}\n`;
            const utile = ce['Utile/Perdita Esercizio'] || 0;
            report += `[UTILE NETTO]: ${utile.toLocaleString('it-IT')}\n`;
            report += "\n--- TOP 10 VOCI RILEVATE ---\n";
            const entries = Object.entries({ ...ce, ...sp })
                .filter(([k, v]) => v !== 0 && typeof v === 'number')
                .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
                .slice(0, 10)
                .map(([k, v]) => `${k}: ${v.toLocaleString('it-IT')}`);
            alert(report + entries.join('\n'));
        };
        selectionControls.appendChild(debugBtn);
    }

    updateCompaniesList();
    updateYearsList();
    updateAnalysis();
    updateSelectionInfo();

    const hasSelection = selectedCompanies.length > 0 && selectedYears.length > 0;
    if (hasSelection && analysisSection) {
        analysisSection.classList.remove('hidden');
    }
}

function updateAnalysis() {
    // La selezione nelle schede (selectedCompanies) è ora prioritaria
    let filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );

    // Modificato: Non ripiegare su tutte le aziende se la selezione è vuota
    /* 
    if (filteredCompanies.length === 0 && companies.length > 0) {
        filteredCompanies = companies;
    }
    */

    if (filteredCompanies.length === 0) {
        if (document.getElementById('analysisSection')) {
            document.getElementById('analysisSection').classList.add('hidden');
        }
        return;
    }

    if (document.getElementById('analysisSection')) {
        document.getElementById('analysisSection').classList.remove('hidden');
    }

    try {
        calculateMetrics(filteredCompanies);
    } catch (e) {
        console.error("Critical Error in calculateMetrics:", e);
    }

    updatePanoramica(filteredCompanies);
    updatePatrimoniale(filteredCompanies);
    updateEconomico(filteredCompanies);
    updateIndici(filteredCompanies);

    try {
        updatePatrimonialeGrafici();
        updateContoEconomicoGrafici();
    } catch (e) {
        console.error("Error updating charts:", e);
    }
}

function updateSelectionInfo() {
    const sc = document.getElementById('selectedCompaniesCount');
    const sy = document.getElementById('selectedYearsCount');
    const tc = document.getElementById('totalCombinations');
    const info = document.getElementById('selectionInfo');

    // Conta le società uniche e gli anni unici basandosi su selectedCompanies (ID istanza stringa)
    const selectedInstances = companies.filter(c => selectedCompanies.includes(String(c.id)));
    const uniqueSelectedNames = new Set(selectedInstances.map(c => c.nome));
    const uniqueSelectedYears = new Set(selectedInstances.map(c => c.anno));

    if (sc) sc.textContent = uniqueSelectedNames.size;
    if (sy) sy.textContent = uniqueSelectedYears.size;
    if (tc) tc.textContent = selectedCompanies.length;
    if (info) info.textContent = `${uniqueSelectedNames.size} aziende, ${uniqueSelectedYears.size} anni rilevati (${selectedCompanies.length} bilanci totali)`;

    const validCount = selectedCompanies.length;

    const ids = ['tabPanoramicaCount', 'tabPatrimonialeCount', 'tabEconomicoCount', 'tabIndiciCount', 'tabGraficiPatrimonialiCount', 'tabGraficiContoCount'];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = validCount;
    });

    // Statistiche comparison
    const statActive = document.getElementById('statActiveCompanies');
    if (statActive) statActive.textContent = selectedCompanies.length;
}

function updateCompaniesList() {
    const list = document.getElementById('companiesList');
    if (!list) return;
    list.innerHTML = '';

    const uniqueCompanies = [...new Map(companies.map(c => [c.nome, c])).values()]
        .filter(c => companyFilterText === '' || c.nome.toLowerCase().includes(companyFilterText));

    uniqueCompanies.forEach(c => {
        // Trova tutte le istanze (anni) per questa specifica società (per nome)
        const companyInstances = companies
            .filter(comp => comp.nome === c.nome)
            .sort((a, b) => b.anno - a.anno); // Ordine decrescente per anno

        const card = document.createElement('div');
        card.className = "company-card";
        // Rimuoviamo il click sull'intera card per evitare conflitti con i click sui singoli anni
        // Ma lasciamo un'area del titolo cliccabile per selezionare l'anno più recente? 
        // No, l'utente ha chiesto di selezionare il SINGOLO anno.

        const yearsHtml = companyInstances.map(inst => {
            const isInstSelected = selectedCompanies.includes(inst.id);
            return `<span class="year-tag ${isInstSelected ? 'selected' : ''}" 
                          onclick="event.stopPropagation(); toggleCompanySelection('${inst.id}')">
                        ${inst.anno}
                    </span>`;
        }).join('');

        card.innerHTML = `
            <h3>${c.nome}</h3>
            <p>${c.ragioneSociale || 'Azienda'}</p>
            <div class="company-years-selection">
                <strong>Seleziona Anni:</strong>
                <div class="year-tags-container">
                    ${companyInstances.map(inst => {
            const isSelected = selectedCompanies.includes(String(inst.id));
            return `
                            <div class="year-tag ${isSelected ? 'selected' : ''}" 
                                 onclick="event.stopPropagation(); toggleCompanySelection('${inst.id}')">
                                ${isSelected ? '<span class="check">✓</span>' : ''}
                                ${inst.anno}
                            </div>
                        `;
        }).join('')}
                </div>
            </div>
            <div class="company-actions">
                <button class="btn btn-sm btn-outline-danger" onclick="event.stopPropagation(); deleteCompany('${c.nome}')">Elimina</button>
            </div>
        `;
        list.appendChild(card);
    });

    const totalCount = document.getElementById('totalCompaniesCount');
    const visibleCount = document.getElementById('visibleCompaniesCount');
    if (totalCount) totalCount.textContent = companies.length;
    if (visibleCount) visibleCount.textContent = uniqueCompanies.length;
}

function updateYearsList() {
    const list = document.getElementById('yearsList');
    if (!list) return;
    list.innerHTML = '';

    const years = [...new Set(companies.map(c => c.anno))]
        .filter(y => yearFilterText === '' || y.toString().includes(yearFilterText))
        .sort((a, b) => b - a);

    years.forEach(year => {
        const isSelected = selectedYears.includes(year);
        const btn = document.createElement('button');
        btn.className = `year-btn ${isSelected ? 'selected' : ''}`;
        btn.onclick = () => toggleYearSelection(year);
        btn.textContent = year;
        list.appendChild(btn);
    });

    const totalYears = document.getElementById('totalYearsCount');
    const visibleYears = document.getElementById('visibleYearsCount');
    if (totalYears) totalYears.textContent = [...new Set(companies.map(c => c.anno))].length;
    if (visibleYears) visibleYears.textContent = years.length;
}

function deleteCompany(nome) {
    const records = companies.filter(c => c.nome === nome);
    if (records.length === 0) return;

    const anni = records.map(r => r.anno).sort();
    let messaggio = `Eliminare i dati per "${nome}"?\nAnni disponibili: ${anni.join(', ')}\n\n`;
    messaggio += `Scrivi l'anno specifico da eliminare o 'tutti' per rimuovere l'intera società:`;

    const risposta = prompt(messaggio);
    if (!risposta) return;

    let targetRecords = [];
    if (risposta.toLowerCase() === 'tutti') {
        targetRecords = records;
    } else {
        const annoScelto = parseInt(risposta);
        if (isNaN(annoScelto)) {
            alert("Input non valido.");
            return;
        }
        targetRecords = records.filter(r => r.anno === annoScelto);
        if (targetRecords.length === 0) {
            alert(`Nessun dato trovato per l'anno ${annoScelto}`);
            return;
        }
    }

    const confirmMsg = targetRecords.length > 1
        ? `Sei sicuro di voler eliminare TUTTI i ${targetRecords.length} record per "${nome}"?`
        : `Eliminare i dati di "${nome}" per l'anno ${targetRecords[0].anno}?`;

    if (confirm(confirmMsg)) {
        targetRecords.forEach(record => {
            // Rimuovi da array locale
            companies = companies.filter(c => c.id !== record.id);
            selectedCompanies = selectedCompanies.filter(id => id !== record.id);

            // Rimuovi permanentemente da DB
            if (window.dbModule) {
                window.dbModule.deleteCompany(record.id).catch(err => console.error("Database deletion error:", err));
            }
        });

        showStatus(`Eliminazione completata.`, 'success');
        updateUI();

        // Se non ci sono più aziende, mostra empty state
        if (companies.length === 0) {
            document.getElementById('emptyState').classList.remove('hidden');
            document.getElementById('selectionControls').classList.add('hidden');
            document.getElementById('analysisSection').classList.add('hidden');
        }
    }
}

// --- Content Generation ---

function updatePanoramica(filteredCompanies) {
    const container = document.getElementById('panoramicaContent');
    if (!container) return;

    container.innerHTML = filteredCompanies.map(c => {
        const ce = c.contoEconomico || {};
        const sp = c.statoPatrimoniale || {};

        const totaleProduzione = ce['Valore della produzione'] || 0;
        const ebitda = ce['EBITDA'] || 0;
        const utileNetto = ce['Utile/Perdita Esercizio'] || 0;
        const patrimonioNetto = sp['Patrimonio netto'] || 0;

        const cardBg = "background-color: white; border: 1px solid #e5e7eb; border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 2rem;";

        return `
            <div style="${cardBg}">
                <h4 style="font-weight: bold; margin-bottom: 1rem;">${c.nome} (${c.anno})</h4>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                    <div style="background-color: #dbeafe; padding: 1rem; border-radius: 0.5rem; border-left: 3px solid #2563eb;">
                        <small>VALORE PRODUZIONE</small>
                        <p style="font-size: 1.25rem; font-weight: bold;">${fmt(totaleProduzione)}</p>
                    </div>
                    <div style="background-color: #dcfce7; padding: 1rem; border-radius: 0.5rem; border-left: 3px solid #16a34a;">
                        <small>EBITDA</small>
                        <p style="font-size: 1.25rem; font-weight: bold;">${fmt(ebitda)}</p>
                    </div>
                    <div style="background-color: #fef3c7; padding: 1rem; border-radius: 0.5rem; border-left: 3px solid #d97706;">
                        <small>UTILE NETTO</small>
                        <p style="font-size: 1.25rem; font-weight: bold;">${fmt(utileNetto)}</p>
                    </div>
                    <div style="background-color: #f3e8ff; padding: 1rem; border-radius: 0.5rem; border-left: 3px solid #9333ea;">
                        <small>PATRIMONIO NETTO</small>
                        <p style="font-size: 1.25rem; font-weight: bold;">${fmt(patrimonioNetto)}</p>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function updatePatrimoniale(filteredCompanies) {
    let container = document.getElementById('patrimonialContent');
    if (!container) return;

    function calculateItemTotal(data, item) {
        if (!item.subItems || item.subItems.length === 0) return data[item.key] || 0;
        let sum = 0;
        item.subItems.forEach(sub => {
            if (!sub.isTotal && !sub.isGrandTotal) sum += calculateItemTotal(data, sub);
        });
        if (data[item.key] === undefined || data[item.key] === 0) data[item.key] = sum;
        return data[item.key] || 0;
    }

    filteredCompanies.forEach(c => {
        if (c.statoPatrimoniale) {
            statoPatrimonialeVoci.attivo.voci.forEach(item => calculateItemTotal(c.statoPatrimoniale, item));
            statoPatrimonialeVoci.passivo.voci.forEach(item => calculateItemTotal(c.statoPatrimoniale, item));
        }
    });

    const vociTabella = statoPatrimonialeVoci.attivo.voci.concat(statoPatrimonialeVoci.passivo.voci);
    let tableHTML = `
        <table class="table-blue" style="width: 100%; border-collapse: collapse; border: 1px solid #d1d5db; font-size: 0.875rem;">
            <thead>
                <tr>
                    <th style="width: 50px; padding: 0.75rem; background-color: #dbeafe;">#</th>
                    <th style="min-width: 400px; padding: 0.75rem; text-align: left; background-color: #dbeafe;">Voce</th>
                    ${filteredCompanies.map(c => `
                        <th style="min-width: 150px; padding: 0.75rem; text-align: center; background-color: #dbeafe; border-right: 1px solid #bfdbfe;">${c.nome}<br><span style="color: red;">${c.anno}</span></th>
                        <th style="min-width: 80px; padding: 0.75rem; text-align: center; background-color: #bfdbfe; color: #1e3a8a;">%</th>
                    `).join('')}
                </tr>
            </thead>
            <tbody>`;

    let rowCounter = 0;
    function createRows(voci, level = 0, parentId = null) {
        let rows = '';
        voci.forEach(voce => {
            const isExpandable = voce.subItems && voce.subItems.length > 0;
            const rowId = `row_${voce.key.replace(/[^a-zA-Z]/g, '')}_${Math.random().toString(36).substr(2, 5)}`;
            const displayStyle = parentId ? 'none' : 'table-row';
            const fontWeight = (voce.isTotal || voce.isGrandTotal || level === 0) ? '700' : '400';

            rows += `
                <tr class="child-of-${parentId}" id="${rowId}" style="display: ${displayStyle}; border-bottom: 1px solid #e5e7eb; background-color: ${voce.isTotal ? '#f9fafb' : 'white'}">
                    <td style="padding: 0.75rem; text-align: center;">${++rowCounter}</td>
                    <td style="padding-left: ${level * 20 + 10}px; font-weight: ${fontWeight}">
                        ${isExpandable ? `<button id="btn-${rowId}" onclick="toggleSubRows('${rowId}')" style="margin-right: 8px; width: 20px;">+</button>` : ''}
                        ${voce.label}
                    </td>
                    ${filteredCompanies.map(c => {
                const val = c.statoPatrimoniale[voce.key] || 0;
                const total = c.statoPatrimoniale['Totale attivo'] || 1;
                const perc = total !== 0 ? ((val / total) * 100).toFixed(2) : '0.00';
                return `
                            <td style="text-align:right; font-family:monospace; padding: 0.75rem; border-right: 1px solid #e5e7eb;">${val.toLocaleString('it-IT')}</td>
                            <td style="text-align:center; font-family:monospace; padding: 0.75rem; background-color: #f0f9ff; color: #1e40af;">${perc}%</td>
                        `;
            }).join('')}
                </tr>`;
            if (voce.subItems) rows += createRows(voce.subItems, level + 1, rowId);
        });
        return rows;
    }

    tableHTML += createRows(vociTabella);
    tableHTML += `</tbody></table>`;
    container.innerHTML = tableHTML;
}

function updateEconomico(filteredCompanies) {
    const container = document.getElementById('economicoContent');
    if (!container) return;
    const vociTabella = contoEconomicoStruttura.voci;
    let tableHTML = `
        <table class="table-green" style="width: 100%; border-collapse: collapse; border: 1px solid #d1d5db; font-size: 0.875rem;">
            <thead>
                <tr>
                    <th style="width: 50px; background-color: #d1fae5; padding: 0.75rem;">#</th>
                    <th style="min-width: 400px; background-color: #d1fae5; padding: 0.75rem;">Voce</th>
                    ${filteredCompanies.map(c => `
                        <th style="background-color: #d1fae5; padding: 0.75rem; border-right: 1px solid #a7f3d0; text-align: center;">${c.nome}<br><span style="color: red;">${c.anno}</span></th>
                        <th style="min-width: 80px; background-color: #a7f3d0; color: #064e3b; padding: 0.75rem; text-align: center;">%</th>
                    `).join('')}
                </tr>
            </thead>
            <tbody>`;

    let rowCounter = 0;
    function createRows(voci, level = 0, parentId = null) {
        let rows = '';
        voci.forEach(voce => {
            const isExpandable = voce.subItems && voce.subItems.length > 0;
            const rowId = `ce_${voce.key.replace(/[^a-zA-Z]/g, '')}_${Math.random().toString(36).substr(2, 5)}`;
            const displayStyle = parentId ? 'none' : 'table-row';
            const fontWeight = voce.isTotal ? '700' : '400';

            rows += `
                <tr class="child-of-${parentId}" id="${rowId}" style="display: ${displayStyle}; border-bottom: 1px solid #e5e7eb; background-color: ${voce.isTotal ? '#f0fdf4' : 'white'}">
                    <td style="text-align:center; padding: 0.75rem;">${++rowCounter}</td>
                    <td style="padding-left: ${level * 20 + 10}px; font-weight:${fontWeight}">
                        ${isExpandable ? `<button id="btn-${rowId}" onclick="toggleSubRows('${rowId}')" style="margin-right: 8px; width: 20px;">+</button>` : ''}
                        ${voce.label}
                    </td>
                    ${filteredCompanies.map(c => {
                const val = c.contoEconomico[voce.key] || 0;
                const total = c.contoEconomico['Valore della produzione'] || c.contoEconomico['Totale valore della produzione'] || 1;
                const perc = total !== 0 ? ((val / total) * 100).toFixed(2) : '0.00';
                return `
                            <td style="text-align:right; font-family:monospace; padding: 0.75rem; border-right: 1px solid #e5e7eb;">${val.toLocaleString('it-IT')}</td>
                            <td style="text-align:center; font-family:monospace; padding: 0.75rem; background-color: #ecfdf5; color: #065f46;">${perc}%</td>
                        `;
            }).join('')}
                </tr>`;
            if (voce.subItems) rows += createRows(voce.subItems, level + 1, rowId);
        });
        return rows;
    }
    tableHTML += createRows(vociTabella);
    tableHTML += `</tbody></table>`;
    container.innerHTML = tableHTML;
}

function updateIndici(filteredCompanies) {
    const container = document.getElementById('indicesContent');
    const tableBody = document.querySelector('#indicesSummaryTable tbody');
    const tableHead = document.querySelector('#indicesSummaryTable thead tr');
    if (!container || !tableBody || !tableHead) return;

    container.innerHTML = '';
    tableBody.innerHTML = '';

    // Define indices to show in summary table
    const summaryIndices = [
        { key: 'roe', label: 'ROE', cat: 'redditivita' },
        { key: 'roi', label: 'ROI', cat: 'redditivita' },
        { key: 'ros', label: 'ROS', cat: 'redditivita' },
        { key: 'ebitdaMargin', label: 'EBITDA %', cat: 'redditivita' },
        { key: 'currentRatio', label: 'Curr. Ratio', cat: 'liquidita' },
        { key: 'equityRatio', label: 'Autonom. %', cat: 'solidita' },
        { key: 'pfnEbitda', label: 'PFN/EBITDA', cat: 'copertura' }
    ];

    // Update Table Headers (if not already there or to be sure)
    tableHead.innerHTML = '<th>Azienda</th><th>Anno</th>' +
        summaryIndices.map(si => `<th>${si.label}</th>`).join('');

    filteredCompanies.forEach(c => {
        const indici = IndicesModule.calculate(c);

        // 1. Add Row to Summary Table
        const row = document.createElement('tr');
        let rowHtml = `<td><strong>${c.nome}</strong></td><td>${c.anno}</td>`;

        summaryIndices.forEach(si => {
            const data = indici[si.cat][si.key];
            const rating = IndicesModule.getRating(si.key, data.value);
            const valStr = data.format === 'percent' ? data.value.toFixed(1) + '%' : data.value.toFixed(2);
            rowHtml += `<td><span class="rating-badge rating-${rating.color}" title="${rating.text}">${valStr}</span></td>`;
        });
        row.innerHTML = rowHtml;
        tableBody.appendChild(row);

        // 2. Add Detailed Card
        const card = document.createElement('div');
        card.className = 'indices-card';
        card.style.cssText = 'background: white; border: 1px solid #e5e7eb; border-radius: 0.5rem; padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem;';

        let cardHtml = `
            <div style="border-bottom: 1px solid #f3f4f6; padding-bottom: 0.5rem; margin-bottom: 0.5rem;">
                <h4 style="margin: 0; color: #111827;">${c.nome}</h4>
                <small style="color: #6b7280;">Esercizio ${c.anno}</small>
            </div>
        `;

        // Group by category for the card
        const categories = {
            redditivita: 'Redditività',
            liquidita: 'Liquidità',
            solidita: 'Solidità',
            copertura: 'Copertura e PFN'
        };

        Object.entries(categories).forEach(([catKey, catLabel]) => {
            cardHtml += `<div><h5 style="margin: 0 0 0.5rem 0; font-size: 0.75rem; color: #9ca3af; text-transform: uppercase;">${catLabel}</h5>`;
            cardHtml += `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">`;

            Object.entries(indici[catKey]).forEach(([idxKey, idxData]) => {
                const rating = IndicesModule.getRating(idxKey, idxData.value);
                let valStr = '';
                if (idxData.format === 'percent') valStr = idxData.value.toFixed(1) + '%';
                else if (idxData.format === 'currency') valStr = '€' + (idxData.value / 1000).toFixed(0) + 'k';
                else valStr = idxData.value.toFixed(2);

                cardHtml += `
                    <div class="index-item" style="padding: 0.5rem; background: #f9fafb; border-radius: 0.375rem;">
                        <div style="font-size: 0.7rem; color: #6b7280; margin-bottom: 0.25rem;" title="${idxData.formula}">${idxData.label}</div>
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span style="font-weight: bold; font-size: 0.9rem;">${valStr}</span>
                            <span class="dot rating-${rating.color}" title="${rating.text}"></span>
                        </div>
                    </div>
                `;
            });

            cardHtml += `</div></div>`;
        });

        card.innerHTML = cardHtml;
        container.appendChild(card);
    });

    // Update Chart if it's the active tab
    if (document.getElementById('indici').classList.contains('active')) {
        setTimeout(() => { if (typeof updateIndicesChart === 'function') updateIndicesChart(); }, 100);
    }
}

function toggleSubRows(rowId) {
    const children = document.querySelectorAll(`.child-of-${rowId}`);
    const btn = document.getElementById(`btn-${rowId}`);
    const isExpanding = btn.textContent === '+';

    children.forEach(child => {
        child.style.display = isExpanding ? 'table-row' : 'none';
        if (!isExpanding) collapseRecursive(child.id);
    });
    btn.textContent = isExpanding ? '−' : '+';
}

function collapseRecursive(id) {
    const children = document.querySelectorAll(`.child-of-${id}`);
    children.forEach(child => {
        child.style.display = 'none';
        const btn = document.getElementById(`btn-${child.id}`);
        if (btn) btn.textContent = '+';
        collapseRecursive(child.id);
    });
}

function expandAll(contId) {
    const cont = document.getElementById(contId);
    if (!cont) return;
    cont.querySelectorAll('tr[class^="child-of-"]').forEach(r => r.style.display = 'table-row');
    cont.querySelectorAll('button[id^="btn-"]').forEach(b => b.textContent = '−');
}

function collapseAll(contId) {
    const cont = document.getElementById(contId);
    if (!cont) return;
    cont.querySelectorAll('tr[class^="child-of-"]:not(.child-of-null)').forEach(r => r.style.display = 'none');
    cont.querySelectorAll('button[id^="btn-"]').forEach(b => b.textContent = '+');
}

function toggleExpand(contId, btnId) {
    const cont = document.getElementById(contId);
    if (!cont) return;
    const btn = document.getElementById(btnId);
    if (!btn) return;

    // Check if any row is currently hidden
    const hiddenRows = cont.querySelectorAll('tr[class^="child-of-"]:not(.child-of-null)[style*="display: none"]');
    const isCollapsed = hiddenRows.length > 0;

    if (isCollapsed) {
        expandAll(contId);
        btn.textContent = '⇅ Chiudi Tutto';
    } else {
        collapseAll(contId);
        btn.textContent = '⇅ Espandi Tutto';
    }
}


// End of file
