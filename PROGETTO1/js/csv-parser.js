// CSV/Excel Balance Sheet Parser
// Handles structured Italian balance sheets with accounting codes

function parseStructuredBalanceSheet(workbook) {
    console.log('[CSV] Inizio parsing bilancio strutturato...');

    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

    if (data.length < 10) {
        console.warn('[CSV] File troppo piccolo per essere un bilancio');
        return null;
    }

    // Struttura specifica dell'utente:
    // B2, C2 = Date (GG/MM/AAAA)
    // B3 = Nome società
    // Colonna A = Voci
    // Colonne B, C = Valori
    // Colonna E = Tassonomia (opzionale)

    let denominazione = 'Azienda Importata';
    let yearColumns = [];

    // Leggi B3 per il nome (riga 2, colonna 1 in array 0-indexed)
    if (data.length > 2 && data[2] && data[2][1]) {
        const b3Value = String(data[2][1]).trim();
        if (b3Value && b3Value.length > 3) {
            denominazione = b3Value;
            console.log(`[CSV] Denominazione da B3: ${denominazione} `);
        }
    }

    // Leggi B2 e C2 per le date (riga 1, colonne 1 e 2)
    if (data.length > 1 && data[1]) {
        [1, 2].forEach(colIndex => {
            const cellValue = data[1][colIndex];
            let year = null;

            if (cellValue) {
                const str = String(cellValue).trim();

                // Prova formato data Excel (numero seriale)
                if (typeof cellValue === 'number') {
                    const excelDate = XLSX.SSF.parse_date_code(cellValue);
                    if (excelDate && excelDate.y) {
                        year = excelDate.y;
                    }
                }

                // Prova formato GG/MM/AAAA o DD/MM/YYYY
                const dateMatch = str.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
                if (dateMatch) {
                    year = parseInt(dateMatch[3]);
                }

                // Prova solo anno AAAA
                const yearMatch = str.match(/\b(20[0-2][0-9])\b/);
                if (yearMatch) {
                    year = parseInt(yearMatch[1]);
                }

                if (year) {
                    yearColumns.push({ year, colIndex });
                    console.log(`[CSV] Anno ${year} trovato in colonna ${String.fromCharCode(65 + colIndex)} `);
                }
            }
        });
    }

    if (yearColumns.length === 0) {
        console.warn('[CSV] Nessun anno trovato in B2/C2');
        return null;
    }

    console.log(`[CSV] Trovati ${yearColumns.length} anni: `, yearColumns.map(y => y.year));

    // Mappa i dati per anno
    const companiesData = yearColumns.map(({ year, colIndex }) => {
        console.log(`[CSV] Elaborazione anno ${year} (colonna ${String.fromCharCode(65 + colIndex)})...`);

        const statoPatrimoniale = {
            attivo: {},
            passivo: {}
        };
        const contoEconomico = {};

        let currentSection = null;

        // Inizia dalla riga 4 (indice 3) per saltare header
        for (let i = 3; i < data.length; i++) {
            const row = data[i];
            if (!row || row.length < 2) continue;

            const description = String(row[0] || '').trim();
            const value = parseFloat(String(row[colIndex] || '0').replace(/[^\d.,-]/g, '').replace(/\./g, '').replace(',', '.')) || 0;
            const taxonomy = row[4] ? String(row[4]).trim() : ''; // Colonna E

            if (!description) continue;

            // Rileva sezione
            if (description.match(/^ATTIVO/i)) {
                currentSection = 'attivo';
                continue;
            } else if (description.match(/^PASSIVO/i)) {
                currentSection = 'passivo';
                continue;
            } else if (description.match(/^(CONTO ECONOMICO|VALORE DELLA PRODUZIONE)/i)) {
                currentSection = 'conto';
                continue;
            }

            // Usa la tassonomia se disponibile, altrimenti la descrizione
            const key = mapDescriptionToKey(description, taxonomy, currentSection);

            if (key && value !== 0) {
                if (currentSection === 'attivo') {
                    statoPatrimoniale.attivo[key] = value;
                } else if (currentSection === 'passivo') {
                    statoPatrimoniale.passivo[key] = value;
                } else if (currentSection === 'conto') {
                    contoEconomico[key] = value;
                }
                console.log(`[CSV] ${year} - "${description.substring(0, 50)}..." [${taxonomy.substring(0, 30)}] → ${key}: ${value}`);
            } else if (value !== 0) {
                // Log per voci non mappate con valore
                console.warn(`[CSV] ${year} - VOCE NON MAPPATA: "${description.substring(0, 60)}" [${taxonomy}] = ${value}`);
            }
        }

        return {
            anno: year,
            statoPatrimoniale,
            contoEconomico
        };
    });

    console.log(`[CSV] Parsing completato.${companiesData.length} anni estratti.`);
    return { companiesData, denominazione };
}

