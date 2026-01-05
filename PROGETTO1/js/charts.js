// Chart.js Visualization Logic

// --- Stato Patrimoniale Charts ---

function updatePatrimonialeGrafici() {
    // Migration: ensure old 'dettaglio' state is moved to 'multi'
    if (tipoVisualizzazionePatrimoniale === 'dettaglio') {
        tipoVisualizzazionePatrimoniale = 'multi';
        saveSelectionState();
    }

    const standardSection = document.getElementById('patrimonialeStandardSection');
    const comparativeSection = document.getElementById('patrimonialeComparativaSection');
    const dettaglioSection = document.getElementById('patrimonialeDettaglioSection');
    const container = document.getElementById('patrimonialeChartsContainer');

    if (!standardSection || !comparativeSection || !dettaglioSection || !container) return;

    // Filtra aziende selezionate
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );

    // Update buttons state
    document.querySelectorAll('#patrimoniale-grafici .chart-controls:first-child .chart-type-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const activeBtnId = `btn-pat-${tipoVisualizzazionePatrimoniale}`;
    const activeBtn = document.getElementById(activeBtnId);
    if (activeBtn) activeBtn.classList.add('active');

    if (tipoVisualizzazionePatrimoniale === 'comparativa') {
        standardSection.classList.add('hidden');
        dettaglioSection.classList.add('hidden');
        comparativeSection.classList.remove('hidden');
        updatePatrimonialeComparativaCharts(filteredCompanies);
        return;
    } else if (tipoVisualizzazionePatrimoniale === 'multi') {
        standardSection.classList.add('hidden');
        comparativeSection.classList.add('hidden');
        dettaglioSection.classList.remove('hidden');
        updatePatrimonialeDettaglioCharts(filteredCompanies);
        return;
    } else {
        standardSection.classList.remove('hidden');
        comparativeSection.classList.add('hidden');
        dettaglioSection.classList.add('hidden');
    }

    if (filteredCompanies.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 2rem; color: #6b7280;">Seleziona almeno un\'azienda per visualizzare i grafici.</div>';
        return;
    }

    // Update level buttons
    document.querySelectorAll('#patrimonialeStandardSection .chart-type-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const levelBtn = document.getElementById(`btn-level-${currentPatrimonialeLevel}`);
    if (levelBtn) levelBtn.classList.add('active');

    // Per ora, mostriamo una card per ogni item selezionato (azienda-anno)
    let html = '';

    filteredCompanies.forEach((company, index) => {
        html += `
            <div class="chart-card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <div>
                        <h4 style="margin: 0;">${company.nome}</h4>
                        <div style="font-size: 0.85rem; color: #6b7280;">Esercizio ${company.anno}</div>
                    </div>
                </div>
                
                <div style="display: flex; justify-content: center; gap: 0.5rem; margin-bottom: 1.5rem;">
                    <button class="chart-type-btn ${currentPatrimonialeChartType === 'pie' ? 'active' : ''}" 
                            onclick="changePatrimonialeChartType('pie')">Torta</button>
                    <button class="chart-type-btn ${currentPatrimonialeChartType === 'doughnut' ? 'active' : ''}" 
                            onclick="changePatrimonialeChartType('doughnut')">Ciambella</button>
                    <button class="chart-type-btn ${currentPatrimonialeChartType === 'polarArea' ? 'active' : ''}" 
                            onclick="changePatrimonialeChartType('polarArea')">Polare</button>
                    <button class="chart-type-btn ${currentPatrimonialeChartType === 'bar' ? 'active' : ''}" 
                            onclick="changePatrimonialeChartType('bar')">Istogramma</button>
                </div>

                <div class="charts-row">
                    <!-- Attivo -->
                    <div class="chart-container-wrapper">
                        <h5 style="text-align: center; margin-bottom: 0.5rem; color: #374151;">Composizione Attivo</h5>
                        <div class="chart-wrapper">
                            <canvas id="attivoChart-${company.id}"></canvas>
                        </div>
                        <div id="attivoLegend-${company.id}" class="custom-legend"></div>
                    </div>
                    
                    <!-- Passivo -->
                    <div class="chart-container-wrapper">
                        <h5 style="text-align: center; margin-bottom: 0.5rem; color: #374151;">Composizione Passivo</h5>
                        <div class="chart-wrapper">
                            <canvas id="passivoChart-${company.id}"></canvas>
                        </div>
                        <div id="passivoLegend-${company.id}" class="custom-legend"></div>
                    </div>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;

    // Inizializza grafici
    updateIndividualPatrimonialeCharts(filteredCompanies);
}

function updateIndividualPatrimonialeCharts(companies) {
    companies.forEach(company => {
        // --- Attivo ---
        const attivoCtx = document.getElementById(`attivoChart-${company.id}`);
        if (attivoCtx) {
            // Ottieni voci in base al livello
            const vociAtLevel = getVociAtLevel(statoPatrimonialeVoci.attivo.voci, currentPatrimonialeLevel);

            const attivoData = vociAtLevel.map(v => {
                // Se è un macro-livello o non ha valore diretto, somma ricorsivamente i figli
                return getValoreGerarchico(company.statoPatrimoniale, v);
            });

            const attivoLabels = vociAtLevel.map(v => v.label.split(') ')[1] || v.label);
            const coloriAttivo = statoPatrimonialeVoci.attivo.colori.slice(0, attivoLabels.length);

            // Filtra valori zero
            const activeIndices = attivoData.map((v, i) => v > 0 ? i : -1).filter(i => i !== -1);
            const filteredAttivoData = activeIndices.map(i => attivoData[i]);
            const filteredAttivoLabels = activeIndices.map(i => attivoLabels[i]);
            const filteredColoriAttivo = activeIndices.map(i => coloriAttivo[i]);

            renderPatrimonialeChart(attivoCtx, filteredAttivoLabels, filteredAttivoData, filteredColoriAttivo);
            createExternalLabels(`attivoLegend-${company.id}`, filteredAttivoLabels, filteredAttivoData, filteredColoriAttivo);
        }

        // --- Passivo ---
        const passivoCtx = document.getElementById(`passivoChart-${company.id}`);
        if (passivoCtx) {
            const vociAtLevel = getVociAtLevel(statoPatrimonialeVoci.passivo.voci, currentPatrimonialeLevel);

            const passivoData = vociAtLevel.map(v => {
                return getValoreGerarchico(company.statoPatrimoniale, v);
            });

            const passivoLabels = vociAtLevel.map(v => v.label.split(') ')[1] || v.label);
            const coloriPassivo = statoPatrimonialeVoci.passivo.colori.slice(0, passivoLabels.length);

            const activeIndices = passivoData.map((v, i) => v > 0 ? i : -1).filter(i => i !== -1);
            const filteredPassivoData = activeIndices.map(i => passivoData[i]);
            const filteredPassivoLabels = activeIndices.map(i => passivoLabels[i]);
            const filteredColoriPassivo = activeIndices.map(i => coloriPassivo[i]);

            renderPatrimonialeChart(passivoCtx, filteredPassivoLabels, filteredPassivoData, filteredColoriPassivo);
            createExternalLabels(`passivoLegend-${company.id}`, filteredPassivoLabels, filteredPassivoData, filteredColoriPassivo);
        }
    });
}

// Funzioni Helper per Gerarchia Grafici

function getVociAtLevel(voci, targetLevel, currentLevel = 1) {
    if (currentLevel === targetLevel) {
        return voci.filter(v => !v.isGrandTotal && !v.isTotal);
    }

    let result = [];
    voci.forEach(v => {
        if (v.subItems && v.subItems.length > 0) {
            result = result.concat(getVociAtLevel(v.subItems, targetLevel, currentLevel + 1));
        } else if (currentLevel < targetLevel) {
            // Se non ha più figli ma non abbiamo raggiunto il target, prendiamo lui come foglia se non è un totale
            if (!v.isGrandTotal && !v.isTotal) result.push(v);
        }
    });
    return result;
}

function getValoreGerarchico(data, voce) {
    // Prova valore diretto (spesso i totali di gruppo sono presenti in XBRL)
    let val = data[voce.key];

    // Se non c'è o è 0, e ha figli, somma i figli
    if ((val === undefined || val === 0) && voce.subItems) {
        return voce.subItems.reduce((acc, sub) => acc + getValoreGerarchico(data, sub), 0);
    }

    return val || 0;
}

function renderPatrimonialeChart(ctx, labels, data, colors) {
    // Calcola il totale per le percentuali
    const total = data.reduce((a, b) => a + b, 0);
    const isBar = currentPatrimonialeChartType === 'bar';

    // Se è un istogramma, usiamo un plugin datalabels diverso o configurazione diversa
    new Chart(ctx, {
        type: currentPatrimonialeChartType,
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderColor: '#ffffff',
                borderWidth: isBar ? 0 : 2,
                borderRadius: isBar ? 4 : 0,
                barThickness: isBar ? 25 : undefined
            }]
        },
        plugins: [ChartDataLabels],
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: isBar ? { top: 60, right: 30, left: 30, bottom: 60 } : { top: 30, bottom: 30, left: 30, right: 30 }
            },
            indexAxis: isBar ? 'x' : 'x', // Invertiamo: voci su ascisse (X), valori su ordinate (Y)
            scales: isBar ? {
                x: {
                    display: true,
                    grid: { display: false },
                    ticks: {
                        font: { size: 12, weight: 700 },
                        maxRotation: 45,
                        minRotation: 45
                    }
                },
                y: {
                    display: true,
                    grid: { display: false },
                    ticks: {
                        font: { size: 12, weight: 700 },
                        callback: value => '€' + (value / 1000).toFixed(0) + 'k'
                    }
                }
            } : {},
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const value = context.raw;
                            const percentage = ((value / total) * 100).toFixed(1) + '%';
                            return `${context.label}: € ${(value / 1000).toFixed(0)}k (${percentage})`;
                        }
                    }
                },
                datalabels: {
                    anchor: isBar ? 'end' : 'center',
                    align: isBar ? 'end' : 'center',
                    offset: isBar ? 8 : 0,
                    color: isBar ? '#4b5563' : '#ffffff',
                    font: {
                        size: 14,
                        weight: 700
                    },
                    textStrokeColor: isBar ? 'transparent' : 'rgba(0, 0, 0, 0.7)',
                    textStrokeWidth: isBar ? 0 : 3,
                    textAlign: 'center',
                    formatter: (value, context) => {
                        const label = labels[context.dataIndex];
                        const percentage = ((value / total) * 100).toFixed(1) + '%';
                        const valK = (value / 1000).toFixed(0) + 'k';
                        if (isBar) {
                            return [`€${valK}`, `(${percentage})`];
                        }
                        return [label, `€${valK}`, `(${percentage})`];
                    },
                    display: (context) => {
                        // Nascondi se il valore è troppo piccolo per non affollare
                        return context.dataset.data[context.dataIndex] > total * 0.02;
                    },
                    // Evita sovrapposizioni e forza all'esterno
                    clamp: true
                }
            }
        }
    });
}

function createExternalLabels(containerId, labels, data, colors) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const total = data.reduce((a, b) => a + b, 0);

    let html = '';
    labels.forEach((label, i) => {
        const value = data[i];
        const percent = ((value / total) * 100).toFixed(1);

        html += `
            <div class="legend-item" style="display: flex; align-items: flex-start; margin-bottom: 0.5rem; font-size: 0.75rem;">
                <div style="width: 10px; height: 10px; background-color: ${colors[i]}; margin-top: 3px; border-radius: 2px; flex-shrink: 0;"></div>
                <div style="margin-left: 0.4rem; flex: 1; overflow: hidden;">
                    <div style="font-weight: 500; color: #374151; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${label}">${label}</div>
                    <div style="color: #6b7280; font-size: 0.7rem;">€ ${(value / 1000).toFixed(0)}k (${percent}%)</div>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
    container.style.display = 'grid';
    container.style.gridTemplateColumns = '1fr 1fr';
    container.style.gap = '0.5rem';
    container.style.marginTop = '2.5rem';
}

function changePatrimonialeLevel(level) {
    currentPatrimonialeLevel = level;

    // Aggiorna classi bottoni
    [1, 2, 3].forEach(l => {
        const btn = document.getElementById(`btn-level-${l}`);
        if (btn) {
            if (l === level) btn.classList.add('active');
            else btn.classList.remove('active');
        }
    });

    updatePatrimonialeGrafici();
}

function changePatrimonialeChartType(type) {
    currentPatrimonialeChartType = type;
    updatePatrimonialeGrafici(); // Rerender
}

function changeVisualizzazionePatrimoniale(tipo) {
    tipoVisualizzazionePatrimoniale = tipo;
    saveSelectionState();
    updatePatrimonialeGrafici();
}

function populatePatrimonialeItemSelect() {
    const select = document.getElementById('patrimonialeItemSelect');
    if (!select) return;

    if (select.options.length > 0) return; // Already populated

    let optionsHtml = '';

    // Helper function to recursively add items
    const addVoce = (voce, depth = 0) => {
        const indent = '&nbsp;'.repeat(depth * 4);
        optionsHtml += `<option value="${voce.key}">${indent}${voce.label}</option>`;
        if (voce.expandable && voce.subItems) {
            voce.subItems.forEach(sub => addVoce(sub, depth + 1));
        }
    };

    optionsHtml += '<optgroup label="ATTIVO">';
    statoPatrimonialeVoci.attivo.voci.forEach(v => addVoce(v));
    optionsHtml += '</optgroup>';

    optionsHtml += '<optgroup label="PASSIVO">';
    statoPatrimonialeVoci.passivo.voci.forEach(v => addVoce(v));
    optionsHtml += '</optgroup>';

    select.innerHTML = optionsHtml;
    select.value = currentPatrimonialeItem;
}

function changePatrimonialeComparativaItem(item) {
    currentPatrimonialeItem = item;
    saveSelectionState();
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );
    updatePatrimonialeComparativaCharts(filteredCompanies);
}

function updatePatrimonialeComparativaCharts(companiesInput) {
    const canvas = document.getElementById('patrimonialeComparativaChart');
    if (!canvas) return;

    populatePatrimonialeItemSelect();

    // Clone array to avoid mutating original
    let filteredCompanies = [...companiesInput];
    // Sort companies
    filteredCompanies.sort((a, b) => {
        if (currentSortOrder === 'anno') {
            return a.anno - b.anno || a.nome.localeCompare(b.nome);
        } else {
            return a.nome.localeCompare(b.nome) || a.anno - b.anno;
        }
    });

    const existingChart = Chart.getChart(canvas);
    if (existingChart) existingChart.destroy();

    const labels = filteredCompanies.map(c => [c.nome, `(${c.anno})`]);

    // Find the item label for the title
    const findLabel = (voci, key) => {
        for (const v of voci) {
            if (v.key === key) return v.label;
            if (v.subItems) {
                const found = findLabel(v.subItems, key);
                if (found) return found;
            }
        }
        return null;
    };
    const itemLabel = findLabel([...statoPatrimonialeVoci.attivo.voci, ...statoPatrimonialeVoci.passivo.voci], currentPatrimonialeItem) || currentPatrimonialeItem;

    const data = filteredCompanies.map(c => {
        // Use getValoreGerarchico to support macro-groups or items with sub-items
        const voceObj = { key: currentPatrimonialeItem, subItems: true }; // Dummy voce to trigger recursive sum if needed
        // find total voce object to pass to getValoreGerarchico
        const searchVoce = (voci, k) => {
            for (const v of voci) {
                if (v.key === k) return v;
                if (v.subItems) {
                    const found = searchVoce(v.subItems, k);
                    if (found) return found;
                }
            }
            return null;
        };
        const actualVoce = searchVoce([...statoPatrimonialeVoci.attivo.voci, ...statoPatrimonialeVoci.passivo.voci], currentPatrimonialeItem);

        return getValoreGerarchico(c.statoPatrimoniale, actualVoce || { key: currentPatrimonialeItem });
    });

    new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: itemLabel,
                data: data,
                backgroundColor: '#2563eb',
                borderColor: '#1e40af',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (context) => `€ ${context.raw.toLocaleString('it-IT')}`
                    }
                },
                datalabels: {
                    anchor: 'end',
                    align: 'top',
                    offset: 4,
                    formatter: (v) => `€ ${(v / 1000).toFixed(0)}k`,
                    font: { weight: 700, size: 12 },
                    color: '#374151'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: (v) => `€ ${(v / 1000).toFixed(0)}k`
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
}


function updatePatrimonialeDettaglioCharts(companiesInput) {
    const container = document.getElementById('patrimonialeVociSelector');
    if (!container) return;

    if (container.children.length === 0) {
        // Popola inizialmente le voci con struttura a colonne e gerarchia
        const renderVoceSelector = (voci, cat, depth = 0) => {
            let html = '';
            voci.forEach(v => {
                const isMacro = v.expandable && v.subItems;
                html += `
                    <div class="checkbox-item nested-item-${depth} ${isMacro ? 'macro-group' : ''}" data-categoria="${cat}">
                        <input type="checkbox" id="pat-voce-${v.key}" value="${v.key}" 
                               ${vociPatrimonialiSelezionate.includes(v.key) ? 'checked' : ''} 
                               onchange="aggiornaPatrimonialeDettaglio()">
                        <label for="pat-voce-${v.key}">${v.label}</label>
                    </div>
                `;
                if (v.subItems) {
                    html += renderVoceSelector(v.subItems, cat, depth + 1);
                }
            });
            return html;
        };

        const headerButtons = (cat) => `
            <div class="level-btn-group">
                <button class="level-select-btn" onclick="selezionaVociLivello('${cat}', 1)">L1</button>
                <button class="level-select-btn" onclick="selezionaVociLivello('${cat}', 2)">L2</button>
                <button class="level-select-btn" onclick="selezionaVociLivello('${cat}', 3)">L3</button>
            </div>
        `;

        const attivoHtml = `
            <div class="selector-column" data-categoria="attivo">
                <div class="selector-header">
                    <span>🔵 Attivo</span>
                    ${headerButtons('attivo')}
                </div>
                ${renderVoceSelector(statoPatrimonialeVoci.attivo.voci, 'attivo')}
            </div>
        `;

        const passivoHtml = `
            <div class="selector-column" data-categoria="passivo">
                <div class="selector-header">
                    <span>🔴 Passivo</span>
                    ${headerButtons('passivo')}
                </div>
                ${renderVoceSelector(statoPatrimonialeVoci.passivo.voci, 'passivo')}
            </div>
        `;

        container.innerHTML = attivoHtml + passivoHtml;
    }

    renderPatrimonialeDettaglioDinamico(companiesInput);
}

function filtraPatrimonialeVoci(categoria) {
    const container = document.getElementById('patrimonialeVociSelector');
    if (!container) return;

    const items = container.querySelectorAll('.checkbox-item');
    items.forEach(item => {
        if (categoria === 'tutte' || item.dataset.categoria === categoria) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });

    const columns = container.querySelectorAll('.selector-column');
    columns.forEach(col => {
        if (categoria === 'tutte' || col.dataset.categoria === categoria) {
            col.style.display = 'flex';
        } else {
            col.style.display = 'none';
        }
    });

    // Aggiorna stile bottoni
    const btns = document.querySelectorAll('#patrimonialeDettaglioSection .chart-type-btn');
    btns.forEach(btn => {
        if (btn.textContent.toLowerCase() === categoria) btn.classList.add('active');
        else btn.classList.remove('active');
    });
}

function selezionaVociLivello(categoria, livello) {
    const container = document.getElementById('patrimonialeVociSelector');
    if (!container) return;

    // Deseleziona tutto nella categoria
    container.querySelectorAll(`.selector-column[data-categoria="${categoria}"] input`).forEach(cb => cb.checked = false);

    // Ottieni voci al livello specifico
    const targetVoci = getVociAtLevel(statoPatrimonialeVoci[categoria].voci, livello);
    const keys = targetVoci.map(v => v.key);

    // Seleziona quelle trovate
    keys.forEach(key => {
        const cb = document.getElementById(`pat-voce-${key}`);
        if (cb) cb.checked = true;
    });

    aggiornaPatrimonialeDettaglio();
}

function selezionaTutteVociPatrimoniali() {
    const container = document.getElementById('patrimonialeVociSelector');
    if (!container) return;
    container.querySelectorAll('input').forEach(cb => cb.checked = true);
    aggiornaPatrimonialeDettaglio();
}

function deselezionaTutteVociPatrimoniali() {
    const container = document.getElementById('patrimonialeVociSelector');
    if (!container) return;
    container.querySelectorAll('input').forEach(cb => cb.checked = false);
    aggiornaPatrimonialeDettaglio();
}

function selezionaVociDefaultPatrimoniali() {
    const def = ["Totale attivo", "Patrimonio netto"];
    const container = document.getElementById('patrimonialeVociSelector');
    if (!container) return;
    container.querySelectorAll('input').forEach(cb => {
        cb.checked = def.includes(cb.value);
    });
    aggiornaPatrimonialeDettaglio();
}

function aggiornaPatrimonialeDettaglio() {
    const container = document.getElementById('patrimonialeVociSelector');
    if (!container) return;
    const selected = Array.from(container.querySelectorAll('input:checked')).map(cb => cb.value);
    vociPatrimonialiSelezionate = selected;
    saveSelectionState();

    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );
    renderPatrimonialeDettaglioDinamico(filteredCompanies);
}

