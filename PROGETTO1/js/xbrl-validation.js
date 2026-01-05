// XBRL Validation System
// Sistema di validazione pre-import per file XBRL

/**
 * Valida la struttura di un file XBRL prima dell'import
 * @param {Document} xmlDoc - Documento XML parsato
 * @returns {Object} Risultato validazione con errori, warning e statistiche
 */
function validateXBRLStructure(xmlDoc) {
    const validation = {
        isValid: true,
        errors: [],
        warnings: [],
        stats: {
            contextsFound: 0,
            yearsFound: [],
            instantContexts: 0,
            durationContexts: 0,
            totalElements: 0,
            dataCompleteness: 0,
            schemaType: 'unknown'
        },
        recommendations: []
    };

    try {
        // 1. Verifica presenza root element XBRL
        const xbrlRoot = xmlDoc.getElementsByTagName('xbrl');
        if (xbrlRoot.length === 0) {
            validation.errors.push('File non contiene elemento root <xbrl>');
            validation.isValid = false;
            return validation;
        }

        // 2. Verifica presenza contesti
        const contexts = xmlDoc.getElementsByTagName('context');
        validation.stats.contextsFound = contexts.length;

        if (contexts.length === 0) {
            validation.errors.push('Nessun contesto trovato nel file XBRL');
            validation.isValid = false;
            return validation;
        }

        if (contexts.length < 2) {
            validation.warnings.push('File contiene solo un contesto. Potrebbero mancare dati comparativi.');
        }

        // 3. Analizza contesti e rileva anni
        const yearsSet = new Set();
        let instantCount = 0;
        let durationCount = 0;

        for (let i = 0; i < contexts.length; i++) {
            const ctx = contexts[i];

            // Cerca instant o endDate
            const instantEl = ctx.querySelector('instant') || ctx.getElementsByTagNameNS('*', 'instant')[0];
            const endDateEl = ctx.querySelector('endDate') || ctx.getElementsByTagNameNS('*', 'endDate')[0];

            const dateStr = instantEl?.textContent?.trim() || endDateEl?.textContent?.trim();

            if (dateStr) {
                const year = parseInt(dateStr.split('-')[0]);
                if (!isNaN(year) && year > 1900 && year < 2100) {
                    yearsSet.add(year);
                }

                if (instantEl) instantCount++;
                if (endDateEl) durationCount++;
            }
        }

        validation.stats.yearsFound = Array.from(yearsSet).sort((a, b) => b - a);
        validation.stats.instantContexts = instantCount;
        validation.stats.durationContexts = durationCount;

        if (validation.stats.yearsFound.length === 0) {
            validation.errors.push('Nessun anno valido trovato nei contesti');
            validation.isValid = false;
        }

        if (validation.stats.yearsFound.length === 1) {
            validation.warnings.push('File contiene dati per un solo anno. Analisi comparativa limitata.');
        }

        // 4. Verifica presenza dati essenziali
        const allElements = xmlDoc.getElementsByTagName('*');
        validation.stats.totalElements = allElements.length;

        // Cerca elementi chiave
        const essentialTags = {
            'TotaleAttivo': false,
            'TotalePassivo': false,
            'PatrimonioNetto': false,
            'TotaleValoreProduzione': false,
            'UtilePerditaEsercizio': false
        };

        for (let i = 0; i < allElements.length; i++) {
            const localName = (allElements[i].localName || allElements[i].tagName.split(':').pop()).toLowerCase();

            for (const key in essentialTags) {
                if (localName === key.toLowerCase()) {
                    essentialTags[key] = true;
                }
            }
        }

        // Calcola completezza
        const foundCount = Object.values(essentialTags).filter(v => v).length;
        validation.stats.dataCompleteness = Math.round((foundCount / Object.keys(essentialTags).length) * 100);

        // Genera warning per dati mancanti
        for (const [tag, found] of Object.entries(essentialTags)) {
            if (!found) {
                validation.warnings.push(`Dato essenziale mancante: ${tag}`);
            }
        }

        // 5. Identifica schema/tipo bilancio
        const schemaRef = xmlDoc.querySelector('schemaRef');
        if (schemaRef) {
            const href = schemaRef.getAttribute('xlink:href') || schemaRef.getAttribute('href');
            if (href) {
                if (href.includes('abb')) {
                    validation.stats.schemaType = 'abbreviato';
                } else if (href.includes('ord')) {
                    validation.stats.schemaType = 'ordinario';
                } else {
                    validation.stats.schemaType = 'standard';
                }
            }
        }

        // 6. Verifica unità di misura
        const units = xmlDoc.getElementsByTagName('unit');
        let hasEUR = false;
        for (let i = 0; i < units.length; i++) {
            const measure = units[i].querySelector('measure');
            if (measure && measure.textContent.includes('EUR')) {
                hasEUR = true;
                break;
            }
        }

        if (!hasEUR) {
            validation.warnings.push('Nessuna unità EUR trovata. I valori potrebbero non essere in Euro.');
        }

        // 7. Genera raccomandazioni
        if (validation.stats.dataCompleteness < 60) {
            validation.recommendations.push('Completezza dati bassa. Verificare manualmente il file.');
        }

        if (validation.stats.yearsFound.length >= 3) {
            validation.recommendations.push(`File contiene ${validation.stats.yearsFound.length} anni. Analisi storica disponibile.`);
        }

        if (validation.stats.schemaType === 'abbreviato') {
            validation.recommendations.push('Schema abbreviato: alcuni dettagli potrebbero non essere disponibili.');
        }

        // 8. Validazione finale
        if (validation.errors.length > 0) {
            validation.isValid = false;
        }

        if (validation.stats.dataCompleteness < 40) {
            validation.errors.push('Completezza dati insufficiente per import affidabile');
            validation.isValid = false;
        }

    } catch (error) {
        validation.errors.push(`Errore durante validazione: ${error.message}`);
        validation.isValid = false;
    }

    return validation;
}

