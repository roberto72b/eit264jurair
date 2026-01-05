// Data Validation System
// Sistema di validazione della coerenza matematica dei dati finanziari

/**
 * Configurazione delle regole di validazione per lo Stato Patrimoniale
 * Ogni regola definisce come calcolare un totale e quali voci devono sommare
 */
const statoPatrimonialeValidationRules = {
    attivo: [
        // A) Crediti verso soci
        {
            total: 'Crediti verso soci per versamenti ancora dovuti',
            components: [
                'Crediti verso soci - Parte già richiamata',
                'Crediti verso soci - Parte da richiamare'
            ],
            optional: true
        },
        
        // B.I) Immobilizzazioni immateriali
        {
            total: 'Immobilizzazioni immateriali',
            components: [
                'Costi di impianto e di ampliamento',
                'Costi di sviluppo',
                'Diritti di brevetto industriale',
                'Concessioni, licenze, marchi',
                'Avviamento',
                'Immobilizzazioni immateriali in corso e acconti',
                'Altre immobilizzazioni immateriali'
            ]
        },
        
        // B.II) Immobilizzazioni materiali
        {
            total: 'Immobilizzazioni materiali',
            components: [
                'Terreni e fabbricati',
                'Impianti e macchinario',
                'Attrezzature industriali e commerciali',
                'Altri beni materiali',
                'Immobilizzazioni materiali in corso e acconti'
            ]
        },
        
        // B.III.1) Partecipazioni
        {
            total: 'Partecipazioni',
            components: [
                'Partecipazioni imprese controllate',
                'Partecipazioni imprese collegate',
                'Partecipazioni imprese controllanti',
                'Partecipazioni imprese sottoposte al controllo delle controllanti',
                'Altre partecipazioni'
            ]
        },
        
        // B.III.2) Crediti immobilizzazioni - verso controllate
        {
            total: 'Crediti verso imprese controllate',
            components: [
                'Crediti verso imprese controllate entro esercizio successivo',
                'Crediti verso imprese controllate oltre esercizio successivo'
            ],
            optional: true
        },
        
        // B.III.2) Crediti immobilizzazioni - verso collegate
        {
            total: 'Crediti verso imprese collegate',
            components: [
                'Crediti verso imprese collegate entro esercizio successivo',
                'Crediti verso imprese collegate oltre esercizio successivo'
            ],
            optional: true
        },
        
        // B.III.2) Crediti immobilizzazioni - verso controllanti
        {
            total: 'Crediti verso controllanti',
            components: [
                'Crediti verso controllanti entro esercizio successivo',
                'Crediti verso controllanti oltre esercizio successivo'
            ],
            optional: true
        },
        
        // B.III.2) Crediti immobilizzazioni - verso sottoposte
        {
            total: 'Crediti verso imprese sottoposte al controllo delle controllanti',
            components: [
                'Crediti verso imprese sottoposte entro esercizio successivo',
                'Crediti verso imprese sottoposte oltre esercizio successivo'
            ],
            optional: true
        },
        
        // B.III.2) Crediti immobilizzazioni - verso altri
        {
            total: 'Crediti verso altri immobilizzazioni',
            components: [
                'Crediti verso altri entro esercizio successivo',
                'Crediti verso altri oltre esercizio successivo'
            ],
            optional: true
        },
        
        // B.III) Immobilizzazioni finanziarie
        {
            total: 'Immobilizzazioni finanziarie',
            components: [
                'Partecipazioni',
                'Crediti immobilizzazioni',
                'Altri titoli immobilizzazioni',
                'Strumenti finanziari derivati attivi immobilizzazioni'
            ]
        },
        
        // B) Immobilizzazioni totali
        {
            total: 'Immobilizzazioni',
            components: [
                'Immobilizzazioni immateriali',
                'Immobilizzazioni materiali',
                'Immobilizzazioni finanziarie'
            ]
        },
        
        // C.I) Rimanenze
        {
            total: 'Rimanenze',
            components: [
                'Materie prime, sussidiarie e di consumo',
                'Prodotti in corso di lavorazione e semilavorati',
                'Lavori in corso su ordinazione',
                'Prodotti finiti e merci',
                'Acconti rimanenze',
                'Immobilizzazioni materiali destinate alla vendita'
            ]
        },
        
        // C.II) Crediti circolante - verso clienti
        {
            total: 'Crediti verso clienti circolante',
            components: [
                'Crediti verso clienti entro esercizio successivo',
                'Crediti verso clienti oltre esercizio successivo'
            ]
        },
        
        // C.II) Crediti circolante - verso controllate
        {
            total: 'Crediti verso imprese controllate circolante',
            components: [
                'Crediti verso imprese controllate circolante entro esercizio successivo',
                'Crediti verso imprese controllate circolante oltre esercizio successivo'
            ],
            optional: true
        },
        
        // C.II) Crediti circolante - verso collegate
        {
            total: 'Crediti verso imprese collegate circolante',
            components: [
                'Crediti verso imprese collegate circolante entro esercizio successivo',
                'Crediti verso imprese collegate circolante oltre esercizio successivo'
            ],
            optional: true
        },
        
        // C.II) Crediti circolante - verso controllanti
        {
            total: 'Crediti verso controllanti circolante',
            components: [
                'Crediti verso controllanti circolante entro esercizio successivo',
                'Crediti verso controllanti circolante oltre esercizio successivo'
            ],
            optional: true
        },
        
        // C.II) Crediti circolante - verso sottoposte
        {
            total: 'Crediti verso imprese sottoposte circolante',
            components: [
                'Crediti verso imprese sottoposte circolante entro esercizio successivo',
                'Crediti verso imprese sottoposte circolante oltre esercizio successivo'
            ],
            optional: true
        },
        
        // C.II) Crediti circolante - tributari
        {
            total: 'Crediti tributari circolante',
            components: [
                'Crediti tributari entro esercizio successivo',
                'Crediti tributari oltre esercizio successivo'
            ],
            optional: true
        },
        
        // C.II) Crediti circolante - verso altri
        {
            total: 'Crediti verso altri circolante',
            components: [
                'Crediti verso altri circolante entro esercizio successivo',
                'Crediti verso altri circolante oltre esercizio successivo'
            ],
            optional: true
        },
        
        // C.III) Attività finanziarie non immobilizzazioni
        {
            total: 'Attività finanziarie non immobilizzazioni',
            components: [
                'Partecipazioni in imprese controllate circolante',
                'Partecipazioni in imprese collegate circolante',
                'Partecipazioni in imprese controllanti circolante',
                'Partecipazioni in imprese sottoposte circolante',
                'Altre partecipazioni circolante',
                'Strumenti finanziari derivati attivi circolante',
                'Altri titoli circolante',
                'Attività finanziarie per gestione tesoreria'
            ],
            optional: true
        },
        
        // C.IV) Disponibilità liquide
        {
            total: 'Disponibilità liquide',
            components: [
                'Depositi bancari e postali',
                'Assegni',
                'Danaro e valori in cassa'
            ]
        },
        
        // C) Attivo circolante
        {
            total: 'Attivo circolante',
            components: [
                'Rimanenze',
                'Crediti attivo circolante',
                'Attività finanziarie non immobilizzazioni',
                'Disponibilità liquide'
            ]
        },
        
        // Totale Attivo
        {
            total: 'Totale attivo',
            components: [
                'Crediti verso soci per versamenti ancora dovuti',
                'Immobilizzazioni',
                'Attivo circolante',
                'Ratei e risconti attivi'
            ]
        }
    ],
    
    passivo: [
        // A) Patrimonio netto - Altre riserve
        {
            total: 'Altre riserve',
            components: [
                'Riserva straordinaria',
                'Riserva da deroghe ex articolo 2423 codice civile',
                'Riserva azioni (quote) della società controllante',
                'Riserva da rivalutazione delle partecipazioni',
                'Versamenti in conto aumento di capitale',
                'Versamenti in conto futuro aumento di capitale',
                'Versamenti in conto capitale',
                'Versamenti a copertura perdite',
                'Riserva da riduzione capitale sociale',
                'Riserva avanzo di fusione',
                'Riserva per utili su cambi non realizzati',
                'Riserva da conguaglio utili in corso',
                'Varie altre riserve'
            ],
            optional: true
        },
        
        // A) Patrimonio netto
        {
            total: 'Patrimonio netto',
            components: [
                'Capitale',
                'Riserva da soprapprezzo delle azioni',
                'Riserve di rivalutazione',
                'Riserva legale',
                'Riserve statutarie',
                'Altre riserve',
                'Riserva per operazioni di copertura dei flussi finanziari attesi',
                'Utili (perdite) portati a nuovo',
                'Utile (perdita) dell\'esercizio',
                'Perdita ripianata nell\'esercizio',
                'Riserva negativa per azioni proprie in portafoglio'
            ]
        },
        
        // B) Fondi per rischi e oneri
        {
            total: 'Fondi per rischi e oneri',
            components: [
                'Fondi per trattamento di quiescenza',
                'Fondi per imposte, anche differite',
                'Strumenti finanziari derivati passivi',
                'Altri fondi per rischi e oneri'
            ],
            optional: true
        },
        
        // D) Debiti - Obbligazioni
        {
            total: 'Obbligazioni',
            components: [
                'Obbligazioni entro esercizio successivo',
                'Obbligazioni oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - Obbligazioni convertibili
        {
            total: 'Obbligazioni convertibili',
            components: [
                'Obbligazioni convertibili entro esercizio successivo',
                'Obbligazioni convertibili oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - verso soci
        {
            total: 'Debiti verso soci per finanziamenti',
            components: [
                'Debiti verso soci entro esercizio successivo',
                'Debiti verso soci oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - verso banche
        {
            total: 'Debiti verso banche',
            components: [
                'Debiti verso banche entro esercizio successivo',
                'Debiti verso banche oltre esercizio successivo'
            ]
        },
        
        // D) Debiti - verso altri finanziatori
        {
            total: 'Debiti verso altri finanziatori',
            components: [
                'Debiti verso altri finanziatori entro esercizio successivo',
                'Debiti verso altri finanziatori oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - Acconti
        {
            total: 'Acconti passivi',
            components: [
                'Acconti passivi entro esercizio successivo',
                'Acconti passivi oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - verso fornitori
        {
            total: 'Debiti verso fornitori',
            components: [
                'Debiti verso fornitori entro esercizio successivo',
                'Debiti verso fornitori oltre esercizio successivo'
            ]
        },
        
        // D) Debiti - titoli di credito
        {
            total: 'Debiti rappresentati da titoli di credito',
            components: [
                'Debiti titoli di credito entro esercizio successivo',
                'Debiti titoli di credito oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - verso controllate
        {
            total: 'Debiti verso imprese controllate',
            components: [
                'Debiti verso imprese controllate entro esercizio successivo',
                'Debiti verso imprese controllate oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - verso collegate
        {
            total: 'Debiti verso imprese collegate',
            components: [
                'Debiti verso imprese collegate entro esercizio successivo',
                'Debiti verso imprese collegate oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - verso controllanti
        {
            total: 'Debiti verso controllanti',
            components: [
                'Debiti verso controllanti entro esercizio successivo',
                'Debiti verso controllanti oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - verso sottoposte
        {
            total: 'Debiti verso imprese sottoposte al controllo delle controllanti',
            components: [
                'Debiti verso imprese sottoposte entro esercizio successivo',
                'Debiti verso imprese sottoposte oltre esercizio successivo'
            ],
            optional: true
        },
        
        // D) Debiti - tributari
        {
            total: 'Debiti tributari',
            components: [
                'Debiti tributari entro esercizio successivo',
                'Debiti tributari oltre esercizio successivo'
            ]
        },
        
        // D) Debiti - verso istituti previdenza
        {
            total: 'Debiti verso istituti di previdenza',
            components: [
                'Debiti verso istituti di previdenza entro esercizio successivo',
                'Debiti verso istituti di previdenza oltre esercizio successivo'
            ]
        },
        
        // D) Debiti - altri
        {
            total: 'Altri debiti',
            components: [
                'Altri debiti entro esercizio successivo',
                'Altri debiti oltre esercizio successivo'
            ]
        },
        
        // Totale Passivo
        {
            total: 'Totale passivo',
            components: [
                'Patrimonio netto',
                'Fondi per rischi e oneri',
                'Trattamento di fine rapporto di lavoro subordinato',
                'Debiti',
                'Ratei e risconti passivi'
            ]
        }
    ]
};

/**
 * Configurazione delle regole di validazione per il Conto Economico
 */
const contoEconomicoValidationRules = [
    // A) Valore della produzione - Altri ricavi e proventi
    {
        total: 'Altri ricavi e proventi',
        components: [
            'Contributi in conto esercizio',
            'Altri ricavi vari'
        ],
        optional: true
    },
    
    // A) Valore della produzione - Totale
    {
        total: 'Totale valore della produzione',
        components: [
            'Ricavi delle vendite e delle prestazioni',
            'Variazioni delle rimanenze di prodotti',
            'Variazioni dei lavori in corso su ordinazione',
            'Incrementi di immobilizzazioni per lavori interni',
            'Altri ricavi e proventi'
        ]
    },
    
    // B) Costi della produzione - Per il personale
    {
        total: 'Per il personale',
        components: [
            'Salari e stipendi',
            'Oneri sociali',
            'Trattamento di fine rapporto',
            'Trattamento di quiescenza e simili',
            'Altri costi del personale'
        ]
    },
    
    // B) Costi della produzione - Ammortamenti e svalutazioni
    {
        total: 'Ammortamenti e svalutazioni',
        components: [
            'Ammortamento delle immobilizzazioni immateriali',
            'Ammortamento delle immobilizzazioni materiali',
            'Altre svalutazioni delle immobilizzazioni',
            'Svalutazioni dei crediti'
        ]
    },
    
    // B) Costi della produzione - Totale
    {
        total: 'Totale costi della produzione',
        components: [
            'Per materie prime, sussidiarie, di consumo e di merci',
            'Per servizi',
            'Per godimento di beni di terzi',
            'Per il personale',
            'Ammortamenti e svalutazioni',
            'Variazioni delle rimanenze di materie prime',
            'Accantonamenti per rischi',
            'Altri accantonamenti',
            'Oneri diversi di gestione'
        ]
    },
    
    // C) Proventi e oneri finanziari - Proventi da partecipazioni
    {
        total: 'Proventi da partecipazioni',
        components: [
            'Proventi da partecipazioni in controllate',
            'Proventi da partecipazioni in collegate',
            'Proventi da partecipazioni in controllanti',
            'Proventi da partecipazioni in sottoposte',
            'Proventi da altre partecipazioni'
        ],
        optional: true
    },
    
    // C) Proventi e oneri finanziari - Da crediti immobilizzazioni
    {
        total: 'Da crediti iscritti nelle immobilizzazioni',
        components: [
            'Da crediti immobilizzati verso controllate',
            'Da crediti immobilizzati verso collegate',
            'Da crediti immobilizzati verso controllanti',
            'Da crediti immobilizzati verso sottoposte',
            'Da crediti immobilizzati verso altri'
        ],
        optional: true
    },
    
    // C) Proventi e oneri finanziari - Proventi diversi
    {
        total: 'Proventi diversi dai precedenti',
        components: [
            'Proventi diversi verso controllate',
            'Proventi diversi verso collegate',
            'Proventi diversi verso controllanti',
            'Proventi diversi verso sottoposte',
            'Proventi diversi verso altri'
        ],
        optional: true
    },
    
    // C) Proventi e oneri finanziari - Interessi e oneri
    {
        total: 'Interessi e altri oneri finanziari',
        components: [
            'Interessi verso controllate',
            'Interessi verso collegate',
            'Interessi verso controllanti',
            'Interessi verso sottoposte',
            'Interessi verso altri'
        ],
        optional: true
    },
    
    // D) Rettifiche - Rivalutazioni
    {
        total: 'Rivalutazioni',
        components: [
            'Rivalutazioni di partecipazioni',
            'Rivalutazioni di immobilizzazioni finanziarie',
            'Rivalutazioni di titoli circolante',
            'Rivalutazioni di derivati',
            'Rivalutazioni tesoreria'
        ],
        optional: true
    },
    
    // D) Rettifiche - Svalutazioni
    {
        total: 'Svalutazioni',
        components: [
            'Svalutazioni di partecipazioni',
            'Svalutazioni di immobilizzazioni finanziarie',
            'Svalutazioni di titoli circolante',
            'Svalutazioni di derivati',
            'Svalutazioni tesoreria'
        ],
        optional: true
    }
];

/**
 * Valida la coerenza matematica dei dati finanziari
 * @param {Object} data - Dati finanziari da validare (oggetto anno con voci)
 * @param {string} type - Tipo di validazione: 'statoPatrimoniale' o 'contoEconomico'
 * @returns {Object} Risultato validazione con errori e warnings
 */
function validateDataConsistency(data, type = 'statoPatrimoniale') {
    const validation = {
        isValid: true,
        errors: [],
        warnings: [],
        details: []
    };
    
    if (!data || typeof data !== 'object') {
        validation.errors.push('Dati non validi o mancanti');
        validation.isValid = false;
        return validation;
    }
    
    // Seleziona le regole appropriate
    let rules = [];
    if (type === 'statoPatrimoniale') {
        // Combina regole attivo e passivo
        rules = [
            ...statoPatrimonialeValidationRules.attivo,
            ...statoPatrimonialeValidationRules.passivo
        ];
    } else if (type === 'contoEconomico') {
        rules = contoEconomicoValidationRules;
    } else {
        validation.errors.push(`Tipo di validazione non riconosciuto: ${type}`);
        validation.isValid = false;
        return validation;
    }
    
    // Applica ogni regola
    for (const rule of rules) {
        const result = validateRule(data, rule);
        
        if (result.error) {
            validation.errors.push(result.error);
            validation.isValid = false;
        } else if (result.warning) {
            validation.warnings.push(result.warning);
        }
        
        if (result.detail) {
            validation.details.push(result.detail);
        }
    }
    
    // Validazione speciale: Attivo = Passivo
    if (type === 'statoPatrimoniale') {
        const attivoValue = getValueSafe(data, 'Totale attivo');
        const passivoValue = getValueSafe(data, 'Totale passivo');
        
        if (attivoValue !== null && passivoValue !== null) {
            const diff = Math.abs(attivoValue - passivoValue);
            const tolerance = 0.01; // Tolleranza di 1 centesimo
            
            if (diff > tolerance) {
                validation.errors.push(
                    `ERRORE CRITICO: Totale Attivo (${formatCurrency(attivoValue)}) ≠ Totale Passivo (${formatCurrency(passivoValue)}). ` +
                    `Differenza: ${formatCurrency(diff)}`
                );
                validation.isValid = false;
            } else {
                validation.details.push({
                    rule: 'Quadratura Attivo/Passivo',
                    status: 'OK',
                    message: `Attivo = Passivo = ${formatCurrency(attivoValue)}`
                });
            }
        }
    }
    
    return validation;
}

/**
 * Valida una singola regola di somma
 * @param {Object} data - Dati finanziari
 * @param {Object} rule - Regola da validare
 * @returns {Object} Risultato validazione della regola
 */
function validateRule(data, rule) {
    const result = {
        error: null,
        warning: null,
        detail: null
    };
    
    const totalValue = getValueSafe(data, rule.total);
    
    // Se il totale non esiste
    if (totalValue === null) {
        if (!rule.optional) {
            result.warning = `Voce totale mancante: "${rule.total}"`;
        }
        return result;
    }
    
    // Calcola la somma delle componenti
    let calculatedSum = 0;
    let foundComponents = 0;
    const missingComponents = [];
    
    for (const component of rule.components) {
        const value = getValueSafe(data, component);
        if (value !== null) {
            calculatedSum += value;
            foundComponents++;
        } else {
            missingComponents.push(component);
        }
    }
    
    // Se non abbiamo trovato nessuna componente
    if (foundComponents === 0) {
        if (!rule.optional) {
            result.warning = `Nessuna componente trovata per "${rule.total}"`;
        }
        return result;
    }
    
    // Verifica la coerenza
    const diff = Math.abs(totalValue - calculatedSum);
    const tolerance = 0.01; // Tolleranza di 1 centesimo
    
    if (diff > tolerance) {
        result.error = 
            `Incoerenza in "${rule.total}": ` +
            `valore dichiarato ${formatCurrency(totalValue)}, ` +
            `somma componenti ${formatCurrency(calculatedSum)}. ` +
            `Differenza: ${formatCurrency(diff)}`;
    } else {
        result.detail = {
            rule: rule.total,
            status: 'OK',
            declared: totalValue,
            calculated: calculatedSum,
            components: foundComponents,
            missing: missingComponents.length
        };
    }
    
    // Avvisa se ci sono componenti mancanti (ma la somma è corretta)
    if (missingComponents.length > 0 && diff <= tolerance) {
        result.warning = 
            `"${rule.total}": ${missingComponents.length} componenti mancanti ` +
            `(${missingComponents.slice(0, 3).join(', ')}${missingComponents.length > 3 ? '...' : ''})`;
    }
    
    return result;
}

/**
 * Ottiene un valore in modo sicuro dall'oggetto dati
 * @param {Object} data - Oggetto dati
 * @param {string} key - Chiave da cercare
 * @returns {number|null} Valore numerico o null se non trovato
 */
function getValueSafe(data, key) {
    // Cerca la chiave esatta
    if (data.hasOwnProperty(key) && data[key] !== null && data[key] !== undefined) {
        const value = parseFloat(data[key]);
        return isNaN(value) ? null : value;
    }
    
    // Cerca varianti comuni della chiave
    const variants = [
        key,
        key.toLowerCase(),
        key.replace(/\s+/g, ' ').trim(),
        key.replace(/'/g, '\''),
        key.replace(/'/g, '\'')
    ];
    
    for (const variant of variants) {
        for (const dataKey in data) {
            if (dataKey.toLowerCase() === variant.toLowerCase() ||
                dataKey.replace(/\s+/g, ' ').trim().toLowerCase() === variant.toLowerCase()) {
                const value = parseFloat(data[dataKey]);
                return isNaN(value) ? null : value;
            }
        }
    }
    
    return null;
}

/**
 * Formatta un valore in valuta
 * @param {number} value - Valore da formattare
 * @returns {string} Valore formattato
 */
function formatCurrency(value) {
    if (value === null || value === undefined) return 'N/A';
    return new Intl.NumberFormat('it-IT', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(value);
}

/**
 * Valida tutti gli anni di dati disponibili
 * @param {Object} allData - Oggetto con tutti gli anni di dati
 * @param {string} type - Tipo di validazione
 * @returns {Object} Risultati validazione per ogni anno
 */
function validateAllYears(allData, type = 'statoPatrimoniale') {
    const results = {};
    
    for (const year in allData) {
        if (allData.hasOwnProperty(year)) {
            results[year] = validateDataConsistency(allData[year], type);
        }
    }
    
    return results;
}

/**
 * Genera un report testuale di validazione
 * @param {Object} validation - Risultato validazione
 * @param {string} year - Anno di riferimento
 * @returns {string} Report formattato
 */
function generateValidationReport(validation, year = '') {
    let report = '';
    
    report += '═══════════════════════════════════════════════════════\n';
    report += `📊 REPORT VALIDAZIONE DATI${year ? ' - ANNO ' + year : ''}\n`;
    report += '═══════════════════════════════════════════════════════\n\n';
    
    // Stato generale
    if (validation.isValid) {
        report += '✅ VALIDAZIONE SUPERATA\n\n';
    } else {
        report += '❌ VALIDAZIONE FALLITA\n\n';
    }
    
    // Errori
    if (validation.errors.length > 0) {
        report += `❌ ERRORI (${validation.errors.length}):\n`;
        validation.errors.forEach((err, i) => {
            report += `   ${i + 1}. ${err}\n`;
        });
        report += '\n';
    }
    
    // Warnings
    if (validation.warnings.length > 0) {
        report += `⚠️  AVVISI (${validation.warnings.length}):\n`;
        validation.warnings.forEach((warn, i) => {
            report += `   ${i + 1}. ${warn}\n`;
        });
        report += '\n';
    }
    
    // Dettagli (solo se richiesto)
    if (validation.details.length > 0) {
        const okDetails = validation.details.filter(d => d.status === 'OK');
        report += `✓  CONTROLLI SUPERATI: ${okDetails.length}\n`;
    }
    
    report += '═══════════════════════════════════════════════════════\n';
    
    return report;
}

/**
 * Mostra il report di validazione in una modal
 * @param {Object} validation - Risultato validazione
 * @param {string} year - Anno di riferimento
 */
function showValidationModal(validation, year = '') {
    let message = '<div style="text-align: left; max-width: 700px; margin: 0 auto;">';
    
    // Stato generale
    if (validation.isValid) {
        message += '<h3 style="color: #059669; margin-top: 0;">✅ Validazione Superata</h3>';
    } else {
        message += '<h3 style="color: #dc2626; margin-top: 0;">❌ Validazione Fallita</h3>';
    }
    
    // Errori
    if (validation.errors.length > 0) {
        message += `<h4 style="color: #dc2626; margin-bottom: 8px;">❌ Errori (${validation.errors.length})</h4>`;
        message += '<ul style="color: #dc2626; margin-top: 0; max-height: 300px; overflow-y: auto;">';
        validation.errors.forEach(err => {
            message += `<li style="margin-bottom: 8px;">${err}</li>`;
        });
        message += '</ul>';
    }
    
    // Warnings
    if (validation.warnings.length > 0) {
        message += `<h4 style="color: #f59e0b; margin-bottom: 8px;">⚠️ Avvisi (${validation.warnings.length})</h4>`;
        message += '<ul style="color: #f59e0b; margin-top: 0; max-height: 200px; overflow-y: auto;">';
        validation.warnings.forEach(warn => {
            message += `<li style="margin-bottom: 8px;">${warn}</li>`;
        });
        message += '</ul>';
    }
    
    // Statistiche
    const okDetails = validation.details.filter(d => d.status === 'OK');
    message += '<h4 style="color: #059669; margin-bottom: 8px;">📊 Statistiche</h4>';
    message += '<ul style="list-style: none; padding-left: 0;">';
    message += `<li>✓ Controlli superati: <strong>${okDetails.length}</strong></li>`;
    message += `<li>❌ Errori: <strong>${validation.errors.length}</strong></li>`;
    message += `<li>⚠️ Avvisi: <strong>${validation.warnings.length}</strong></li>`;
    message += '</ul>';
    
    message += '</div>';
    
    // Mostra modal
    const modal = document.getElementById('customModal');
    const title = document.getElementById('modalTitle');
    const body = document.querySelector('.modal-body p');
    
    if (modal && title && body) {
        title.textContent = `Validazione Dati${year ? ' - Anno ' + year : ''}`;
        title.style.color = validation.isValid ? '#059669' : '#dc2626';
        body.innerHTML = message;
        modal.classList.remove('hidden');
    }
}

// Export per uso in altri moduli
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateDataConsistency,
        validateAllYears,
        generateValidationReport,
        showValidationModal,
        statoPatrimonialeValidationRules,
        contoEconomicoValidationRules
    };
}