function mapDescriptionToKey(description, taxonomy, section) {
    const desc = description.toLowerCase();
    const tax = taxonomy.toLowerCase();

    // PRIORITÀ 1: Usa la tassonomia XBRL se disponibile
    if (tax && tax.includes('itcc-ci:')) {
        // Rimuovi il prefisso per il matching
        const cleanTax = tax.replace('itcc-ci:', '').replace(/\s+/g, '');

        // ATTIVO - Immobilizzazioni
        if (cleanTax.includes('totaleimmobilizzazioni') && !cleanTax.includes('immateriali') && !cleanTax.includes('materiali') && !cleanTax.includes('finanziarie')) return 'Immobilizzazioni';
        if (cleanTax.includes('totaleimmobilizzazioniimmateriali') || cleanTax === 'immobilizzazioniimmateriali') return 'Immobilizzazioni immateriali';
        if (cleanTax.includes('totaleimmobilizzazionimateriali') || cleanTax === 'immobilizzazionimateriali') return 'Immobilizzazioni materiali';
        if (cleanTax.includes('totaleimmobilizzazionifinanziarie') || cleanTax === 'immobilizzazionifinanziarie') return 'Immobilizzazioni finanziarie';

        // ATTIVO - Attivo circolante
        if (cleanTax.includes('totaleattivoCircolante') || cleanTax === 'attivoCircolante') return 'Attivo circolante';
        if (cleanTax.includes('totalerimanenze') || cleanTax === 'rimanenze') return 'Rimanenze';
        if (cleanTax.includes('totalecrediti') && !cleanTax.includes('clienti') && !cleanTax.includes('tributari')) return 'Crediti';
        if (cleanTax.includes('creditiversoclienti')) return 'Crediti verso clienti';
        if (cleanTax.includes('credititributari') || cleanTax.includes('crediticredititributari')) return 'Crediti tributari';
        if (cleanTax.includes('creditiversoaltri')) return 'Crediti verso altri';
        if (cleanTax.includes('totaledisponibilitaliquide')) return 'Disponibilità liquide';
        if (cleanTax === 'totaleattivo') return 'Totale attivo';
        if (cleanTax.includes('attivorate')) return 'Ratei e risconti attivi';

        // PASSIVO - Patrimonio netto
        if (cleanTax.includes('totalepatrimonionetto')) return 'Patrimonio netto';
        if (cleanTax.includes('patrimonionettocapitale') || cleanTax === 'capitale') return 'Capitale';
        if (cleanTax.includes('riservalegale')) return 'Riserva legale';
        if (cleanTax.includes('riserverivalutazione')) return 'Riserve di rivalutazione';
        if (cleanTax.includes('utileperditaesercizio')) return 'Utile (perdita) dell\'esercizio';

        // PASSIVO - Fondi e TFR
        if (cleanTax.includes('totalefondirischi')) return 'Fondi per rischi e oneri';
        if (cleanTax.includes('trattamentofine')) return 'Trattamento di fine rapporto';

        // PASSIVO - Debiti
        if (cleanTax === 'totaledebiti') return 'Debiti';
        if (cleanTax.includes('debitiversobanche') || cleanTax.includes('debitidebitiversobanche')) {
            if (desc.includes('entro') || cleanTax.includes('entroesercizio')) return 'Debiti verso banche entro esercizio successivo';
            if (desc.includes('oltre') || cleanTax.includes('oltreesercizio')) return 'Debiti verso banche oltre esercizio successivo';
            if (cleanTax.includes('totaledebitiversobanche')) return 'Debiti verso banche';
            return 'Debiti verso banche';
        }
        if (cleanTax.includes('debitiversoaltrifinanziatori') || cleanTax.includes('debitidebitiversoaltrifinanziatori')) {
            if (desc.includes('entro') || cleanTax.includes('entroesercizio')) return 'Debiti verso altri finanziatori entro esercizio successivo';
            if (desc.includes('oltre') || cleanTax.includes('oltreesercizio')) return 'Debiti verso altri finanziatori oltre esercizio successivo';
            return 'Debiti verso altri finanziatori';
        }
        if (cleanTax.includes('debitiversofornitori') || cleanTax.includes('debitidebitiversofornitori')) return 'Debiti verso fornitori';
        if (cleanTax.includes('debititributari') || cleanTax.includes('debitidebititributari')) return 'Debiti tributari';
        if (cleanTax.includes('debitiversoistituti') || cleanTax.includes('debitidebitiversoistituti')) return 'Debiti verso istituti di previdenza';
        if (cleanTax.includes('altridebiti') || cleanTax.includes('debitialtridebiti')) return 'Altri debiti';
        if (cleanTax.includes('acconti') && section === 'passivo') return 'Acconti passivi';

        if (cleanTax.includes('passivorate')) return 'Ratei e risconti passivi';
        if (cleanTax === 'totalepassivo') return 'Totale passivo';

        // CONTO ECONOMICO
        if (cleanTax.includes('ricavivendite') || cleanTax.includes('valoreproduzione ricavivendite')) return 'Ricavi delle vendite e delle prestazioni';
        if (cleanTax.includes('totalevaloreProduzione')) return 'Valore della produzione';
        if (cleanTax.includes('totalecostiproduzione')) return 'Costi della produzione';
        if (cleanTax.includes('differenzavaloreCosti')) return 'Differenza tra valore e costi della produzione';
        if (cleanTax.includes('risultatoprimaimposte')) return 'Risultato prima delle imposte';
        if (cleanTax.includes('utileperditaesercizio') && section === 'conto') return 'Utile (perdita) dell\'esercizio';
    }

    // PRIORITÀ 2: Fallback su descrizione (gestisce descrizioni con virgole)
    // Prendi solo la prima parte prima della virgola per matching più flessibile
    const descFirst = desc.split(',')[0].trim();

    if (descFirst.includes('immobilizzazioni immateriali')) return 'Immobilizzazioni immateriali';
    if (descFirst.includes('immobilizzazioni materiali')) return 'Immobilizzazioni materiali';
    if (descFirst.includes('immobilizzazioni finanziarie')) return 'Immobilizzazioni finanziarie';
    if (descFirst === 'immobilizzazioni') return 'Immobilizzazioni';
    if (descFirst.includes('attivo circolante')) return 'Attivo circolante';
    if (descFirst === 'rimanenze') return 'Rimanenze';
    if (descFirst.match(/\bcrediti\b/) && !descFirst.includes('clienti') && !descFirst.includes('tributari')) return 'Crediti';
    if (descFirst.includes('crediti verso clienti') || descFirst.includes('crediti v/clienti')) return 'Crediti verso clienti';
    if (descFirst.includes('crediti tributari')) return 'Crediti tributari';
    if (descFirst.includes('crediti verso altri')) return 'Crediti verso altri';
    if (descFirst.includes('totale attivo') || desc === 'totale attivo') return 'Totale attivo';

    // Passivo
    if (descFirst.includes('patrimonio netto')) return 'Patrimonio netto';
    if (descFirst.match(/\bcapitale\b/) && !descFirst.includes('circolante')) return 'Capitale';
    if (descFirst.includes('riserva legale')) return 'Riserva legale';
    if (descFirst.includes('utile') && desc.includes('esercizio') && section === 'passivo') return 'Utile (perdita) dell\'esercizio';
    if (descFirst.match(/\bdebiti\b/) && !descFirst.includes('banche') && !descFirst.includes('finanziatori')) return 'Debiti';
    if (descFirst.includes('debiti verso banche') || descFirst.includes('debiti v/banche')) {
        if (desc.includes('entro')) return 'Debiti verso banche entro esercizio successivo';
        if (desc.includes('oltre')) return 'Debiti verso banche oltre esercizio successivo';
        return 'Debiti verso banche';
    }
    if (descFirst.includes('debiti verso altri finanziatori')) {
        if (desc.includes('entro')) return 'Debiti verso altri finanziatori entro esercizio successivo';
        if (desc.includes('oltre')) return 'Debiti verso altri finanziatori oltre esercizio successivo';
        return 'Debiti verso altri finanziatori';
    }
    if (descFirst.includes('debiti verso fornitori') || descFirst.includes('debiti v/fornitori')) return 'Debiti verso fornitori';
    if (descFirst.includes('debiti tributari')) return 'Debiti tributari';
    if (descFirst.includes('debiti verso istituti') || descFirst.includes('previdenza')) return 'Debiti verso istituti di previdenza';
    if (descFirst.includes('altri debiti')) return 'Altri debiti';
    if (descFirst.includes('totale passivo') || desc === 'totale passivo') return 'Totale passivo';

    // Conto Economico
    if (descFirst.includes('ricavi') && (desc.includes('vendite') || desc.includes('prestazioni'))) return 'Ricavi delle vendite e delle prestazioni';
    if (descFirst.includes('valore') && desc.includes('produzione')) return 'Valore della produzione';
    if (descFirst.includes('costi') && desc.includes('produzione')) return 'Costi della produzione';
    if (descFirst.includes('differenza')) return 'Differenza tra valore e costi della produzione';
    if (descFirst.includes('risultato') && desc.includes('imposte')) return 'Risultato prima delle imposte';
    if (descFirst.includes('utile') && desc.includes('esercizio') && section === 'conto') return 'Utile (perdita) dell\'esercizio';

    return null;
}

// Aggiorna parseExcel per usare il nuovo parser
async function parseExcel(file) {
    console.log('[EXCEL] Lettura file Excel...');

    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                console.log('[EXCEL] Workbook caricato. Fogli:', workbook.SheetNames);

                // Prova prima il parser strutturato
                const structuredResult = parseStructuredBalanceSheet(workbook);
                if (structuredResult) {
                    resolve(structuredResult);
                    return;
                }

                // Fallback: parser generico (da implementare)
                console.warn('[EXCEL] Parser strutturato fallito, funzionalità generica non ancora implementata');
                resolve(null);

            } catch (error) {
                console.error('[EXCEL] Errore parsing:', error);
                reject(error);
            }
        };

        reader.onerror = () => reject(new Error('Errore lettura file'));
        reader.readAsArrayBuffer(file);
    });
}