/**
 * Mostra report di validazione all'utente
 * @param {Object} validation - Risultato validazione
 * @returns {boolean} True se utente conferma import, false altrimenti
 */
function showValidationReport(validation) {
    let message = '<div style="text-align: left; max-width: 600px; margin: 0 auto;">';

    // Statistiche
    message += '<h3 style="margin-top: 0;">📊 Statistiche File</h3>';
    message += '<ul style="list-style: none; padding-left: 0;">';
    message += `<li>📅 <strong>Anni trovati:</strong> ${validation.stats.yearsFound.join(', ')}</li>`;
    message += `<li>📋 <strong>Contesti:</strong> ${validation.stats.contextsFound} (${validation.stats.instantContexts} instant, ${validation.stats.durationContexts} duration)</li>`;
    message += `<li>📄 <strong>Schema:</strong> ${validation.stats.schemaType}</li>`;
    message += `<li>✅ <strong>Completezza:</strong> ${validation.stats.dataCompleteness}%</li>`;
    message += '</ul>';

    // Errori
    if (validation.errors.length > 0) {
        message += '<h3 style="color: #dc2626;">❌ Errori</h3>';
        message += '<ul style="color: #dc2626;">';
        validation.errors.forEach(err => {
            message += `<li>${err}</li>`;
        });
        message += '</ul>';
    }

    // Warning
    if (validation.warnings.length > 0) {
        message += '<h3 style="color: #f59e0b;">⚠️ Avvisi</h3>';
        message += '<ul style="color: #f59e0b;">';
        validation.warnings.forEach(warn => {
            message += `<li>${warn}</li>`;
        });
        message += '</ul>';
    }

    // Raccomandazioni
    if (validation.recommendations.length > 0) {
        message += '<h3 style="color: #3b82f6;">💡 Raccomandazioni</h3>';
        message += '<ul style="color: #3b82f6;">';
        validation.recommendations.forEach(rec => {
            message += `<li>${rec}</li>`;
        });
        message += '</ul>';
    }

    message += '</div>';

    // Mostra modal con report
    const modal = document.getElementById('customModal');
    const title = document.getElementById('modalTitle');
    const body = document.querySelector('.modal-body p');

    if (validation.isValid) {
        title.textContent = '✅ Validazione Completata';
        title.style.color = '#059669';
    } else {
        title.textContent = '❌ Validazione Fallita';
        title.style.color = '#dc2626';
    }

    body.innerHTML = message;
    modal.classList.remove('hidden');

    return validation.isValid;
}

/**
 * Genera report testuale di validazione per console
 * @param {Object} validation - Risultato validazione
 */
function logValidationReport(validation) {
    console.log('═══════════════════════════════════════════════════════');
    console.log('📋 REPORT VALIDAZIONE XBRL');
    console.log('═══════════════════════════════════════════════════════');

    console.log('\n📊 STATISTICHE:');
    console.log(`   Anni trovati: ${validation.stats.yearsFound.join(', ')}`);
    console.log(`   Contesti: ${validation.stats.contextsFound} (${validation.stats.instantContexts} instant, ${validation.stats.durationContexts} duration)`);
    console.log(`   Schema: ${validation.stats.schemaType}`);
    console.log(`   Elementi totali: ${validation.stats.totalElements}`);
    console.log(`   Completezza dati: ${validation.stats.dataCompleteness}%`);

    if (validation.errors.length > 0) {
        console.log('\n❌ ERRORI:');
        validation.errors.forEach((err, i) => {
            console.log(`   ${i + 1}. ${err}`);
        });
    }

    if (validation.warnings.length > 0) {
        console.log('\n⚠️ AVVISI:');
        validation.warnings.forEach((warn, i) => {
            console.log(`   ${i + 1}. ${warn}`);
        });
    }

    if (validation.recommendations.length > 0) {
        console.log('\n💡 RACCOMANDAZIONI:');
        validation.recommendations.forEach((rec, i) => {
            console.log(`   ${i + 1}. ${rec}`);
        });
    }

    console.log('\n═══════════════════════════════════════════════════════');
    console.log(`RISULTATO: ${validation.isValid ? '✅ VALIDO' : '❌ NON VALIDO'}`);
    console.log('═══════════════════════════════════════════════════════\n');
}

// Export per uso in altri moduli
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateXBRLStructure,
        showValidationReport,
        logValidationReport
    };
}
