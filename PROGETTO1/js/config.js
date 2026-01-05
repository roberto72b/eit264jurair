// Configuration Constants

// Voci di dettaglio per il Conto Economico
const tutteLeVoci = [
    { key: 'Ricavi delle vendite e delle prestazioni', label: 'Ricavi Vendite', categoria: 'ricavi', colore: '#3b82f6' }, // Blu
    { key: 'Variazioni delle rimanenze di prodotti', label: 'Var. Rimanenze', categoria: 'ricavi', colore: '#2563eb' }, // Blu più scuro
    { key: 'Altri ricavi e proventi', label: 'Altri Ricavi', categoria: 'ricavi', colore: '#1d4ed8' }, // Blu scuro

    // COSTI con colori molto diversificati
    { key: 'Per materie prime, sussidiarie, di consumo e di merci', label: 'Materie Prime', categoria: 'costi', colore: '#f97316' }, // Arancione
    { key: 'Per servizi', label: 'Servizi', categoria: 'costi', colore: '#dc2626' }, // Rosso scuro
    { key: 'Per godimento di beni di terzi', label: 'Beni Terzi', categoria: 'costi', colore: '#ef4444' }, // Rosso
    { key: 'Salari e stipendi', label: 'Stipendi', categoria: 'costi', colore: '#eab308' }, // Giallo dorato
    { key: 'Oneri sociali', label: 'Oneri Sociali', categoria: 'costi', colore: '#ca8a04' }, // Giallo scuro
    { key: 'Trattamento di fine rapporto', label: 'TFR', categoria: 'costi', colore: '#a16207' }, // Marrone chiaro
    { key: 'Per il personale', label: 'Tot. Costi Pers.', categoria: 'costi', colore: '#854d0e' }, // Marrone

    { key: 'Ammortamento delle immobilizzazioni immateriali', label: 'Amm. Immateriali', categoria: 'costi', colore: '#8b5cf6' }, // Viola
    { key: 'Ammortamento delle immobilizzazioni materiali', label: 'Amm. Materiali', categoria: 'costi', colore: '#7c3aed' }, // Viola scuro
    { key: 'Svalutazioni dei crediti', label: 'Svalutazioni', categoria: 'costi', colore: '#6d28d9' }, // Viola molto scuro
    { key: 'Ammortamenti e svalutazioni', label: 'Tot. Ammortamenti', categoria: 'costi', colore: '#5b21b6' }, // Viola intenso

    { key: 'Oneri diversi di gestione', label: 'Altri Costi', categoria: 'costi', colore: '#db2777' }, // Rosa
    { key: 'Totale valore della produzione', label: 'Valore Produzione', categoria: 'margini', colore: '#047857' }, // Verde scuro
    { key: 'Totale costi della produzione', label: 'Tot. Costi Prod.', categoria: 'margini', colore: '#065f46' }, // Verde intenso
    { key: 'Differenza tra valore e costi della produzione', label: 'Margine Lordo', categoria: 'margini', colore: '#0d9488' }, // Verde acqua

    { key: 'Altri proventi finanziari', label: 'Proventi Fin.', categoria: 'margini', colore: '#14b8a6' }, // Turchese
    { key: 'Interessi e altri oneri finanziari', label: 'Oneri Finanziari', categoria: 'margini', colore: '#0f766e' }, // Turchese scuro
    { key: 'Risultato prima delle imposte', label: 'Ris. Pre-Imposte', categoria: 'margini', colore: '#8b5cf6' },
    { key: 'Imposte correnti', label: 'Imposte Correnti', categoria: 'margini', colore: '#7c3aed' }, // Viola scuro
    { key: 'Imposte differite e anticipate', label: 'Imposte Differite', categoria: 'margini', colore: '#6d28d9' }, // Viola intenso
    { key: 'Utile (perdita) dell\'esercizio', label: 'Utile/Perdita', categoria: 'margini', colore: '#ef4444' } // Rosso acceso
];