function renderPatrimonialeDettaglioDinamico(companiesInput) {
    const canvas = document.getElementById('patrimonialeDettaglioChart');
    if (!canvas) return;

    // Clone array to avoid mutating original
    let filteredCompanies = [...companiesInput];
    // Sort companies
    filteredCompanies.sort((a, b) => {
        if (currentSortOrder === 'anno') {
            return a.anno - b.anno || a.nome.localeCompare(b.nome);
        } else {
            return a.nome.localeCompare(b.nome) || a.anno - b.anno;
        }
    });

    const existingChart = Chart.getChart(canvas);
    if (existingChart) existingChart.destroy();

    const labels = filteredCompanies.map(c => [c.nome, `(${c.anno})`]);

    // Helper function to find the full 'voce' object
    const findVoce = (voci, key) => {
        for (const v of voci) {
            if (v.key === key) return v;
            if (v.subItems) {
                const found = findVoce(v.subItems, key);
                if (found) return found;
            }
        }
        return null;
    };

    // Pre-calculate totals for each company for percentage calculation
    const companyTotals = filteredCompanies.map(c => {
        return {
            id: c.id,
            attivo: getValoreGerarchico(c.statoPatrimoniale, { key: 'Totale attivo' }),
            passivo: getValoreGerarchico(c.statoPatrimoniale, { key: 'Totale passivo' }) ||
                getValoreGerarchico(c.statoPatrimoniale, { key: 'Totale passivo e patrimonio netto' })
        };
    });

    const datasets = vociPatrimonialiSelezionate.map((key, idx) => {
        const isPassivo = findVoce(statoPatrimonialeVoci.passivo.voci, key) !== null;
        const voce = findVoce([...statoPatrimonialeVoci.attivo.voci, ...statoPatrimonialeVoci.passivo.voci], key);
        const label = voce ? voce.label : key;
        const color = `hsl(${idx * 137.5 % 360}, 70%, 50%)`;

        return {
            label: label,
            isPassivo: isPassivo,
            data: filteredCompanies.map(c => {
                if (!voce) return 0;
                return getValoreGerarchico(c.statoPatrimoniale, voce);
            }),
            backgroundColor: color,
            borderColor: color,
            borderWidth: 1,
            borderRadius: 4
        };
    });

    new Chart(canvas, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { padding: 30 } },
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.dataset.label}: € ${context.raw.toLocaleString('it-IT')}`
                    }
                },
                datalabels: {
                    display: 'auto',
                    anchor: 'end',
                    align: 'top',
                    offset: 4,
                    formatter: (v, context) => {
                        const dataset = context.dataset;
                        const companyIdx = context.dataIndex;
                        const totals = companyTotals[companyIdx];
                        const total = dataset.isPassivo ? totals.passivo : totals.attivo;

                        const percentage = total > 0 ? ((v / total) * 100).toFixed(1) + '%' : '0%';
                        const valK = (v / 1000).toFixed(0) + 'k';

                        return [`€${valK}`, `(${percentage})`];
                    },
                    font: { weight: 700, size: 9 },
                    color: '#374151',
                    textAlign: 'center'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        font: { size: 11, weight: 600 },
                        callback: (v) => `€ ${(v / 1000).toFixed(0)}k`
                    }
                },
                x: {
                    ticks: {
                        font: { size: 11, weight: 600 }
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
}

// Global state variables for Conto Economico (now in state.js)

// --- Conto Economico Charts ---

function updateContoEconomicoGrafici() {
    // Aggiorna stato visualizzazione in base ai controlli (se presenti)
    // Qui assumiamo che updateContoEconomicoGrafici sia chiamata quando cambia tab o selezione

    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );

    // Sincronizza lo stato attivo dei pulsanti delle sottopagine
    document.querySelectorAll('#economico-grafici .chart-controls .chart-type-btn').forEach(btn => {
        const onclickAttr = btn.getAttribute('onclick') || '';
        if (onclickAttr.includes(`'${currentContoVisualizzazione}'`)) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    if (filteredCompanies.length === 0) return;

    // Aggiorna sezione principale in base al tipo visualizzazione corrente
    updateContoEconomicoGraficiByType();
}

function changeContoVisualizzazione(type) {
    currentContoVisualizzazione = type;
    saveSelectionState();

    updateContoEconomicoGrafici();
}

function changeSortOrder(order) {
    currentSortOrder = order;
    updateContoEconomicoGrafici();
}

function updateContoEconomicoGraficiByType() {
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );

    if (filteredCompanies.length === 0) return;

    const container = document.getElementById('contoEconomicoCharts');
    if (!container) return;

    // Nascondi tutto o pulisci
    container.innerHTML = '';
    container.classList.remove('hidden');

    if (currentContoVisualizzazione === 'comparativa') {
        updateContoComparativaCharts(filteredCompanies);
    } else if (currentContoVisualizzazione === 'dettaglio') {
        updateContoDettaglioCharts(filteredCompanies);
    } else if (currentContoVisualizzazione === 'utile-ebitda') {
        updateUtileEbitdaView(filteredCompanies);
    }
}

function updateUtileEbitdaView(companies) {
    const container = document.getElementById('contoEconomicoCharts');
    if (!container) return;

    container.innerHTML = `
        <div class="comparison-chart-container" style="margin-top: 1rem; position: relative;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem;">
                <div style="flex: 1;"></div>
                <h4 style="flex: 2; text-align: center; margin: 0;">Confronto Redditività (EBITDA / EBIT / Utile)</h4>
                <div style="flex: 1; display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem;">
                    <div class="sorting-controls" style="display: flex; gap: 1rem; background: #f3f4f6; padding: 0.5rem; border-radius: 0.4rem; font-size: 0.85rem;">
                        <label style="cursor: pointer; display: flex; align-items: center; gap: 0.3rem; margin: 0;">
                            <input type="radio" name="sortOrder" value="societa" ${currentSortOrder === 'societa' ? 'checked' : ''} 
                                   onchange="changeSortOrder('societa')">
                            Società
                        </label>
                        <label style="cursor: pointer; display: flex; align-items: center; gap: 0.3rem; margin: 0;">
                            <input type="radio" name="sortOrder" value="anno" ${currentSortOrder === 'anno' ? 'checked' : ''} 
                                   onchange="changeSortOrder('anno')">
                            Anno
                        </label>
                    </div>
                    <div class="chart-settings" style="display: flex; align-items: center; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600;">Visualizza:</label>
                        <select class="form-select form-select-sm" onchange="cambiaTipoVisualizzazioneRedditivita(this.value)" style="width: auto; font-size: 0.8rem; padding: 0.1rem 0.5rem;">
                            <option value="valori" ${tipoVisualizzazioneRedditivita === 'valori' ? 'selected' : ''}>Valori Assoluti (€)</option>
                            <option value="percentuali" ${tipoVisualizzazioneRedditivita === 'percentuali' ? 'selected' : ''}>% su Ricavi</option>
                        </select>
                    </div>
                    <div class="chart-settings" style="display: flex; align-items: center; gap: 0.5rem;">
                        <label style="font-size: 0.85rem; font-weight: 600;">Tipo:</label>
                        <select class="form-select form-select-sm" onchange="changeChartTypeRedditivita(this.value)" style="width: auto; font-size: 0.8rem; padding: 0.1rem 0.5rem;">
                            <option value="bar" ${currentChartTypeRedditivita === 'bar' ? 'selected' : ''}>Barre</option>
                            <option value="line" ${currentChartTypeRedditivita === 'line' ? 'selected' : ''}>Linee</option>
                            <option value="radar" ${currentChartTypeRedditivita === 'radar' ? 'selected' : ''}>Radar</option>
                        </select>
                    </div>
                </div>
            </div>
            
            <div class="comparison-chart-wrapper" style="height: 500px; background: white; padding: 1.5rem; border-radius: 0.5rem; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <canvas id="redditivitaComparisonChart"></canvas>
            </div>
            
            <div id="redditivitaLegend" class="legend-container" style="margin-top: 1.5rem; display: flex; justify-content: center; gap: 2.5rem; flex-wrap: wrap;"></div>
        </div>
    `;

    updateRedditivitaComparisonChart(companies);
}

function cambiaTipoVisualizzazioneRedditivita(type) {
    tipoVisualizzazioneRedditivita = type;
    saveSelectionState();
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );
    updateRedditivitaComparisonChart(filteredCompanies);
}

function changeChartTypeRedditivita(type) {
    currentChartTypeRedditivita = type;
    saveSelectionState();
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );
    updateRedditivitaComparisonChart(filteredCompanies);
}

function updateRedditivitaComparisonChart(companiesInput) {
    const chartCanvas = document.getElementById('redditivitaComparisonChart');
    if (!chartCanvas) return;

    // Clone array to avoid mutating original
    let companies = [...companiesInput];
    // Sort companies
    companies.sort((a, b) => {
        if (currentSortOrder === 'anno') {
            return a.anno - b.anno || a.nome.localeCompare(b.nome);
        } else {
            return a.nome.localeCompare(b.nome) || a.anno - b.anno;
        }
    });

    // Distruggi grafico precedente se esiste
    const existingChart = Chart.getChart(chartCanvas);
    if (existingChart) {
        existingChart.destroy();
    }

    const labels = companies.map(c => [c.nome, `(${c.anno})`]);

    const getRevenue = (c) => c.contoEconomico['Ricavi delle Vendite'] ||
        c.contoEconomico['Ricavi delle vendite e delle prestazioni'] || 1;

    const mapData = (values, companies) => {
        if (tipoVisualizzazioneRedditivita === 'percentuali') {
            return values.map((v, i) => (v / getRevenue(companies[i])) * 100);
        }
        return values;
    };

    const ebitdaDataRaw = companies.map(c => c.contoEconomico['EBITDA'] || 0);
    const ebitDataRaw = companies.map(c => c.contoEconomico['Differenza tra valore e costi della produzione'] || 0);
    const utileNettoDataRaw = companies.map(c => c.contoEconomico['Utile/Perdita Esercizio'] || c.contoEconomico['Utile (perdita) dell\'esercizio'] || 0);

    const ebitdaData = mapData(ebitdaDataRaw, companies);
    const ebitData = mapData(ebitDataRaw, companies);
    const utileNettoData = mapData(utileNettoDataRaw, companies);

    // Create Gradients
    const ctx2d = chartCanvas.getContext('2d');

    const gradEBITDA = ctx2d.createLinearGradient(0, 400, 0, 0);
    gradEBITDA.addColorStop(0, '#059669'); // Emerald 600
    gradEBITDA.addColorStop(1, '#34d399'); // Emerald 400

    const gradEBIT = ctx2d.createLinearGradient(0, 400, 0, 0);
    gradEBIT.addColorStop(0, '#d97706'); // Amber 600
    gradEBIT.addColorStop(1, '#fbbf24'); // Amber 400

    const gradUtile = ctx2d.createLinearGradient(0, 400, 0, 0);
    gradUtile.addColorStop(0, '#dc2626'); // Red 600
    gradUtile.addColorStop(1, '#f87171'); // Red 400

    const isLine = currentChartTypeRedditivita === 'line' || currentChartTypeRedditivita === 'radar';

    new Chart(chartCanvas, {
        type: currentChartTypeRedditivita,
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'EBITDA',
                    data: ebitdaData,
                    backgroundColor: isLine ? '#00c853' : '#00e676',
                    borderColor: '#00c853',
                    borderWidth: isLine ? 4 : 1,
                    pointRadius: isLine ? 5 : 0,
                    pointHoverRadius: isLine ? 8 : 0,
                    tension: isLine ? 0.4 : 0,
                    fill: currentChartTypeRedditivita === 'radar'
                },
                {
                    label: 'EBIT',
                    data: ebitData,
                    backgroundColor: isLine ? '#fbc02d' : '#fff176',
                    borderColor: '#fbc02d',
                    borderWidth: isLine ? 4 : 1,
                    pointRadius: isLine ? 5 : 0,
                    pointHoverRadius: isLine ? 8 : 0,
                    tension: isLine ? 0.4 : 0,
                    fill: currentChartTypeRedditivita === 'radar'
                },
                {
                    label: 'Utile Netto',
                    data: utileNettoData,
                    backgroundColor: isLine ? '#d50000' : '#ff1744',
                    borderColor: '#d50000',
                    borderWidth: isLine ? 4 : 1,
                    pointRadius: isLine ? 5 : 0,
                    pointHoverRadius: isLine ? 8 : 0,
                    tension: isLine ? 0.4 : 0,
                    fill: currentChartTypeRedditivita === 'radar'
                }
            ]
        },
        options: {
            maintainAspectRatio: false,
            layout: {
                padding: { top: 20, bottom: 0 }
            },
            plugins: {
                legend: { position: 'bottom', labels: { padding: 30 } },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const value = context.raw;
                            const valoreInMigliaia = (value / 1000).toFixed(1);
                            const ricavi = companies[context.dataIndex].contoEconomico['Ricavi delle Vendite'] ||
                                companies[context.dataIndex].contoEconomico['Ricavi delle vendite e delle prestazioni'] || 1;
                            const percentuale = ((value / ricavi) * 100).toFixed(1);
                            return [
                                `${context.dataset.label}: € ${value.toLocaleString('it-IT')}`,
                                `In migliaia: € ${valoreInMigliaia}k`,
                                `Margine su Ricavi: ${percentuale}%`
                            ];
                        }
                    }
                },
                datalabels: {
                    display: 'auto',
                    textAlign: 'center',
                    formatter: function (value, context) {
                        if (tipoVisualizzazioneRedditivita === 'percentuali') {
                            return value.toFixed(1) + '%';
                        }
                        const v = Math.abs(value / 1000).toFixed(0);
                        const ricavi = getRevenue(companies[context.dataIndex]);
                        const percentuale = ((value / ricavi) * 100).toFixed(1) + '%';
                        return v > 0 ? [`€ ${v}k`, percentuale] : '';
                    },
                    color: '#374151',
                    font: { weight: 700, size: 12 },
                    anchor: 'end', align: 'top', offset: 8,
                    textStrokeColor: '#ffffff',
                    textStrokeWidth: 2
                }
            },
            scales: currentChartTypeRedditivita === 'radar' ? {
                r: {
                    angleLines: { display: true },
                    suggestedMin: 0,
                    ticks: {
                        backdropColor: 'transparent',
                        font: { size: 10, weight: 700 },
                        callback: function (value) {
                            if (tipoVisualizzazioneRedditivita === 'percentuali') return value.toFixed(1) + '%';
                            return '€' + (value / 1000).toFixed(0) + 'k';
                        }
                    }
                }
            } : {
                y: {
                    beginAtZero: true,
                    grace: '20%',
                    title: {
                        display: true,
                        text: tipoVisualizzazioneRedditivita === 'percentuali' ? 'Margine % su Ricavi' : 'Valore (€)',
                        font: { size: 12, weight: 700 }
                    },
                    ticks: {
                        font: { size: 12, weight: 700 },
                        callback: function (value) {
                            if (tipoVisualizzazioneRedditivita === 'percentuali') return value.toFixed(1) + '%';
                            return '€ ' + (value / 1000).toFixed(0) + 'k';
                        }
                    }
                },
                x: {
                    offset: true,
                    ticks: {
                        font: { size: 12, weight: 700 }
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
    // Legenda custom rimossa per evitare duplicati e recuperare spazio
    const legendEl = document.getElementById('redditivitaLegend');
    if (legendEl) {
        legendEl.innerHTML = '';
        legendEl.style.display = 'none';
    }
}

function updateContoComparativaCharts(companies) {
    const container = document.getElementById('contoEconomicoCharts');
    if (!container) return;

    // Default voices if none selected
    if (!vociSelezionate || vociSelezionate.length === 0) {
        vociSelezionate = [
            'Ricavi delle vendite e delle prestazioni',
            'Totale valore della produzione',
            'Totale costi della produzione',
            'Differenza tra valore e costi della produzione',
            'Utile (perdita) dell\'esercizio'
        ];
    }

    container.innerHTML = `
        <div class="selection-panel">
            <div class="selection-header">
                <h4>Seleziona voci per il confronto</h4>
                <div class="btn-group">
                    <button class="btn btn-sm btn-outline-primary" onclick="selezionaTutteVociConfronto()">Tutte</button>
                    <button class="btn btn-sm btn-outline-primary" onclick="deselezionaVociConfronto()">Nessuna</button>
                    <button class="btn btn-sm btn-outline-primary" onclick="selezionaVociDefaultConfronto()">Default</button>
                </div>
            </div>
            <div class="checkbox-grid" id="confrontoVociSelector">
                ${tutteLeVoci.map(v => `
                    <label class="checkbox-item">
                        <input type="checkbox" value="${v.key}" 
                               ${vociSelezionate.includes(v.key) ? 'checked' : ''} 
                               onchange="toggleVoceConfronto(this.value)">
                        ${v.label}
                    </label>
                `).join('')}
            </div>
            <div class="chart-settings">
                <div class="setting-group">
                    <label>Visualizzazione:</label>
                    <select class="form-select form-select-sm" onchange="cambiaTipoVisualizzazioneConfronto(this.value)" style="width: auto;">
                        <option value="valori" ${tipoVisualizzazione === 'valori' ? 'selected' : ''}>Valori Assoluti (€)</option>
                        <option value="percentuali" ${tipoVisualizzazione === 'percentuali' ? 'selected' : ''}>% su Valore Produzione</option>
                    </select>
                </div>
                <div class="setting-group">
                    <label>Tipo Grafico:</label>
                    <select class="form-select form-select-sm" onchange="changeChartTypePersonalizzato(this.value)" style="width: auto;">
                        <option value="bar" ${currentChartTypePersonalizzato === 'bar' ? 'selected' : ''}>Barre</option>
                        <option value="line" ${currentChartTypePersonalizzato === 'line' ? 'selected' : ''}>Linee</option>
                        <option value="radar" ${currentChartTypePersonalizzato === 'radar' ? 'selected' : ''}>Radar</option>
                    </select>
                </div>
            </div>
        </div>

        <div class="chart-card">
            <h4>Confronto Personalizzato</h4>
            <div class="chart-wrapper">
                <canvas id="contoComparativoDinamicoChart"></canvas>
            </div>
            <div id="confrontoLegend" class="legend-container" style="margin-top: 1rem; display: flex; justify-content: center; gap: 1rem; flex-wrap: wrap;"></div>
        </div>
    `;

    renderContoComparativoDinamico(companies);
}

function renderContoComparativoDinamico(companies) {
    const canvas = document.getElementById('contoComparativoDinamicoChart');
    if (!canvas) return;

    const existingChart = Chart.getChart(canvas);
    if (existingChart) existingChart.destroy();

    const voices = tutteLeVoci.filter(v => vociSelezionate.includes(v.key));
    const labels = companies.map(c => [c.nome, `(${c.anno})`]);

    const datasets = voices.map((voice, idx) => {
        const isLine = currentChartTypePersonalizzato === 'line' || currentChartTypePersonalizzato === 'radar';
        const baseColor = voice.colore || `hsl(${idx * 137.5 % 360}, 70%, 50%)`;

        return {
            label: voice.label,
            data: companies.map(c => {
                let val = c.contoEconomico[voice.key] || 0;
                if (tipoVisualizzazione === 'percentuali') {
                    const tot = c.contoEconomico['Valore della produzione'] ||
                        c.contoEconomico['Totale valore della produzione'] || 1;
                    val = ((val / tot) * 100);
                }
                return val;
            }),
            backgroundColor: isLine ? baseColor : baseColor, // Points for line/radar, bars for bar
            borderColor: baseColor,
            borderWidth: isLine ? 4 : 1,
            pointRadius: isLine ? 5 : 0,
            pointHoverRadius: isLine ? 8 : 0,
            tension: isLine ? 0.4 : 0, // Fluid lines
            fill: currentChartTypePersonalizzato === 'radar' // Radar usually has fill optional, but let's keep it simple
        };
    });

    const ctx = canvas.getContext('2d');
    new Chart(ctx, {
        type: currentChartTypePersonalizzato,
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { top: 50, bottom: 30 }
            },
            plugins: {
                legend: { position: 'bottom', labels: { padding: 30 } },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            let label = context.dataset.label || '';
                            if (label) label += ': ';
                            if (tipoVisualizzazione === 'percentuali') {
                                label += context.raw.toFixed(1) + '%';
                            } else {
                                label += fmt(context.raw);
                            }
                            return label;
                        }
                    }
                },
                datalabels: {
                    display: 'auto', // Hides labels that overlap
                    textAlign: 'center',
                    formatter: (value, context) => {
                        const valK = '€' + (value / 1000).toFixed(0) + 'k';
                        if (tipoVisualizzazione === 'percentuali') return value.toFixed(1) + '%';

                        const c = companies[context.dataIndex];
                        const tot = c.contoEconomico['Valore della produzione'] ||
                            c.contoEconomico['Totale valore della produzione'] || 1;
                        const percentage = ((value / tot) * 100).toFixed(1) + '%';

                        return [valK, percentage];
                    },
                    color: '#4b5563',
                    font: { weight: 700, size: 12 },
                    anchor: 'end',
                    align: 'top',
                    offset: 8,
                    clip: false,
                    textStrokeColor: 'white',
                    textStrokeWidth: 2
                }
            },
            scales: currentChartTypePersonalizzato === 'radar' ? {
                r: {
                    angleLines: { display: true },
                    suggestedMin: 0,
                    ticks: {
                        backdropColor: 'transparent',
                        font: { size: 10, weight: 700 },
                        callback: function (value) {
                            if (tipoVisualizzazione === 'percentuali') return value + '%';
                            return '€' + (value / 1000).toFixed(0) + 'k';
                        }
                    }
                }
            } : {
                y: {
                    beginAtZero: true,
                    grace: '10%',
                    ticks: {
                        font: { size: 12, weight: 700 },
                        callback: function (value) {
                            if (tipoVisualizzazione === 'percentuali') return value + '%';
                            return '€' + (value / 1000).toFixed(0) + 'k';
                        }
                    }
                },
                x: {
                    offset: true,
                    ticks: {
                        font: { size: 12, weight: 700 }
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
}

function toggleVoceConfronto(key) {
    if (vociSelezionate.includes(key)) {
        vociSelezionate = vociSelezionate.filter(v => v !== key);
    } else {
        vociSelezionate.push(key);
    }
    saveSelectionState();
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );
    renderContoComparativoDinamico(filteredCompanies);
}

function cambiaTipoVisualizzazioneConfronto(type) {
    tipoVisualizzazione = type;
    saveSelectionState();
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );
    renderContoComparativoDinamico(filteredCompanies);
}

function changeChartTypePersonalizzato(type) {
    currentChartTypePersonalizzato = type;
    saveSelectionState();
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );
    renderContoComparativoDinamico(filteredCompanies);
}

function selezionaTutteVociConfronto() {
    vociSelezionate = tutteLeVoci.map(v => v.key);
    updateUIConfrontoSelector();
}

function deselezionaVociConfronto() {
    vociSelezionate = [];
    updateUIConfrontoSelector();
}

function selezionaVociDefaultConfronto() {
    vociSelezionate = [
        'Ricavi delle vendite e delle prestazioni',
        'Totale valore della produzione',
        'Totale costi della produzione',
        'Differenza tra valore e costi della produzione',
        'Utile (perdita) dell\'esercizio'
    ];
    updateUIConfrontoSelector();
}

function updateUIConfrontoSelector() {
    const container = document.getElementById('confrontoVociSelector');
    if (container) {
        const inputs = container.querySelectorAll('input');
        inputs.forEach(input => {
            input.checked = vociSelezionate.includes(input.value);
        });
    }
    saveSelectionState();
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );
    renderContoComparativoDinamico(filteredCompanies);
}


function updateContoSummary(companies) {
    // Implementazione placeholder
    // In un caso reale, aggiornerebbe una tabella di riepilogo
}

function updateContoDettaglioCharts(companies) {
    const container = document.getElementById('contoEconomicoCharts');
    if (!container) return;

    const vociDefault = ['Ricavi delle vendite e delle prestazioni', 'Per materie prime, sussidiarie, di consumo e di merci', 'Salari e stipendi',
        'Ammortamenti e svalutazioni', 'Differenza tra valore e costi della produzione', 'Utile (perdita) dell\'esercizio'];

    // Single company logic skipped for brevity, implementing comparison
    container.innerHTML = `
        <div class="chart-card">
            <h4>Confronto Dettagliato</h4>
             <div class="chart-controls">
                <button onclick="selezionaTutteVoci()">Tutte</button>
                <button onclick="deselezionaTutteVoci()">Nessuna</button>
                 <!-- More controls would go here -->
             </div>
             <div id="selettoreVoci" class="checkbox-group">
                <!-- Checkboxes generated dynamically -->
             </div>
            <div class="chart-wrapper">
                <canvas id="confrontoDettaglioChart"></canvas>
            </div>
            <div id="confrontoDettaglioLegend" class="legend-container"></div>
            <div id="tabellaDettaglioContainer">
                <table><tbody id="tabellaDettaglio"></tbody></table>
            </div>
        </div>
    `;

    // Rigenera checkbox voci
    const selettore = document.getElementById('selettoreVoci');
    if (selettore) {
        selettore.innerHTML = tutteLeVoci.map(voce => `
            <div class="checkbox-item" data-categoria="${voce.categoria}">
                <input type="checkbox" id="voce-${voce.key}" value="${voce.key}" 
                       ${vociDefault.includes(voce.key) ? 'checked' : ''} 
                       onchange="aggiornaConfrontoDettaglio()">
                <label for="voce-${voce.key}">${voce.label}</label>
            </div>
        `).join('');
    }

    vociSelezionate = vociDefault;
    aggiornaConfrontoDettaglio();
}

function aggiornaConfrontoDettaglio() {
    const checkboxes = document.querySelectorAll('#selettoreVoci input[type="checkbox"]:checked');
    vociSelezionate = Array.from(checkboxes).map(cb => cb.value);

    // Ricrea il grafico e tabella
    const filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(c.id) && selectedYears.includes(c.anno)
    );
    creaGraficoConfrontoDettaglio(filteredCompanies);
}

function creaGraficoConfrontoDettaglio(companies) {
    const ctx = document.getElementById('confrontoDettaglioChart');
    if (!ctx) return;

    const chart = Chart.getChart(ctx);
    if (chart) chart.destroy();

    const vociFiltrate = tutteLeVoci.filter(v => vociSelezionate.includes(v.key));
    if (vociFiltrate.length === 0) return;

    const labels = vociFiltrate.map(v => v.label);
    const datasets = companies.map((c, idx) => {
        const colors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6'];
        const data = vociFiltrate.map(v => c.contoEconomico[v.key] || 0);
        return {
            label: [c.nome, `(${c.anno})`],
            data: data,
            backgroundColor: params => (tipoGraficoConfronto === 'bar' ? colors[idx % 4] : 'rgba(0,0,0,0)'),
            borderColor: colors[idx % 4],
            borderWidth: 1
        };
    });

    new Chart(ctx, {
        type: tipoGraficoConfronto, // 'bar' by default
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { padding: 30 } }
            }
        }
    });

    aggiornaTabellaDettaglio(vociFiltrate, companies);
}

function aggiornaTabellaDettaglio(voci, companies) {
    const tbody = document.getElementById('tabellaDettaglio');
    if (!tbody) return;

    let html = '';
    voci.forEach(v => {
        html += `<tr><td>${v.label}</td>`;
        companies.forEach(c => {
            const val = c.contoEconomico[v.key] || 0;
            html += `<td>€ ${(val / 1000).toFixed(0)}k</td>`;
        });
        html += '</tr>';
    });
    tbody.innerHTML = html;
}



// Helpers for detail chart
function selezionaTutteVoci() {
    document.querySelectorAll('#selettoreVoci input').forEach(cb => cb.checked = true);
    aggiornaConfrontoDettaglio();
}
function deselezionaTutteVoci() {
    document.querySelectorAll('#selettoreVoci input').forEach(cb => cb.checked = false);
    aggiornaConfrontoDettaglio();
}
function selezionaVociDefault() {
    const def = ['Ricavi delle vendite e delle prestazioni', 'Utile (perdita) dell\'esercizio']; // Simplified
    document.querySelectorAll('#selettoreVoci input').forEach(cb => {
        cb.checked = def.includes(cb.value);
    });
    aggiornaConfrontoDettaglio();
}
function filtraVociPerCategoria(cat) {
    categoriaFiltro = cat;
    document.querySelectorAll('#selettoreVoci .checkbox-item').forEach(item => {
        if (cat === 'tutte') item.style.display = 'flex';
        else item.style.display = item.dataset.categoria === cat ? 'flex' : 'none';
    });
}
function cambiaTipoGraficoConfronto(type) {
    tipoGraficoConfronto = type;
    aggiornaConfrontoDettaglio();
}

// --- Indices & Rating Charts ---

function updateIndicesChart() {
    const canvas = document.getElementById('indicesChart');
    const select = document.getElementById('indicesChartSelect');
    const formulaContainer = document.getElementById('indicesChartFormula');
    if (!canvas || !select) return;

    const existingChart = Chart.getChart(canvas);
    if (existingChart) existingChart.destroy();

    const selectedIdx = select.value;
    let filteredCompanies = companies.filter(c =>
        selectedCompanies.includes(String(c.id))
    );

    if (filteredCompanies.length === 0) {
        if (formulaContainer) formulaContainer.innerHTML = 'Formula: <span style="font-weight: 600; color: #1f2937;">-</span>';
        return;
    }

    // Sort companies based on currentSortOrder
    filteredCompanies.sort((a, b) => {
        if (currentSortOrder === 'anno') {
            return a.anno - b.anno || a.nome.localeCompare(b.nome);
        } else {
            return a.nome.localeCompare(b.nome) || a.anno - b.anno;
        }
    });

    // Map select value to its category in IndicesModule
    const indexMapping = {
        'roe': 'redditivita', 'roi': 'redditivita', 'ros': 'redditivita', 'ebitdaMargin': 'redditivita',
        'currentRatio': 'liquidita', 'quickRatio': 'liquidita',
        'debtEquityRatio': 'solidita', 'equityRatio': 'solidita', 'fixedAssetCoverage': 'solidita',
        'assetTurnover': 'efficienza'
    };

    const cat = indexMapping[selectedIdx];
    const labels = filteredCompanies.map(c => [c.nome, `(${c.anno})`]);

    // Calculate first and update formula
    const firstIndici = IndicesModule.calculate(filteredCompanies[0]);
    if (formulaContainer && firstIndici[cat] && firstIndici[cat][selectedIdx]) {
        formulaContainer.innerHTML = `Formula: <span style="font-weight: 600; color: #1f2937;">${firstIndici[cat][selectedIdx].formula}</span>`;
    }

    const data = filteredCompanies.map(c => {
        const indici = IndicesModule.calculate(c);
        return indici[cat][selectedIdx].value;
    });

    const label = select.options[select.selectedIndex].text;
    const isPercent = select.options[select.selectedIndex].parentNode.label === 'Redditività' || selectedIdx === 'equityRatio';

    new Chart(canvas, {
        type: currentIndicesChartType,
        data: {
            labels: labels,
            datasets: [{
                label: label,
                data: data,
                backgroundColor: data.map((v, i) => {
                    const rating = IndicesModule.getRating(selectedIdx, v);
                    const colors = { 'red': '#ef4444', 'orange': '#f59e0b', 'green': '#10b981', 'blue': '#2563eb' };
                    return colors[rating.color] || '#6b7280';
                }),
                borderColor: data.map((v, i) => {
                    const rating = IndicesModule.getRating(selectedIdx, v);
                    const colors = { 'red': '#ef4444', 'orange': '#f59e0b', 'green': '#10b981', 'blue': '#2563eb' };
                    return colors[rating.color] || '#6b7280';
                }),
                borderWidth: currentIndicesChartType === 'line' ? 3 : 0,
                borderRadius: 4,
                fill: currentIndicesChartType === 'radar'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { top: 60, bottom: 20, left: 20, right: 20 }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    titleFont: { size: 14 },
                    bodyFont: { size: 14 },
                    callbacks: {
                        label: function (context) {
                            let val = context.raw;
                            return `${label}: ${isPercent ? val.toFixed(1) + '%' : val.toFixed(2)}`;
                        }
                    }
                },
                datalabels: {
                    display: true,
                    anchor: 'end',
                    align: 'top',
                    offset: 4,
                    formatter: (v) => isPercent ? v.toFixed(1) + '%' : v.toFixed(2),
                    font: { weight: 700, size: 16 },
                    color: '#374151',
                    textStrokeColor: 'white',
                    textStrokeWidth: 2
                }
            },
            scales: currentIndicesChartType === 'radar' ? {
                r: {
                    angleLines: { display: true },
                    suggestedMin: 0,
                    ticks: {
                        backdropColor: 'transparent',
                        font: { size: 10, weight: 700 },
                        callback: function (value) {
                            return isPercent ? value + '%' : value;
                        }
                    }
                }
            } : {
                y: {
                    beginAtZero: true,
                    ticks: {
                        font: { size: 14, weight: 700 },
                        callback: (v) => isPercent ? v + '%' : v
                    }
                },
                x: {
                    offset: true,
                    ticks: {
                        font: { size: 14, weight: 700 }
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
}

function changeIndicesSortOrder(order) {
    currentSortOrder = order;
    saveSelectionState();
    updateIndicesChart();
}

function changeIndicesChartType(type) {
    currentIndicesChartType = type;
    saveSelectionState();
    updateIndicesChart();
}



function updateContoDettaglioCharts(companies) {
    const container = document.getElementById('contoEconomicoCharts');
    if (!container) return;

    // For detail view, we show a standard set of important metrics
    const detailedKeys = [
        'Ricavi delle vendite e delle prestazioni',
        'Totale valore della produzione',
        'Costi per materie prime, sussidiarie, di consumo e di merci',
        'Costi per servizi',
        'Costi per il personale',
        'Ammortamenti e svalutazioni',
        'Totale costi della produzione',
        'Differenza tra valore e costi della produzione',
        'Utile (perdita) dell\'esercizio'
    ];

    container.innerHTML = `
        <div class="chart-card">
            <h4>Dettaglio Voci Economiche</h4>
            <div class="chart-wrapper" style="height: 600px;">
                <canvas id="contoDettaglioChart"></canvas>
            </div>
        </div>
    `;

    const ctx = document.getElementById('contoDettaglioChart').getContext('2d');

    // Dataset: One per Company
    const datasets = companies.map((c, idx) => {
        const color = `hsl(${idx * 100}, 60%, 50%)`;
        return {
            label: [c.nome, `(${c.anno})`],
            data: detailedKeys.map(key => c.contoEconomico[key] || 0),
            backgroundColor: color,
            borderColor: color,
            borderWidth: 1
        };
    });

    // Labels are the voices
    // We map keys to headers for display if possible, or use key
    // Simplification: using key as label or finding label in tutteLeVoci
    const labels = detailedKeys.map(key => {
        const v = tutteLeVoci.find(tv => tv.key === key);
        return v ? v.label : key;
    });

    new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { padding: 30 } },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return `${context.dataset.label}: € ${(context.raw / 1000).toFixed(0)}k`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { callback: v => '€' + (v / 1000).toFixed(0) + 'k' }
                }
            }
        }
    });
}

function getVociDefault() {
    // Helper to return objects for default selections
    return tutteLeVoci.filter(v => [
        'Ricavi delle vendite e delle prestazioni',
        'Utile (perdita) dell\'esercizio'
    ].includes(v.key));
}

function currencyFormat(num) {
    return '€';
}