// Configurazione dettagliata delle voci dello Stato Patrimoniale
const statoPatrimonialeVoci = {
    attivo: {
        gruppo: 'ATTIVO',
        voci: [
            // A) Crediti verso soci per versamenti ancora dovuti
            {
                key: 'Crediti verso soci per versamenti ancora dovuti',
                label: 'A) Crediti verso soci per versamenti ancora dovuti',
                expandable: true,
                subItems: [
                    { key: 'Crediti verso soci - Parte richiamata', label: 'Parte richiamata' },
                    { key: 'Crediti verso soci - Parte da richiamare', label: 'Parte da richiamare' }
                ]
            },

            // B) Immobilizzazioni
            {
                key: 'Immobilizzazioni',
                label: 'B) Immobilizzazioni',
                expandable: true,
                subItems: [
                    // I - Immobilizzazioni immateriali
                    {
                        key: 'Immobilizzazioni immateriali',
                        label: 'I - Immobilizzazioni immateriali',
                        expandable: true,
                        subItems: [
                            { key: 'Costi di impianto e di ampliamento', label: '1) costi di impianto e di ampliamento' },
                            { key: 'Costi di sviluppo', label: '2) costi di sviluppo' },
                            { key: 'Diritti di brevetto industriale', label: '3) diritti di brevetto industriale e diritti di utilizzazione delle opere dell\'ingegno' },
                            { key: 'Concessioni, licenze, marchi', label: '4) concessioni, licenze, marchi e diritti simili' },
                            { key: 'Avviamento', label: '5) avviamento' },
                            { key: 'Immobilizzazioni immateriali in corso e acconti', label: '6) immobilizzazioni in corso e acconti' },
                            { key: 'Altre immobilizzazioni immateriali', label: '7) altre' }
                        ]
                    },

                    // II - Immobilizzazioni materiali
                    {
                        key: 'Immobilizzazioni materiali',
                        label: 'II - Immobilizzazioni materiali',
                        expandable: true,
                        subItems: [
                            { key: 'Terreni e fabbricati', label: '1) terreni e fabbricati' },
                            { key: 'Impianti e macchinario', label: '2) impianti e macchinario' },
                            { key: 'Attrezzature industriali e commerciali', label: '3) attrezzature industriali e commerciali' },
                            { key: 'Altri beni materiali', label: '4) altri beni' },
                            { key: 'Immobilizzazioni materiali in corso e acconti', label: '5) immobilizzazioni in corso e acconti' }
                        ]
                    },

                    // III - Immobilizzazioni finanziarie
                    {
                        key: 'Immobilizzazioni finanziarie',
                        label: 'III - Immobilizzazioni finanziarie',
                        expandable: true,
                        subItems: [
                            // 1) partecipazioni
                            {
                                key: 'Partecipazioni',
                                label: '1) partecipazioni in',
                                expandable: true,
                                subItems: [
                                    { key: 'Partecipazioni imprese controllate', label: 'a) imprese controllate' },
                                    { key: 'Partecipazioni imprese collegate', label: 'b) imprese collegate' },
                                    { key: 'Partecipazioni imprese controllanti', label: 'c) imprese controllanti' },
                                    { key: 'Partecipazioni imprese sottoposte al controllo delle controllanti', label: 'd) imprese sottoposte al controllo delle controllanti' },
                                    { key: 'Altre partecipazioni', label: 'd-bis) altre imprese' }
                                ]
                            },

                            // 2) crediti
                            {
                                key: 'Crediti immobilizzazioni',
                                label: '2) crediti',
                                expandable: true,
                                subItems: [
                                    // a) verso imprese controllate
                                    {
                                        key: 'Crediti verso imprese controllate',
                                        label: 'a) verso imprese controllate',
                                        expandable: true,
                                        subItems: [
                                            { key: 'Crediti verso imprese controllate entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                            { key: 'Crediti verso imprese controllate oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                        ]
                                    },
                                    // b) verso imprese collegate
                                    {
                                        key: 'Crediti verso imprese collegate',
                                        label: 'b) verso imprese collegate',
                                        expandable: true,
                                        subItems: [
                                            { key: 'Crediti verso imprese collegate entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                            { key: 'Crediti verso imprese collegate oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                        ]
                                    },
                                    // c) verso controllanti
                                    {
                                        key: 'Crediti verso controllanti',
                                        label: 'c) verso controllanti',
                                        expandable: true,
                                        subItems: [
                                            { key: 'Crediti verso controllanti entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                            { key: 'Crediti verso controllanti oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                        ]
                                    },
                                    // d) verso imprese sottoposte al controllo delle controllanti
                                    {
                                        key: 'Crediti verso imprese sottoposte al controllo delle controllanti',
                                        label: 'd) verso imprese sottoposte al controllo delle controllanti',
                                        expandable: true,
                                        subItems: [
                                            { key: 'Crediti verso imprese sottoposte entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                            { key: 'Crediti verso imprese sottoposte oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                        ]
                                    },
                                    // d-bis) verso altri
                                    {
                                        key: 'Crediti verso altri immobilizzazioni',
                                        label: 'd-bis) verso altri',
                                        expandable: true,
                                        subItems: [
                                            { key: 'Crediti verso altri entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                            { key: 'Crediti verso altri oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                        ]
                                    }
                                ]
                            },

                            // 3) altri titoli
                            { key: 'Altri titoli immobilizzazioni', label: '3) altri titoli' },

                            // 4) strumenti finanziari derivati attivi
                            { key: 'Strumenti finanziari derivati attivi immobilizzazioni', label: '4) strumenti finanziari derivati attivi' }
                        ]
                    }
                ]
            },

            // C) Attivo circolante
            {
                key: 'Attivo circolante',
                label: 'C) Attivo circolante',
                expandable: true,
                subItems: [
                    // I - Rimanenze
                    {
                        key: 'Rimanenze',
                        label: 'I - Rimanenze',
                        expandable: true,
                        subItems: [
                            { key: 'Materie prime, sussidiarie e di consumo', label: '1) materie prime, sussidiarie e di consumo' },
                            { key: 'Prodotti in corso di lavorazione e semilavorati', label: '2) prodotti in corso di lavorazione e semilavorati' },
                            { key: 'Lavori in corso su ordinazione', label: '3) lavori in corso su ordinazione' },
                            { key: 'Prodotti finiti e merci', label: '4) prodotti finiti e merci' },
                            { key: 'Acconti rimanenze', label: '5) acconti' },
                            { key: 'Immobilizzazioni materiali destinate alla vendita', label: 'Immobilizzazioni materiali destinate alla vendita' }
                        ]
                    },

                    // II - Crediti
                    {
                        key: 'Crediti attivo circolante',
                        label: 'II - Crediti',
                        expandable: true,
                        subItems: [
                            // 1) verso clienti
                            {
                                key: 'Crediti verso clienti circolante',
                                label: '1) verso clienti',
                                expandable: true,
                                subItems: [
                                    { key: 'Crediti verso clienti entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                    { key: 'Crediti verso clienti oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                ]
                            },

                            // 2) verso imprese controllate
                            {
                                key: 'Crediti verso imprese controllate circolante',
                                label: '2) verso imprese controllate',
                                expandable: true,
                                subItems: [
                                    { key: 'Crediti verso imprese controllate circolante entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                    { key: 'Crediti verso imprese controllate circolante oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                ]
                            },

                            // 3) verso imprese collegate
                            {
                                key: 'Crediti verso imprese collegate circolante',
                                label: '3) verso imprese collegate',
                                expandable: true,
                                subItems: [
                                    { key: 'Crediti verso imprese collegate circolante entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                    { key: 'Crediti verso imprese collegate circolante oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                ]
                            },

                            // 4) verso controllanti
                            {
                                key: 'Crediti verso controllanti circolante',
                                label: '4) verso controllanti',
                                expandable: true,
                                subItems: [
                                    { key: 'Crediti verso controllanti circolante entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                    { key: 'Crediti verso controllanti circolante oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                ]
                            },

                            // 5) verso imprese sottoposte al controllo delle controllanti
                            {
                                key: 'Crediti verso imprese sottoposte circolante',
                                label: '5) verso imprese sottoposte al controllo delle controllanti',
                                expandable: true,
                                subItems: [
                                    { key: 'Crediti verso imprese sottoposte circolante entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                    { key: 'Crediti verso imprese sottoposte circolante oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                ]
                            },

                            // 5-bis) crediti tributari
                            {
                                key: 'Crediti tributari circolante',
                                label: '5-bis) crediti tributari',
                                expandable: true,
                                subItems: [
                                    { key: 'Crediti tributari entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                    { key: 'Crediti tributari oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                ]
                            },

                            // 5-ter) imposte anticipate
                            { key: 'Imposte anticipate circolante', label: '5-ter) imposte anticipate' },

                            // 5-quater) verso altri
                            {
                                key: 'Crediti verso altri circolante',
                                label: '5-quater) verso altri',
                                expandable: true,
                                subItems: [
                                    { key: 'Crediti verso altri circolante entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                                    { key: 'Crediti verso altri circolante oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                                ]
                            }
                        ]
                    },

                    // III - Attività finanziarie che non costituiscono immobilizzazioni
                    {
                        key: 'Attività finanziarie non immobilizzazioni',
                        label: 'III - Attività finanziarie che non costituiscono immobilizzazioni',
                        expandable: true,
                        subItems: [
                            { key: 'Partecipazioni in imprese controllate circolante', label: '1) partecipazioni in imprese controllate' },
                            { key: 'Partecipazioni in imprese collegate circolante', label: '2) partecipazioni in imprese collegate' },
                            { key: 'Partecipazioni in imprese controllanti circolante', label: '3) partecipazioni in imprese controllanti' },
                            { key: 'Partecipazioni in imprese sottoposte circolante', label: '3-bis) partecipazioni in imprese sottoposte al controllo delle controllanti' },
                            { key: 'Altre partecipazioni circolante', label: '4) altre partecipazioni' },
                            { key: 'Strumenti finanziari derivati attivi circolante', label: '5) strumenti finanziari derivati attivi' },
                            { key: 'Altri titoli circolante', label: '6) altri titoli' },
                            { key: 'Attività finanziarie per gestione tesoreria', label: 'attività finanziarie per la gestione accentrata della tesoreria' }
                        ]
                    },

                    // IV - Disponibilità liquide
                    {
                        key: 'Disponibilità liquide',
                        label: 'IV - Disponibilità liquide',
                        expandable: true,
                        subItems: [
                            { key: 'Depositi bancari e postali', label: '1) depositi bancari e postali' },
                            { key: 'Assegni', label: '2) assegni' },
                            { key: 'Danaro e valori in cassa', label: '3) danaro e valori in cassa' }
                        ]
                    }
                ]
            },

            // D) Ratei e risconti
            { key: 'Ratei e risconti attivi', label: 'D) Ratei e risconti' },

            // Totale attivo
            { key: 'Totale attivo', label: 'Totale attivo', isTotal: true, isGrandTotal: true }
        ],
        colori: [
            '#3b82f6', '#2563eb', '#1d4ed8', '#60a5fa', '#93c5fd', '#bfdbfe',
            '#10b981', '#059669', '#047857', '#34d399', '#6ee7b7', '#a7f3d0',
            '#f59e0b', '#d97706', '#b45309', '#fbbf24', '#fcd34d', '#fde68a',
            '#8b5cf6', '#7c3aed', '#6d28d9', '#a78bfa', '#c4b5fd', '#ddd6fe',
            '#ec4899', '#db2777', '#be185d', '#f472b6', '#f9a8d4', '#fbcfe8'
        ]
    },
    passivo: {
        gruppo: 'PASSIVO',
        voci: [
            // A) Patrimonio netto
            {
                key: 'Patrimonio netto',
                label: 'A) Patrimonio netto',
                expandable: true,
                subItems: [
                    { key: 'Capitale', label: 'I - Capitale' },
                    { key: 'Riserva da soprapprezzo delle azioni', label: 'II - Riserva da soprapprezzo delle azioni' },
                    { key: 'Riserve di rivalutazione', label: 'III - Riserve di rivalutazione' },
                    { key: 'Riserva legale', label: 'IV - Riserva legale' },
                    { key: 'Riserve statutarie', label: 'V - Riserve statutarie' },

                    // VI - Altre riserve
                    {
                        key: 'Altre riserve',
                        label: 'VI - Altre riserve, distintamente indicate',
                        expandable: true,
                        subItems: [
                            { key: 'Riserva straordinaria', label: 'Riserva straordinaria' },
                            { key: 'Riserva da deroghe ex articolo 2423 codice civile', label: 'Riserva da deroghe ex articolo 2423 codice civile' },
                            { key: 'Riserva azioni (quote) della società controllante', label: 'Riserva azioni (quote) della società controllante' },
                            { key: 'Riserva da rivalutazione delle partecipazioni', label: 'Riserva da rivalutazione delle partecipazioni' },
                            { key: 'Versamenti in conto aumento di capitale', label: 'Versamenti in conto aumento di capitale' },
                            { key: 'Versamenti in conto futuro aumento di capitale', label: 'Versamenti in conto futuro aumento di capitale' },
                            { key: 'Versamenti in conto capitale', label: 'Versamenti in conto capitale' },
                            { key: 'Versamenti a copertura perdite', label: 'Versamenti a copertura perdite' },
                            { key: 'Riserva da riduzione capitale sociale', label: 'Riserva da riduzione capitale sociale' },
                            { key: 'Riserva avanzo di fusione', label: 'Riserva avanzo di fusione' },
                            { key: 'Riserva per utili su cambi non realizzati', label: 'Riserva per utili su cambi non realizzati' },
                            { key: 'Riserva da conguaglio utili in corso', label: 'Riserva da conguaglio utili in corso' },
                            { key: 'Varie altre riserve', label: 'Varie altre riserve' }
                        ]
                    },

                    { key: 'Riserva per operazioni di copertura dei flussi finanziari attesi', label: 'VII - Riserva per operazioni di copertura dei flussi finanziari attesi' },
                    { key: 'Utili (perdite) portati a nuovo', label: 'VIII - Utili (perdite) portati a nuovo' },
                    { key: 'Utile (perdita) dell\'esercizio', label: 'IX - Utile (perdita) dell\'esercizio' },
                    { key: 'Perdita ripianata nell\'esercizio', label: 'Perdita ripianata nell\'esercizio' },
                    { key: 'Riserva negativa per azioni proprie in portafoglio', label: 'X - Riserva negativa per azioni proprie in portafoglio' }
                ]
            },

            // B) Fondi per rischi e oneri
            {
                key: 'Fondi per rischi e oneri',
                label: 'B) Fondi per rischi e oneri',
                expandable: true,
                subItems: [
                    { key: 'Fondi per trattamento di quiescenza', label: '1) per trattamento di quiescenza e obblighi simili' },
                    { key: 'Fondi per imposte, anche differite', label: '2) per imposte, anche differite' },
                    { key: 'Strumenti finanziari derivati passivi', label: '3) strumenti finanziari derivati passivi' },
                    { key: 'Altri fondi per rischi e oneri', label: '4) altri' }
                ]
            },

            // C) Trattamento di fine rapporto di lavoro subordinato
            { key: 'Trattamento di fine rapporto di lavoro subordinato', label: 'C) Trattamento di fine rapporto di lavoro subordinato' },

            // D) Debiti
            {
                key: 'Debiti',
                label: 'D) Debiti',
                expandable: true,
                subItems: [
                    // 1) obbligazioni
                    {
                        key: 'Obbligazioni',
                        label: '1) obbligazioni',
                        expandable: true,
                        subItems: [
                            { key: 'Obbligazioni entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Obbligazioni oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 2) obbligazioni convertibili
                    {
                        key: 'Obbligazioni convertibili',
                        label: '2) obbligazioni convertibili',
                        expandable: true,
                        subItems: [
                            { key: 'Obbligazioni convertibili entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Obbligazioni convertibili oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 3) debiti verso soci per finanziamenti
                    {
                        key: 'Debiti verso soci per finanziamenti',
                        label: '3) debiti verso soci per finanziamenti',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso soci entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso soci oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 4) debiti verso banche
                    {
                        key: 'Debiti verso banche',
                        label: '4) debiti verso banche',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso banche entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso banche oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 5) debiti verso altri finanziatori
                    {
                        key: 'Debiti verso altri finanziatori',
                        label: '5) debiti verso altri finanziatori',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso altri finanziatori entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso altri finanziatori oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 6) acconti
                    {
                        key: 'Acconti passivi',
                        label: '6) acconti (ricevuti)',
                        expandable: true,
                        subItems: [
                            { key: 'Acconti passivi entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Acconti passivi oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 7) debiti verso fornitori
                    {
                        key: 'Debiti verso fornitori',
                        label: '7) debiti verso fornitori',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso fornitori entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso fornitori oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 8) debiti rappresentati da titoli di credito
                    {
                        key: 'Debiti rappresentati da titoli di credito',
                        label: '8) debiti rappresentati da titoli di credito',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti titoli di credito entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti titoli di credito oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 9) debiti verso imprese controllate
                    {
                        key: 'Debiti verso imprese controllate',
                        label: '9) debiti verso imprese controllate',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso imprese controllate entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso imprese controllate oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 10) debiti verso imprese collegate
                    {
                        key: 'Debiti verso imprese collegate',
                        label: '10) debiti verso imprese collegate',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso imprese collegate entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso imprese collegate oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 11) debiti verso controllanti
                    {
                        key: 'Debiti verso controllanti',
                        label: '11) debiti verso controllanti',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso controllanti entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso controllanti oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 11-bis) debiti verso imprese sottoposte al controllo delle controllanti
                    {
                        key: 'Debiti verso imprese sottoposte al controllo delle controllanti',
                        label: '11-bis) debiti verso imprese sottoposte al controllo delle controllanti',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso imprese sottoposte entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso imprese sottoposte oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 12) debiti tributari
                    {
                        key: 'Debiti tributari',
                        label: '12) debiti tributari',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti tributari entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti tributari oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 13) debiti verso istituti di previdenza e di sicurezza sociale
                    {
                        key: 'Debiti verso istituti di previdenza',
                        label: '13) debiti verso istituti di previdenza e di sicurezza sociale',
                        expandable: true,
                        subItems: [
                            { key: 'Debiti verso istituti di previdenza entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Debiti verso istituti di previdenza oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    },

                    // 14) altri debiti
                    {
                        key: 'Altri debiti',
                        label: '14) altri debiti',
                        expandable: true,
                        subItems: [
                            { key: 'Altri debiti entro esercizio successivo', label: 'esigibili entro l\'esercizio successivo' },
                            { key: 'Altri debiti oltre esercizio successivo', label: 'esigibili oltre l\'esercizio successivo' }
                        ]
                    }
                ]
            },

            // E) Ratei e risconti
            { key: 'Ratei e risconti passivi', label: 'E) Ratei e risconti' },

            // Totale passivo
            { key: 'Totale passivo', label: 'Totale passivo', isTotal: true, isGrandTotal: true }
        ],
        colori: [
            '#10b981', '#059669', '#047857', '#065f46', '#34d399', '#6ee7b7',
            '#f59e0b', '#d97706', '#b45309', '#92400e', '#fbbf24', '#fcd34d',
            '#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#f87171', '#fca5a5',
            '#8b5cf6', '#7c3aed', '#6d28d9', '#5b21b6', '#a78bfa', '#c4b5fd',
            '#ec4899', '#db2777', '#be185d', '#9d174d', '#f472b6', '#f9a8d4'
        ]
    }
};

// Configurazione voci Conto Economico per i grafici
const contoEconomicoVoci = {
    ricavi: {
        label: 'Ricavi e Proventi',
        voci: [
            { key: 'Ricavi delle Vendite', label: 'Ricavi Vendite', colore: '#3b82f6' },
            { key: 'Variazione Rimanenze', label: 'Var. Rimanenze', colore: '#2563eb' },
            { key: 'Altri Ricavi e Proventi', label: 'Altri Ricavi', colore: '#1d4ed8' }
        ]
    },
    costi: {
        label: 'Costi di Produzione',
        voci: [
            { key: 'Costi per Materie Prime', label: 'Materie Prime', colore: '#f97316' }, // Arancione
            { key: 'Costi per Servizi', label: 'Servizi', colore: '#dc2626' },
            { key: 'Costi Godimento Beni Terzi', label: 'Beni Terzi', colore: '#ef4444' },
            { key: 'Totale Costi Personale', label: 'Costi Personale', colore: '#eab308' },
            { key: 'Totale Ammortamenti', label: 'Ammortamenti', colore: '#8b5cf6' }
        ]
    },
    margini: {
        label: 'Margini',
        voci: [
            { key: 'Ricavi delle Vendite', label: 'Ricavi', colore: '#3b82f6' },
            { key: 'Totale Costi Produzione', label: 'Costi Produzione', colore: '#ef4444' },
            { key: 'Differenza Valore-Costi', label: 'Margine Lordo', colore: '#10b981' }
        ]
    },
    ebitda: {
        label: 'EBITDA',
        voci: [
            { key: 'Ricavi delle Vendite', label: 'Ricavi', colore: '#3b82f6' },
            { key: 'Costi per Materie Prime', label: 'Materie Prime', colore: '#f97316' }, // Arancione
            { key: 'Costi per Servizi', label: 'Servizi', colore: '#dc2626' },
            { key: 'Costi Godimento Beni Terzi', label: 'Beni Terzi', colore: '#ef4444' },
            { key: 'Costi Personale - Stipendi', label: 'Stipendi', colore: '#eab308' },
            { key: 'EBITDA', label: 'EBITDA', colore: '#10b981' }
        ]
    },
    redditivita: {
        label: 'Redditività',
        voci: [
            { key: 'Ricavi delle Vendite', label: 'Ricavi', colore: '#3b82f6' },
            { key: 'Differenza Valore-Costi', label: 'Margine Lordo', colore: '#10b981' },
            { key: 'Risultato prima Imposte', label: 'Risultato Pre-Imposte', colore: '#f59e0b' },
            { key: 'Utile/Perdita Esercizio', label: 'Utile/Perdita', colore: '#ef4444' }
        ]
    }
};

const contoEconomicoFields = [
    'Ricavi delle Vendite', 'Variazione Rimanenze', 'Altri Ricavi e Proventi',
    'Totale Valore Produzione', 'Costi per Materie Prime', 'Costi per Servizi',
    'Costi Godimento Beni Terzi', 'Costi Personale - Stipendi', 'Costi Personale - Oneri Sociali',
    'Costi Personale - TFR', 'Totale Costi Personale', 'Ammortamenti Immateriali',
    'Ammortamenti Materiali', 'Svalutazioni Crediti', 'Totale Ammortamenti',
    'Variazione Rimanenze Materie', 'Oneri Diversi Gestione', 'Totale Costi Produzione',
    'Differenza Valore-Costi', 'Proventi Finanziari', 'Oneri Finanziari',
    'Utili/Perdite su Cambi', 'Totale Proventi Oneri Finanziari', 'Risultato prima Imposte',
    'Imposte Correnti', 'Imposte Differite', 'Totale Imposte', 'Utile/Perdita Esercizio'
];

// Struttura gerarchica completa del Conto Economico (Civilistico)
const contoEconomicoStruttura = {
    gruppo: 'CONTO ECONOMICO',
    voci: [
        // A) Valore della produzione
        {
            key: 'Valore della produzione',
            label: 'A) Valore della produzione',
            expandable: true,
            subItems: [
                { key: 'Ricavi delle vendite e delle prestazioni', label: '1) ricavi delle vendite e delle prestazioni' },
                { key: 'Variazioni delle rimanenze di prodotti', label: '2) variazioni delle rimanenze di prodotti in corso di lavorazione, semilavorati e finiti' },
                { key: 'Variazioni dei lavori in corso su ordinazione', label: '3) variazioni dei lavori in corso su ordinazione' },
                { key: 'Incrementi di immobilizzazioni per lavori interni', label: '4) incrementi di immobilizzazioni per lavori interni' },
                {
                    key: 'Altri ricavi e proventi',
                    label: '5) altri ricavi e proventi',
                    expandable: true,
                    subItems: [
                        { key: 'Contributi in conto esercizio', label: 'contributi in conto esercizio' },
                        { key: 'Altri ricavi vari', label: 'altri' }
                    ]
                },
                { key: 'Totale valore della produzione', label: 'Totale valore della produzione', isTotal: true }
            ]
        },

        // B) Costi della produzione
        {
            key: 'Costi della produzione',
            label: 'B) Costi della produzione',
            expandable: true,
            subItems: [
                { key: 'Per materie prime, sussidiarie, di consumo e di merci', label: '6) per materie prime, sussidiarie, di consumo e di merci' },
                { key: 'Per servizi', label: '7) per servizi' },
                { key: 'Per godimento di beni di terzi', label: '8) per godimento di beni di terzi' },
                {
                    key: 'Per il personale',
                    label: '9) per il personale',
                    expandable: true,
                    subItems: [
                        { key: 'Salari e stipendi', label: 'a) salari e stipendi' },
                        { key: 'Oneri sociali', label: 'b) oneri sociali' },
                        { key: 'Trattamento di fine rapporto', label: 'c) trattamento di fine rapporto' },
                        { key: 'Trattamento di quiescenza e simili', label: 'd) trattamento di quiescenza e simili' },
                        { key: 'Altri costi del personale', label: 'e) altri costi' }
                    ]
                },
                {
                    key: 'Ammortamenti e svalutazioni',
                    label: '10) ammortamenti e svalutazioni',
                    expandable: true,
                    subItems: [
                        { key: 'Ammortamento delle immobilizzazioni immateriali', label: 'a) ammortamento delle immobilizzazioni immateriali' },
                        { key: 'Ammortamento delle immobilizzazioni materiali', label: 'b) ammortamento delle immobilizzazioni materiali' },
                        { key: 'Altre svalutazioni delle immobilizzazioni', label: 'c) altre svalutazioni delle immobilizzazioni' },
                        { key: 'Svalutazioni dei crediti', label: 'd) svalutazioni dei crediti compresi nell\'attivo circolante e delle disponibilità liquide' }
                    ]
                },
                { key: 'Variazioni delle rimanenze di materie prime', label: '11) variazioni delle rimanenze di materie prime, sussidiarie, di consumo e merci' },
                { key: 'Accantonamenti per rischi', label: '12) accantonamenti per rischi' },
                { key: 'Altri accantonamenti', label: '13) altri accantonamenti' },
                { key: 'Oneri diversi di gestione', label: '14) oneri diversi di gestione' },
                { key: 'Totale costi della produzione', label: 'Totale costi della produzione', isTotal: true }
            ]
        },

        // Differenza A - B
        { key: 'Differenza tra valore e costi della produzione', label: 'Differenza tra valore e costi della produzione (A - B)', isTotal: true, isGrandTotal: true },

        // C) Proventi e oneri finanziari
        {
            key: 'Proventi e oneri finanziari',
            label: 'C) Proventi e oneri finanziari',
            expandable: true,
            subItems: [
                {
                    key: 'Proventi da partecipazioni',
                    label: '15) proventi da partecipazioni',
                    expandable: true,
                    subItems: [
                        { key: 'Proventi da partecipazioni in controllate', label: 'da imprese controllate' },
                        { key: 'Proventi da partecipazioni in collegate', label: 'da imprese collegate' },
                        { key: 'Proventi da partecipazioni in controllanti', label: 'da imprese controllanti' },
                        { key: 'Proventi da partecipazioni in sottoposte', label: 'da imprese sottoposte al controllo delle controllanti' },
                        { key: 'Proventi da altre partecipazioni', label: 'altri' }
                    ]
                },
                {
                    key: 'Altri proventi finanziari',
                    label: '16) altri proventi finanziari',
                    expandable: true,
                    subItems: [
                        {
                            key: 'Da crediti iscritti nelle immobilizzazioni',
                            label: 'a) da crediti iscritti nelle immobilizzazioni',
                            expandable: true,
                            subItems: [
                                { key: 'Da crediti immobilizzati verso controllate', label: 'da imprese controllate' },
                                { key: 'Da crediti immobilizzati verso collegate', label: 'da imprese collegate' },
                                { key: 'Da crediti immobilizzati verso controllanti', label: 'da imprese controllanti' },
                                { key: 'Da crediti immobilizzati verso sottoposte', label: 'da imprese sottoposte al controllo delle controllanti' },
                                { key: 'Da crediti immobilizzati verso altri', label: 'altri' }
                            ]
                        },
                        {
                            key: 'Da titoli iscritti nelle immobilizzazioni',
                            label: 'b) da titoli iscritti nelle immobilizzazioni che non costituiscono partecipazioni'
                        },
                        {
                            key: 'Da titoli iscritti nell\'attivo circolante',
                            label: 'c) da titoli iscritti nell\'attivo circolante che non costituiscono partecipazioni'
                        },
                        {
                            key: 'Proventi diversi dai precedenti',
                            label: 'd) proventi diversi dai precedenti',
                            expandable: true,
                            subItems: [
                                { key: 'Proventi diversi verso controllate', label: 'da imprese controllate' },
                                { key: 'Proventi diversi verso collegate', label: 'da imprese collegate' },
                                { key: 'Proventi diversi verso controllanti', label: 'da imprese controllanti' },
                                { key: 'Proventi diversi verso sottoposte', label: 'da imprese sottoposte al controllo delle controllanti' },
                                { key: 'Proventi diversi verso altri', label: 'altri' }
                            ]
                        }
                    ]
                },
                {
                    key: 'Interessi e altri oneri finanziari',
                    label: '17) interessi e altri oneri finanziari',
                    expandable: true,
                    subItems: [
                        { key: 'Interessi verso controllate', label: 'verso imprese controllate' },
                        { key: 'Interessi verso collegate', label: 'verso imprese collegate' },
                        { key: 'Interessi verso controllanti', label: 'verso imprese controllanti' },
                        { key: 'Interessi verso sottoposte', label: 'verso imprese sottoposte al controllo delle controllanti' },
                        { key: 'Interessi verso altri', label: 'altri' }
                    ]
                },
                { key: 'Utili e perdite su cambi', label: '17-bis) utili e perdite su cambi' },
                { key: 'Totale proventi e oneri finanziari', label: 'Totale proventi e oneri finanziari (15 + 16 - 17 + - 17-bis)', isTotal: true }
            ]
        },

        // D) Rettifiche di valore di attività e passività finanziarie
        {
            key: 'Rettifiche di valore',
            label: 'D) Rettifiche di valore di attività e passività finanziarie',
            expandable: true,
            subItems: [
                {
                    key: 'Rivalutazioni',
                    label: '18) rivalutazioni',
                    expandable: true,
                    subItems: [
                        { key: 'Rivalutazioni di partecipazioni', label: 'a) di partecipazioni' },
                        { key: 'Rivalutazioni di immobilizzazioni finanziarie', label: 'b) di immobilizzazioni finanziarie che non costituiscono partecipazioni' },
                        { key: 'Rivalutazioni di titoli circolante', label: 'c) di titoli iscritti nell\'attivo circolante che non costituiscono partecipazioni' },
                        { key: 'Rivalutazioni di derivati', label: 'd) di strumenti finanziari derivati' },
                        { key: 'Rivalutazioni tesoreria', label: 'di attività finanziarie per la gestione accentrata della tesoreria' }
                    ]
                },
                {
                    key: 'Svalutazioni',
                    label: '19) svalutazioni',
                    expandable: true,
                    subItems: [
                        { key: 'Svalutazioni di partecipazioni', label: 'a) di partecipazioni' },
                        { key: 'Svalutazioni di immobilizzazioni finanziarie', label: 'b) di immobilizzazioni finanziarie che non costituiscono partecipazioni' },
                        { key: 'Svalutazioni di titoli circolante', label: 'c) di titoli iscritti nell\'attivo circolante che non costituiscono partecipazioni' },
                        { key: 'Svalutazioni di derivati', label: 'd) di strumenti finanziari derivati' },
                        { key: 'Svalutazioni tesoreria', label: 'di attività finanziarie per la gestione accentrata della tesoreria' }
                    ]
                },
                { key: 'Totale rettifiche di valore', label: 'Totale rettifiche di valore (18 - 19)', isTotal: true }
            ]
        },

        // Risultato prima delle imposte
        { key: 'Risultato prima delle imposte', label: 'Risultato prima delle imposte (A - B + - C + - D)', isTotal: true, isGrandTotal: true },

        // Imposte
        {
            key: 'Imposte sul reddito',
            label: '20) Imposte sul reddito dell\'esercizio, correnti, differite e anticipate',
            expandable: true,
            subItems: [
                { key: 'Imposte correnti', label: 'imposte correnti' },
                { key: 'Imposte relative a esercizi precedenti', label: 'imposte relative a esercizi precedenti' },
                { key: 'Imposte differite e anticipate', label: 'imposte differite e anticipate' },
                { key: 'Proventi da consolidato fiscale', label: 'proventi (oneri) da adesione al regime di consolidato fiscale / trasparenza fiscale' }
            ]
        },

        { key: 'Utile (perdita) dell\'esercizio', label: '21) Utile (perdita) dell\'esercizio', isTotal: true, isGrandTotal: true }
    ],
    colori: [
        '#ef4444', '#dc2626', '#b91c1c', '#f87171', '#fca5a5',
        '#3b82f6', '#2563eb', '#1d4ed8', '#93c5fd', '#bfdbfe',
        '#10b981', '#059669', '#047857', '#34d399', '#6ee7b7'
    ]
};

// Configurazione colori per grafici principali
const contoColori = {
    ricavi: '#3b82f6', // Blu per Ricavi
    ebitda: '#10b981', // Verde vivo per EBITDA
    ebit: '#f59e0b',   // Giallo per EBIT
    utile: '#ef4444'   // Rosso acceso per Utile Netto
};
