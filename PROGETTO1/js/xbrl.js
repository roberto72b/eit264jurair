// XBRL Parsing and Import Logic

function parseXBRL(xmlContent) {
    try {
        // Pre-processing: sostituisci entità HTML comuni che causano errori XML
        xmlContent = xmlContent
            .replace(/&nbsp;/g, ' ')           // Non-breaking space
            .replace(/&mdash;/g, '—')          // Em dash
            .replace(/&ndash;/g, '–')          // En dash
            .replace(/&euro;/g, '€')           // Euro symbol
            .replace(/&copy;/g, '©')           // Copyright
            .replace(/&reg;/g, '®')            // Registered trademark
            .replace(/&trade;/g, '™')          // Trademark
            .replace(/&hellip;/g, '…')         // Ellipsis
            .replace(/&laquo;/g, '«')          // Left angle quote
            .replace(/&raquo;/g, '»')          // Right angle quote
            .replace(/&deg;/g, '°')            // Degree symbol
            .replace(/&plusmn;/g, '±')         // Plus-minus
            .replace(/&times;/g, '×')          // Multiplication
            .replace(/&divide;/g, '÷');        // Division

        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlContent, 'text/xml');

        // Controlla se ci sono errori di parsing
        const parserError = xmlDoc.getElementsByTagName('parsererror');
        if (parserError.length > 0) {
            console.error('Errore XML:', parserError[0].textContent);
            showStatus('Il file XBRL non è un XML valido', 'error');
            return null;
        }

        // Controlla se è un file XBRL/IT-CONCILIA
        const xbrlElements = xmlDoc.getElementsByTagName('xbrl');
        const itccElements = xmlDoc.querySelectorAll('[class*="itcc-ci"]');

        if (xbrlElements.length === 0 && itccElements.length === 0) {
            showStatus('Il file non sembra essere un XBRL/IT-CONCILIA valido', 'error');
            return null;
        }

        // Mappa per indicizzare gli elementi per localName (ignora namespace) e attributi iXBRL
        // Usiamo chiavi in minuscolo per ricerca case-insensitive
        const tagMap = new Map();
        const allElements = xmlDoc.getElementsByTagName('*');

        const addToTagMap = (key, el) => {
            if (!key) return;
            const lowerKey = key.toLowerCase();
            if (!tagMap.has(lowerKey)) {
                tagMap.set(lowerKey, []);
            }
            tagMap.get(lowerKey).push(el);
        };

        for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i];

            // 1. Tag name standard (senza namespace)
            const localName = el.localName || el.tagName.split(':').pop();
            addToTagMap(localName, el);

            // 2. Supporto iXBRL: attributo 'name'
            const attrName = el.getAttribute('name');
            if (attrName) {
                addToTagMap(attrName, el);
                if (attrName.includes(':')) {
                    addToTagMap(attrName.split(':').pop(), el);
                }
            }

            // 3. Supporto iXBRL/HTML: classi itcc-ci
            const classes = el.getAttribute('class');
            if (classes) {
                classes.split(/\s+/).forEach(cls => {
                    if (cls.startsWith('itcc-ci-')) {
                        // Converte itcc-ci-PatrimonioNetto in PatrimonioNetto
                        const cleanName = cls.replace(/^itcc-ci-/, '');
                        addToTagMap(cleanName, el);
                    }
                });
            }
        }
        console.log(`TagMap creata con ${tagMap.size} chiavi indicizzate (case-insensitive).`);

        // DEBUG: Mostra tutti i tag che contengono 'riserva' o 'versament' per aiutare il debug
        console.log('[DEBUG] === INIZIO LISTA TAG RISERVE E VERSAMENTI ===');
        const riservaKeys = [];
        tagMap.forEach((elements, key) => {
            if (key.toLowerCase().includes('riserva') || key.toLowerCase().includes('versament')) {
                riservaKeys.push(key);
            }
        });
        riservaKeys.sort();
        console.log('[DEBUG] Tag trovati contenenti "riserva" o "versament":', riservaKeys);
        console.log('[DEBUG] === FINE LISTA TAG RISERVE E VERSAMENTI ===');

        let globalDenominazione = 'Società Importata';

        const parseValue = (text) => {
            if (!text) return 0;
            let clean = text.trim();
            // Se ci sono punti e poi una virgola, è formato italiano (es: 1.234,56)
            // Se c'è solo una virgola, è decimale italiano (es: 1234,56)
            if (clean.includes(',') && clean.includes('.')) {
                clean = clean.replace(/\./g, '').replace(',', '.');
            } else if (clean.includes(',')) {
                clean = clean.replace(',', '.');
            }
            const val = parseFloat(clean);
            return isNaN(val) ? 0 : val;
        };

        const getValue = (elementNames, preferredContextId, targetYear = null, isInstant = true) => {
            const tags = Array.isArray(elementNames) ? elementNames : [elementNames];

            for (const tagName of tags) {
                const localName = (tagName.includes(':') ? tagName.split(':')[1] : tagName).toLowerCase();
                const elements = tagMap.get(localName) || [];
                if (elements.length === 0) continue;

                // 1. Prova con il contesto preferito
                if (preferredContextId) {
                    const found = elements.find(el => (el.getAttribute('contextRef') || '').trim() === preferredContextId);
                    if (found && found.textContent.trim()) {
                        const val = parseValue(found.textContent);
                        console.log(`[XBRL] Tag "${tagName}" trovato in contesto preferito (${preferredContextId}): ${val}`);
                        if (val !== 0) return val;
                    }
                }

                // 2. Fallback: Prova con qualsiasi contesto per lo STESSO ANNO e STESSA DATA del preferito
                if (preferredContextId) {
                    const prefInfo = contextMap.get(preferredContextId);
                    if (prefInfo) {
                        const found = elements.find(el => {
                            const info = contextMap.get((el.getAttribute('contextRef') || '').trim());
                            return info && info.year === prefInfo.year && info.dateScore === prefInfo.dateScore && info.instant === prefInfo.instant;
                        });
                        if (found && found.textContent.trim()) {
                            const val = parseValue(found.textContent);
                            console.log(`[XBRL] Tag "${tagName}" trovato via Fallback Anno/Data (${prefInfo.year}): ${val}`);
                            if (val !== 0) return val;
                        }
                    }
                }

                // 2-bis. NUOVO Fallback: Prova qualsiasi contesto che abbia lo STESSO ANNO
                if (targetYear !== null) {
                    const found = elements.find(el => {
                        const info = contextMap.get((el.getAttribute('contextRef') || '').trim());
                        return info && info.year === targetYear && info.instant === isInstant && info.isPlain;
                    });
                    if (found && found.textContent.trim()) {
                        const val = parseValue(found.textContent);
                        console.log(`[XBRL] Tag "${tagName}" trovato via Fallback Anno/Plain (${targetYear}): ${val}`);
                        if (val !== 0) return val;
                    }

                    // Se non abbiamo ancora nulla e siamo disperati, proviamo senza isPlain
                    const foundAny = elements.find(el => {
                        const info = contextMap.get((el.getAttribute('contextRef') || '').trim());
                        return info && info.year === targetYear && info.instant === isInstant;
                    });
                    if (foundAny && foundAny.textContent.trim()) {
                        const val = parseValue(foundAny.textContent);
                        console.log(`[XBRL] Tag "${tagName}" trovato via Fallback Anno/Any (${targetYear}): ${val}`);
                        if (val !== 0) return val;
                    }
                }

                // 3. Last Resort: Prendi il primo valore disponibile (indipendentemente dal contesto)
                if (elements.length > 0 && elements[0].textContent.trim()) {
                    const val = parseValue(elements[0].textContent);
                    if (val !== 0) {
                        console.warn(`[XBRL] LAST RESORT per "${tagName}": preso primo valore disponibile: ${val}`);
                        return val;
                    }
                }
            }
            // Se abbiamo cercato dei tag ma non abbiamo trovato nulla o solo zeri
            // console.log(`[XBRL] Nessun valore utile trovato per: ${tags.join(', ')}`);
            return 0;
        };

        const getTextValue = (elementNames, preferredContextId) => {
            const tags = Array.isArray(elementNames) ? elementNames : [elementNames];
            for (const tagName of tags) {
                const localName = (tagName.includes(':') ? tagName.split(':')[1] : tagName).toLowerCase();
                const elements = tagMap.get(localName) || [];
                if (elements.length === 0) continue;

                if (preferredContextId) {
                    const found = elements.find(el => (el.getAttribute('contextRef') || '').trim() === preferredContextId);
                    if (found && found.textContent.trim()) return found.textContent.trim();
                }

                for (const el of elements) {
                    if (el.textContent.trim()) return el.textContent.trim();
                }
            }
            return null;
        };

        // --- DIAGNOSTICA AVANZATA ---
        console.log('[DEBUG] --- ANALISI TAG XBRL DISPONIBILI ---');
        const allTags = Array.from(tagMap.keys()).sort();
        console.log(`[DEBUG] Totale tag univoci trovati: ${allTags.length}`);
        const debugTags = allTags.filter(t => t.includes('debiti') || t.includes('banche') || t.includes('finanziatori'));
        console.log(`[DEBUG] Tag sospetti per i Debiti (${debugTags.length} trovati):`);
        debugTags.forEach((tag, idx) => {
            console.log(`  ${idx + 1}. ${tag}`);
        });
        if (allTags.length < 50) {
            console.log('[DEBUG] Elenco completo tag:', allTags);
        } else {
            console.log('[DEBUG] Primi 100 tag (alfabetico):', allTags.slice(0, 100));
        }
        console.log('[DEBUG] -------------------------------------');

        // Diagnostic log: quali tag "Riserva" esistono nel file?
        const riservaTags = Array.from(tagMap.keys()).filter(k => k.toLowerCase().includes('riserva'));
        console.log('[DEBUG] Tag relativi a "Riserva" trovati nel file:', riservaTags);

        // Mappa contesti -> date per fallback intelligenti
        const contextMap = new Map(); // id -> { year, dateScore, instant }
        const contexts = tagMap.get('context') || [];
        const years = {};

        contexts.forEach(ctx => {
            const instantEl = ctx.querySelector('instant') || (ctx.getElementsByTagNameNS('*', 'instant')[0]);
            const endDateEl = ctx.querySelector('endDate') || (ctx.getElementsByTagNameNS('*', 'endDate')[0]);
            const dateStr = instantEl?.textContent?.trim() || endDateEl?.textContent?.trim();

            if (dateStr) {
                const dateParts = dateStr.split('-');
                if (dateParts.length < 3) return;

                const year = parseInt(dateParts[0]);
                const month = parseInt(dateParts[1]);
                const day = parseInt(dateParts[2]);
                const dateScore = (month * 100) + day;
                const contextId = ctx.getAttribute('id');
                const isPlain = !ctx.querySelector('segment') && !ctx.querySelector('scenario') &&
                    ctx.getElementsByTagNameNS('*', 'segment').length === 0 &&
                    ctx.getElementsByTagNameNS('*', 'scenario').length === 0;

                contextMap.set(contextId, { year, dateScore, instant: !!instantEl, isPlain });

                if (!years[year]) {
                    years[year] = {
                        instantContexts: [],
                        durContexts: []
                    };
                }

                if (instantEl) {
                    years[year].instantContexts.push({ id: contextId, score: dateScore, isPlain });
                } else if (endDateEl) {
                    years[year].durContexts.push({ id: contextId, score: dateScore, isPlain });
                }
            }
        });
        const sortedYears = Object.keys(years).sort((a, b) => b - a);
        console.log(`[XBRL] Anni rilevati nel file contextMap: ${sortedYears.join(', ')}`);
        sortedYears.forEach(y => {
            console.log(`[XBRL] Data Audit per ${y}:`, {
                instantCount: years[y].instantContexts.length,
                durationCount: years[y].durContexts.length,
                plainInstant: years[y].instantContexts.filter(c => c.isPlain).length,
                plainDuration: years[y].durContexts.filter(c => c.isPlain).length
            });
        });

        const getBestContextId = (year, isInstant) => {
            const list = isInstant ? years[year]?.instantContexts : years[year]?.durContexts;
            if (!list || list.length === 0) {
                // FALLBACK: Se non troviamo durContexts per il CE, proviamo a usare instantContexts (sporco ma a volte i file sono costruiti male)
                // O se proprio non c'è nulla, guardiamo se c'è un contesto che ha l'anno giusto
                const allKeys = Array.from(contextMap.keys());
                const matchingContext = allKeys.find(id => {
                    const info = contextMap.get(id);
                    return info && info.year === year && info.instant === isInstant && info.isPlain;
                });
                if (matchingContext) return matchingContext;

                return null;
            }
            // Ordina per: 1) isPlain, 2) score decrescente (fine anno)
            list.sort((a, b) => {
                if (a.isPlain !== b.isPlain) return a.isPlain ? -1 : 1;
                return b.score - a.score;
            });
            return list[0].id;
        };

        const yearArray = Object.keys(years).map(Number).sort((a, b) => b - a);
        console.log('Anni e contesti rilevati:', years);

        // Crea oggetti società per ogni anno importato
        const companiesData = yearArray.map(year => {
            const instantCtx = getBestContextId(year, true);
            const durCtx = getBestContextId(year, false);

            // Altre riserve (Somma dettagli richiesti)
            const getAltreRiserveDettaglio = () => {
                console.log(`[DEBUG] === Inizio estrazione dettagli Altre Riserve per anno ${year} ===`);

                const s1 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaStraordinaria', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaStraordinaria', 'itcc-ci:RiservaStraordinaria', 'itcc-ci:AltreRiserveRiservaStraordinaria', 'PatrimonioNettoRiserveAltreRiserveRiservaStraordinaria'], instantCtx, year, true);
                console.log(`[DEBUG] s1 (Riserva straordinaria): ${s1}`);

                const s2 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaDerogheExArticolo2423CodiceCivile', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaDaDerogheExArticolo2423CodiceCivile', 'itcc-ci:RiservaDaDerogheExArticolo2423CodiceCivile', 'itcc-ci:AltreRiserveRiservaDaDerogheExArticolo2423CodiceCivile', 'itcc-ci:RiservaDaDerogheExArt2423CodiceCivile'], instantCtx, year, true);
                console.log(`[DEBUG] s2 (Riserva da deroghe): ${s2}`);

                const s3 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaAzioniQuoteSocietaControllante', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaAzioniQuoteSocietaControllante', 'itcc-ci:RiservaAzioniQuoteSocietaControllante', 'itcc-ci:AltreRiserveRiservaAzioniQuoteSocietaControllante', 'itcc-ci:RiservaAzioniQuoteControllante'], instantCtx, year, true);
                console.log(`[DEBUG] s3 (Riserva azioni controllante): ${s3}`);

                const s4 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaRivalutazionePartecipazioni', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaDaRivalutazionePartecipazioni', 'itcc-ci:RiservaDaRivalutazionePartecipazioni', 'itcc-ci:AltreRiserveRiservaDaRivalutazionePartecipazioni', 'itcc-ci:RiservaRivalutazionePartecipazioni'], instantCtx, year, true);
                console.log(`[DEBUG] s4 (Riserva rivalutazione partecipazioni): ${s4}`);

                const s5 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoAumentoCapitale', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoAumentoCapitale', 'itcc-ci:VersamentiInContoAumentoCapitale', 'itcc-ci:VersamentiContoAumentoCapitale', 'itcc-ci:AltreRiserveVersamentiInContoAumentoCapitale', 'itcc-ci:VersamentiInContoAumentoCapitaleSociale'], instantCtx, year, true);
                console.log(`[DEBUG] s5 (Versamenti conto aumento capitale): ${s5}`);

                const s6 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoFuturoAumentoCapitale', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoFuturoAumentoCapitale', 'itcc-ci:VersamentiInContoFuturoAumentoCapitale', 'itcc-ci:VersamentiContoFuturoAumentoCapitale', 'itcc-ci:AltreRiserveVersamentiInContoFuturoAumentoCapitale', 'itcc-ci:VersamentiFuturoAumentoCapitale'], instantCtx, year, true);
                console.log(`[DEBUG] s6 (Versamenti futuro aumento capitale): ${s6}`);

                const s7 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoCapitale', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoCapitale', 'itcc-ci:VersamentiInContoCapitale', 'itcc-ci:VersamentiContoCapitale', 'itcc-ci:AltreRiserveVersamentiInContoCapitale', 'itcc-ci:VersamentiContoCapitaleSociale'], instantCtx, year, true);
                console.log(`[DEBUG] s7 (Versamenti conto capitale): ${s7}`);

                const s8 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiACoperturaPerdite', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiCoperturaPerdite', 'itcc-ci:VersamentiACoperturaPerdite', 'itcc-ci:VersamentiCoperturaPerdite', 'itcc-ci:AltreRiserveVersamentiACoperturaPerdite', 'itcc-ci:VersamentiCoperturePerdite'], instantCtx, year, true);
                console.log(`[DEBUG] s8 (Versamenti copertura perdite): ${s8}`);

                const s9 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaRiduzioneCapitaleSociale', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaDaRiduzioneCapitaleSociale', 'itcc-ci:RiservaDaRiduzioneCapitaleSociale', 'itcc-ci:AltreRiserveRiservaDaRiduzioneCapitaleSociale', 'itcc-ci:RiservaRiduzioneCapitale'], instantCtx, year, true);
                console.log(`[DEBUG] s9 (Riserva riduzione capitale): ${s9}`);

                const s10 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaAvanzoFusione', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaAvanzoFusione', 'itcc-ci:RiservaAvanzoFusione', 'itcc-ci:AltreRiserveRiservaAvanzoFusione', 'itcc-ci:RiservaAvanzoDiFusione'], instantCtx, year, true);
                console.log(`[DEBUG] s10 (Riserva avanzo fusione): ${s10}`);

                const s11 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaPerUtiliSuCambiNonRealizzati', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaPerUtiliSuCambiNonRealizzati', 'itcc-ci:RiservaPerUtiliSuCambiNonRealizzati', 'itcc-ci:AltreRiserveRiservaPerUtiliSuCambiNonRealizzati', 'itcc-ci:RiservaUtiliSuCambi'], instantCtx, year, true);
                console.log(`[DEBUG] s11 (Riserva utili su cambi): ${s11}`);

                const s12 = getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaConguaglioUtiliInCorso', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaDaConguaglioUtiliInCorso', 'itcc-ci:RiservaDaConguaglioUtiliInCorso', 'itcc-ci:AltreRiserveRiservaDaConguaglioUtiliInCorso', 'itcc-ci:RiservaConguaglioUtili'], instantCtx, year, true);
                console.log(`[DEBUG] s12 (Riserva conguaglio utili): ${s12}`);

                const s13 = getValue([
                    'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVarieAltreRiserve',
                    'itcc-ci:PatrimonioNettoRiserveAltreRiserveVarieAltreRiserve',
                    'itcc-ci:VarieAltreRiserve',
                    'itcc-ci:AltreRiserveVarieAltreRiserve',
                    'itcc-ci:RiservaArrotondamentoEuro',
                    'itcc-ci:RiservaPerArrotondamentoEuro',
                    'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaArrotondamentoEuro'
                ], instantCtx, year, true);
                console.log(`[DEBUG] s13 (Varie altre riserve): ${s13}`);

                const totale = s1 + s2 + s3 + s4 + s5 + s6 + s7 + s8 + s9 + s10 + s11 + s12 + s13;
                console.log(`[DEBUG] Totale calcolato da dettagli: ${totale}`);
                console.log(`[DEBUG] === Fine estrazione dettagli Altre Riserve ===`);

                if (s1 || s2 || s3 || s4 || s5 || s6 || s7 || s8 || s9 || s10 || s11 || s12 || s13) {
                    console.log(`[DEBUG] Dettagli Riserve trovati per ${year}:`, { s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13 });
                }

                return totale;
            };

            const totaleAltreRiserve =
                getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicate', 'itcc-ci:AltreRiserveDistintamenteIndicate', 'itcc-ci:PatrimonioNettoRiserveAltreRiserve', 'itcc-ci:AltreRiserve', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateTotaleAltreRiserve'], instantCtx, year, true) ||
                getAltreRiserveDettaglio();

            // Patrimonio netto (fallback calculation if total tag missing)
            const patrimonioNetto =
                getValue(['itcc-ci:TotalePatrimonioNetto', 'PatrimonioNetto', 'itcc-ci:PatrimonioNetto'], instantCtx, year, true) ||
                (getValue(['itcc-ci:PatrimonioNettoCapitale', 'itcc-ci:Capitale'], instantCtx, year, true) +
                    getValue(['itcc-ci:PatrimonioNettoRiservaSoprapprezzoAzioni', 'itcc-ci:RiservaSoprapprezzoAzioni', 'itcc-ci:RiservaDaSoprapprezzoDelleAzioni'], instantCtx, year, true) +
                    getValue(['itcc-ci:PatrimonioNettoRiserveRivalutazione', 'itcc-ci:RiserveRivalutazione', 'itcc-ci:RiserveDiRivalutazione'], instantCtx, year, true) +
                    getValue(['itcc-ci:PatrimonioNettoRiservaLegale', 'itcc-ci:RiservaLegale'], instantCtx, year, true) +
                    totaleAltreRiserve +
                    getValue(['itcc-ci:PatrimonioNettoUtilePerditaEsercizio', 'itcc-ci:UtilePerditaEsercizio'], instantCtx, year, true));

            // Company name extraction: prioritize specific entity name tags over ambiguous "Denominazione" tags (which often refer to shareholders)
            const socioName = getTextValue([
                'itcc-ci:DatiAnagraficiDenominazione',
                'itcc-ci:DenominazioneRagioneSociale',
                'itcc-ci:RagioneSociale'
            ], instantCtx) ||
                getTextValue(['itcc-ci:Denominazione'], instantCtx) ||
                (tagMap.get('DatiAnagraficiDenominazione') || [])[0]?.textContent?.trim() ||
                (tagMap.get('DenominazioneRagioneSociale') || [])[0]?.textContent?.trim() ||
                (tagMap.get('RagioneSociale') || [])[0]?.textContent?.trim() ||
                (tagMap.get('Denominazione') || [])[0]?.textContent?.trim() ||
                globalDenominazione;

            if (socioName && socioName !== 'Società Importata') {
                globalDenominazione = socioName;
            }
            console.log(`[DEBUG] Company name for year ${year}: ${socioName} (using global: ${globalDenominazione})`);

            return {
                denominazione: globalDenominazione,
                anno: year,
                statoPatrimoniale: {
                    // ATTIVO
                    // A) Crediti verso soci
                    'Crediti verso soci per versamenti ancora dovuti': getValue(['itcc-ci:CreditiVersoSociPerVersamentiAncoraDovuti', 'CreditiVersoSociPerVersamentiAncoraDovuti'], instantCtx, year, true),
                    'Crediti verso soci - Parte richiamata': getValue('itcc-ci:CreditiVersoSociPerVersamentiAncoraDovutiParteRichiamata', instantCtx, year, true),
                    'Crediti verso soci - Parte da richiamare': getValue('itcc-ci:CreditiVersoSociPerVersamentiAncoraDovutiParteDaRichiamare', instantCtx, year, true),

                    // B) Immobilizzazioni
                    'Immobilizzazioni': getValue(['itcc-ci:TotaleImmobilizzazioni', 'TotaleImmobilizzazioni', 'Immobilizzazioni'], instantCtx, year, true),

                    // I - Immobilizzazioni immateriali
                    'Immobilizzazioni immateriali': getValue(['itcc-ci:TotaleImmobilizzazioniImmateriali', 'ImmobilizzazioniImmateriali'], instantCtx, year, true),
                    'Costi di impianto e di ampliamento': getValue('itcc-ci:ImmobilizzazioniImmaterialiCostiImpiantoAmpliamento', instantCtx, year, true),
                    'Costi di sviluppo': getValue('itcc-ci:ImmobilizzazioniImmaterialiCostiSviluppo', instantCtx, year, true),
                    'Diritti di brevetto industriale': getValue('itcc-ci:ImmobilizzazioniImmaterialiDirittiBrevettoIndustrialeDirittiUtilizzazioneOpereIngegno', instantCtx, year, true),
                    'Concessioni, licenze, marchi': getValue('itcc-ci:ImmobilizzazioniImmaterialiConcessioniLicenzeMarchiDirittiSimili', instantCtx, year, true),
                    'Avviamento': getValue('itcc-ci:ImmobilizzazioniImmaterialiAvviamento', instantCtx, year, true),
                    'Immobilizzazioni immateriali in corso e acconti': getValue('itcc-ci:ImmobilizzazioniImmaterialiImmobilizzazioniCorsoAcconti', instantCtx, year, true),
                    'Altre immobilizzazioni immateriali': getValue('itcc-ci:ImmobilizzazioniImmaterialiAltre', instantCtx, year, true),
                    'Totale immobilizzazioni immateriali': getValue('itcc-ci:TotaleImmobilizzazioniImmateriali', instantCtx, year, true),

                    'Immobilizzazioni materiali': getValue(['itcc-ci:TotaleImmobilizzazioniMateriali', 'ImmobilizzazioniMateriali'], instantCtx, year, true),
                    'Terreni e fabbricati': getValue('itcc-ci:ImmobilizzazioniMaterialiTerreniFabbricati', instantCtx, year, true),
                    'Impianti e macchinario': getValue('itcc-ci:ImmobilizzazioniMaterialiImpiantiMacchinario', instantCtx, year, true),
                    'Attrezzature industriali e commerciali': getValue('itcc-ci:ImmobilizzazioniMaterialiAttrezzatureIndustrialiCommerciali', instantCtx, year, true),
                    'Altri beni materiali': getValue('itcc-ci:ImmobilizzazioniMaterialiAltriBeni', instantCtx, year, true),
                    'Immobilizzazioni materiali in corso e acconti': getValue('itcc-ci:ImmobilizzazioniMaterialiImmobilizzazioniCorsoAcconti', instantCtx, year, true),
                    'Totale immobilizzazioni materiali': getValue('itcc-ci:TotaleImmobilizzazioniMateriali', instantCtx, year, true),

                    // III - Immobilizzazioni finanziarie
                    'Immobilizzazioni finanziarie': getValue(['itcc-ci:TotaleImmobilizzazioniFinanziarie', 'ImmobilizzazioniFinanziarie'], instantCtx, year, true),
                    'Partecipazioni': getValue(['itcc-ci:ImmobilizzazioniFinanziariePartecipazioni', 'PartecipazioniImmobilizzazioni'], instantCtx, year, true),
                    'Partecipazioni imprese controllate': getValue('itcc-ci:ImmobilizzazioniFinanziariePartecipazioniImpreseControllate', instantCtx, year, true),
                    'Partecipazioni imprese collegate': getValue('itcc-ci:ImmobilizzazioniFinanziariePartecipazioniImpreseCollegate', instantCtx, year, true),
                    'Partecipazioni imprese controllanti': getValue('itcc-ci:ImmobilizzazioniFinanziariePartecipazioniImpreseControllanti', instantCtx, year, true),
                    'Partecipazioni imprese sottoposte al controllo delle controllanti': getValue('itcc-ci:ImmobilizzazioniFinanziariePartecipazioniImpreseSottoposteControlloControllanti', instantCtx, year, true),
                    'Altre partecipazioni': getValue('itcc-ci:ImmobilizzazioniFinanziarieAltrePartecipazioni', instantCtx, year, true),
                    'Crediti immobilizzazioni': getValue(['itcc-ci:ImmobilizzazioniFinanziarieCrediti', 'CreditiImmobilizzazioni'], instantCtx, year, true),
                    'Crediti verso imprese controllate': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiImpreseControllate', instantCtx, year, true),
                    'Crediti verso imprese controllate entro esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoImpreseControllateEsigibiliEntroEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso imprese controllate oltre esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoImpreseControllateEsigibiliOltreEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso imprese collegate': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiImpreseCollegate', instantCtx, year, true),
                    'Crediti verso imprese collegate entro esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoImpreseCollegateEsigibiliEntroEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso imprese collegate oltre esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoImpreseCollegateEsigibiliOltreEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso controllanti': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiImpreseControllanti', instantCtx, year, true),
                    'Crediti verso controllanti entro esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoControllantiEsigibiliEntroEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso controllanti oltre esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoControllantiEsigibiliOltreEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso imprese sottoposte al controllo delle controllanti': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiImpreseSottoposteControlloControllanti', instantCtx, year, true),
                    'Crediti verso imprese sottoposte entro esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoImpreseSottoposteControlloControllantiEsigibiliEntroEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso imprese sottoposte oltre esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoImpreseSottoposteControlloControllantiEsigibiliOltreEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso altri immobilizzazioni': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiAltri', instantCtx, year, true),
                    'Crediti verso altri entro esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoAltriEsigibiliEntroEsercizioSuccessivo', instantCtx, year, true),
                    'Crediti verso altri oltre esercizio successivo': getValue('itcc-ci:ImmobilizzazioniFinanziarieCreditiVersoAltriEsigibiliOltreEsercizioSuccessivo', instantCtx, year, true),
                    'Altri titoli immobilizzazioni': getValue('itcc-ci:ImmobilizzazioniFinanziarieAltriTitoli', instantCtx, year, true),
                    'Strumenti finanziari derivati attivi immobilizzazioni': getValue('itcc-ci:ImmobilizzazioniFinanziarieStrumentiFinanziariDerivatiAttivi', instantCtx, year, true),
                    'Totale immobilizzazioni finanziarie': getValue('itcc-ci:TotaleImmobilizzazioniFinanziarie', instantCtx, year, true),

                    'Totale Immobilizzazioni': getValue(['itcc-ci:TotaleImmobilizzazioni', 'TotaleImmobilizzazioni'], instantCtx, year, true) || (
                        getValue('itcc-ci:TotaleImmobilizzazioniImmateriali', instantCtx, year, true) +
                        getValue('itcc-ci:TotaleImmobilizzazioniMateriali', instantCtx, year, true) +
                        getValue('itcc-ci:TotaleImmobilizzazioniFinanziarie', instantCtx, year, true)
                    ),

                    // C) Attivo circolante
                    'Attivo circolante': getValue(['itcc-ci:TotaleAttivoCircolante', 'AttivoCircolante'], instantCtx, year, true),

                    // I - Rimanenze
                    'Rimanenze': getValue(['itcc-ci:TotaleRimanenze', 'Rimanenze'], instantCtx, year, true),
                    'Materie prime, sussidiarie e di consumo': getValue('itcc-ci:RimanenzeMateriePrimeSussidiarieConsumo', instantCtx, year, true),
                    'Prodotti in corso di lavorazione e semilavorati': getValue('itcc-ci:RimanenzeProdottiCorsoLavorazioneSemilavorati', instantCtx, year, true),
                    'Lavori in corso su ordinazione': getValue('itcc-ci:RimanenzeLavoriCorsoOrdinazione', instantCtx, year, true),
                    'Prodotti finiti e merci': getValue('itcc-ci:RimanenzeProdottiFinitiMerci', instantCtx, year, true),
                    'Acconti rimanenze': getValue('itcc-ci:RimanenzeAcconti', instantCtx, year, true),
                    'Immobilizzazioni materiale destinate alla vendita': getValue('itcc-ci:ImmobilizzazioniMaterialiDestinateVendita', instantCtx, year, true),
                    'Totale Rimanenze': getValue('itcc-ci:TotaleRimanenze', instantCtx, year, true),

                    // II - Crediti
                    'Crediti attivo circolante': getValue([
                        'itcc-ci:CreditiAttivoCircolante',
                        'itcc-ci:TotaleCrediti',
                        'CreditiCircolante',
                        'itcc-ci:AttivoCircolanteCrediti'
                    ], instantCtx, year, true) || (
                            getValue(['itcc-ci:CreditiVersoClienti', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoClienti'], instantCtx, year, true) +
                            getValue(['itcc-ci:CreditiVersoImpreseControllate', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoImpreseControllate'], instantCtx, year, true) +
                            getValue(['itcc-ci:CreditiVersoImpreseCollegate', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoImpreseCollegate'], instantCtx, year, true) +
                            getValue(['itcc-ci:CreditiVersoControllanti', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoControllanti'], instantCtx, year, true) +
                            getValue(['itcc-ci:CreditiVersoImpreseSottoposteControlloControllanti', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoImpreseSottoposteControlloControllanti'], instantCtx, year, true) +
                            getValue(['itcc-ci:CreditiCreditiTributari', 'CreditiTributari', 'itcc-ci:CreditiAttivoCircolanteCreditiTributari'], instantCtx, year, true) +
                            getValue(['itcc-ci:CreditiVersoAltri', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoAltri'], instantCtx, year, true)
                        ),

                    'Crediti verso clienti circolante': getValue(['itcc-ci:CreditiVersoClienti', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoClienti'], instantCtx, year, true) || (
                        getValue(['itcc-ci:CreditiVersoClientiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoClientiCreditiEntroEsercizioSuccessivo', 'CreditiVersoClientiEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:CreditiVersoClientiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoClientiCreditiOltreEsercizioSuccessivo', 'CreditiVersoClientiOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Crediti verso clienti entro esercizio successivo': getValue(['itcc-ci:CreditiVersoClientiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoClientiCreditiEntroEsercizioSuccessivo', 'CreditiVersoClientiEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Crediti verso clienti oltre esercizio successivo': getValue(['itcc-ci:CreditiVersoClientiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoClientiCreditiOltreEsercizioSuccessivo', 'CreditiVersoClientiOltreEsercizioSuccessivo'], instantCtx, year, true),

                    'Crediti verso imprese controllate circolante': getValue(['itcc-ci:CreditiVersoImpreseControllate', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoImpreseControllate'], instantCtx, year, true) || (
                        getValue(['itcc-ci:CreditiVersoImpreseControllateEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseControllateCreditiEntroEsercizioSuccessivo', 'CreditiVersoImpreseControllateEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:CreditiVersoImpreseControllateEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseControllateCreditiOltreEsercizioSuccessivo', 'CreditiVersoImpreseControllateOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Crediti verso imprese controllate circolante entro esercizio successivo': getValue(['itcc-ci:CreditiVersoImpreseControllateEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseControllateCreditiEntroEsercizioSuccessivo', 'CreditiVersoImpreseControllateEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Crediti verso imprese controllate circolante oltre esercizio successivo': getValue(['itcc-ci:CreditiVersoImpreseControllateEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseControllateCreditiOltreEsercizioSuccessivo', 'CreditiVersoImpreseControllateOltreEsercizioSuccessivo'], instantCtx, year, true),

                    'Crediti verso imprese collegate circolante': getValue(['itcc-ci:CreditiVersoImpreseCollegate', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoImpreseCollegate'], instantCtx, year, true) || (
                        getValue(['itcc-ci:CreditiVersoImpreseCollegateEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseCollegateCreditiEntroEsercizioSuccessivo', 'CreditiVersoImpreseCollegateEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:CreditiVersoImpreseCollegateEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseCollegateCreditiOltreEsercizioSuccessivo', 'CreditiVersoImpreseCollegateOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Crediti verso imprese collegate circolante entro esercizio successivo': getValue(['itcc-ci:CreditiVersoImpreseCollegateEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseCollegateCreditiEntroEsercizioSuccessivo', 'CreditiVersoImpreseCollegateEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Crediti verso imprese collegate circolante oltre esercizio successivo': getValue(['itcc-ci:CreditiVersoImpreseCollegateEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseCollegateCreditiOltreEsercizioSuccessivo', 'CreditiVersoImpreseCollegateOltreEsercizioSuccessivo'], instantCtx, year, true),

                    'Crediti verso controllanti circolante': getValue(['itcc-ci:CreditiVersoControllanti', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoControllanti'], instantCtx, year, true) || (
                        getValue(['itcc-ci:CreditiVersoControllantiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoControllantiCreditiEntroEsercizioSuccessivo', 'CreditiVersoControllantiEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:CreditiVersoControllantiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoControllantiCreditiOltreEsercizioSuccessivo', 'CreditiVersoControllantiOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Crediti verso controllanti circolante entro esercizio successivo': getValue(['itcc-ci:CreditiVersoControllantiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoControllantiCreditiEntroEsercizioSuccessivo', 'CreditiVersoControllantiEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Crediti verso controllanti circolante oltre esercizio successivo': getValue(['itcc-ci:CreditiVersoControllantiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoControllantiCreditiOltreEsercizioSuccessivo', 'CreditiVersoControllantiOltreEsercizioSuccessivo'], instantCtx, year, true),

                    'Crediti verso imprese sottoposte circolante': getValue(['itcc-ci:CreditiVersoImpreseSottoposteControlloControllanti', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoImpreseSottoposteControlloControllanti'], instantCtx, year, true) || (
                        getValue(['itcc-ci:CreditiVersoImpreseSottoposteControlloControllantiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseSottoposteControlloControllantiCreditiEntroEsercizioSuccessivo', 'CreditiVersoImpreseSottoposteControlloControllantiEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:CreditiVersoImpreseSottoposteControlloControllantiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseSottoposteControlloControllantiCreditiOltreEsercizioSuccessivo', 'CreditiVersoImpreseSottoposteControlloControllantiOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Crediti verso imprese sottoposte circolante entro esercizio successivo': getValue(['itcc-ci:CreditiVersoImpreseSottoposteControlloControllantiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseSottoposteControlloControllantiCreditiEntroEsercizioSuccessivo', 'CreditiVersoImpreseSottoposteControlloControllantiEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Crediti verso imprese sottoposte circolante oltre esercizio successivo': getValue(['itcc-ci:CreditiVersoImpreseSottoposteControlloControllantiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoImpreseSottoposteControlloControllantiCreditiOltreEsercizioSuccessivo', 'CreditiVersoImpreseSottoposteControlloControllantiOltreEsercizioSuccessivo'], instantCtx, year, true),

                    'Crediti tributari circolante': getValue(['itcc-ci:CreditiCreditiTributari', 'CreditiTributari'], instantCtx, year, true) || (
                        getValue(['itcc-ci:CreditiTributariEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiCreditiTributariEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiCreditiTributariCreditiEntroEsercizioSuccessivo', 'CreditiTributariEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:CreditiTributariEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiCreditiTributariEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiCreditiTributariCreditiOltreEsercizioSuccessivo', 'CreditiTributariOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Crediti tributari entro esercizio successivo': getValue(['itcc-ci:CreditiTributariEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiCreditiTributariEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiCreditiTributariCreditiEntroEsercizioSuccessivo', 'CreditiTributariEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Crediti tributari oltre esercizio successivo': getValue(['itcc-ci:CreditiTributariEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiCreditiTributariEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiCreditiTributariCreditiOltreEsercizioSuccessivo', 'CreditiTributariOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Imposte anticipate circolante': getValue(['itcc-ci:CreditiCreditiTributariImposteAnticipate', 'ImposteAnticipate'], instantCtx, year, true),

                    'Crediti verso altri circolante': getValue(['itcc-ci:CreditiVersoAltri', 'itcc-ci:CreditiAttivoCircolanteCreditiVersoAltri'], instantCtx, year, true) || (
                        getValue(['itcc-ci:CreditiVersoAltriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoAltriCreditiEntroEsercizioSuccessivo', 'CreditiVersoAltriEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:CreditiVersoAltriEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoAltriCreditiOltreEsercizioSuccessivo', 'CreditiVersoAltriOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Crediti verso altri circolante entro esercizio successivo': getValue(['itcc-ci:CreditiVersoAltriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:CreditiVersoAltriCreditiEntroEsercizioSuccessivo', 'CreditiVersoAltriEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Crediti verso altri circolante oltre esercizio successivo': getValue(['itcc-ci:CreditiVersoAltriEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:CreditiVersoAltriCreditiOltreEsercizioSuccessivo', 'CreditiVersoAltriOltreEsercizioSuccessivo'], instantCtx, year, true),


                    // III - Attività finanziarie che non costituiscono immobilizzazioni
                    'Attività finanziarie non immobilizzazioni': getValue(['itcc-ci:TotaleAttivitaFinanziarieNonCostituisconoImmobilizzazioni', 'AttivitaFinanziarieNonImmobilizzazioni'], instantCtx, year, true),
                    'Partecipazioni in imprese controllate circolante': getValue('itcc-ci:AttivitaFinanziarieNonCostituisconoImmobilizzazioniPartecipazioniImpreseControllate', instantCtx, year, true),
                    'Partecipazioni in imprese collegate circolante': getValue('itcc-ci:AttivitaFinanziarieNonCostituisconoImmobilizzazioniPartecipazioniImpreseCollegate', instantCtx, year, true),
                    'Partecipazioni in imprese controllanti circolante': getValue('itcc-ci:AttivitaFinanziarieNonCostituisconoImmobilizzazioniPartecipazioniImpreseControllanti', instantCtx, year, true),
                    'Partecipazioni in imprese sottoposte circolante': getValue('itcc-ci:AttivitaFinanziarieNonCostituisconoImmobilizzazioniPartecipazioniImpreseSottoposteControlloControllanti', instantCtx, year, true),
                    'Altre partecipazioni circolante': getValue('itcc-ci:AttivitaFinanziarieNonCostituisconoImmobilizzazioniAltrePartecipazioni', instantCtx, year, true),
                    'Strumenti finanziari derivati attivi circolante': getValue('itcc-ci:AttivitaFinanziarieNonCostituisconoImmobilizzazioniStrumentiFinanziariDerivatiAttivi', instantCtx, year, true),
                    'Altri titoli circolante': getValue('itcc-ci:AttivitaFinanziarieNonCostituisconoImmobilizzazioniAltriTitoli', instantCtx, year, true),
                    'Attività finanziarie per gestione tesoreria': getValue('itcc-ci:AttivitaFinanziarieGestioneAccentrataTesoreria', instantCtx, year, true),

                    // IV - Disponibilità liquide
                    'Disponibilità liquide': getValue(['itcc-ci:TotaleDisponibilitaLiquide', 'DisponibilitaLiquide'], instantCtx, year, true),
                    'Depositi bancari e postali': getValue('itcc-ci:DisponibilitaLiquideDepositiBancariPostali', instantCtx, year, true),
                    'Assegni': getValue('itcc-ci:DisponibilitaLiquideAssegni', instantCtx, year, true),
                    'Danaro e valori in cassa': getValue('itcc-ci:DisponibilitaLiquideDanaroValoriCassa', instantCtx, year, true),

                    // D) Ratei e risconti
                    'Ratei e risconti attivi': getValue('itcc-ci:AttivoRateiRisconti', instantCtx, year, true),

                    // Totale attivo
                    'Totale attivo': getValue('itcc-ci:TotaleAttivo', instantCtx, year, true),

                    // PASSIVO
                    'Patrimonio netto': getValue(['itcc-ci:TotalePatrimonioNetto', 'PatrimonioNetto', 'itcc-ci:PatrimonioNetto'], instantCtx, year, true),
                    'Capitale': getValue(['itcc-ci:PatrimonioNettoCapitale', 'itcc-ci:Capitale'], instantCtx, year, true),
                    'Riserva da soprapprezzo delle azioni': getValue(['itcc-ci:PatrimonioNettoRiservaSoprapprezzoAzioni', 'itcc-ci:RiservaSoprapprezzoAzioni', 'itcc-ci:RiservaDaSoprapprezzoDelleAzioni'], instantCtx, year, true),
                    'Riserve di rivalutazione': getValue(['itcc-ci:PatrimonioNettoRiserveRivalutazione', 'itcc-ci:RiserveRivalutazione', 'itcc-ci:RiserveDiRivalutazione'], instantCtx, year, true),
                    'Riserva legale': getValue(['itcc-ci:PatrimonioNettoRiservaLegale', 'itcc-ci:RiservaLegale'], instantCtx, year, true),
                    'Riserve statutarie': getValue(['itcc-ci:PatrimonioNettoRiserveStatutarie', 'itcc-ci:RiserveStatutarie'], instantCtx, year, true),

                    'Altre riserve': totaleAltreRiserve,
                    'Riserva straordinaria': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaStraordinaria', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaStraordinaria', 'itcc-ci:RiservaStraordinaria', 'itcc-ci:AltreRiserveRiservaStraordinaria', 'PatrimonioNettoRiserveAltreRiserveRiservaStraordinaria'], instantCtx, year, true),
                    'Riserva da deroghe ex articolo 2423 codice civile': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaDerogheExArticolo2423CodiceCivile', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaDaDerogheExArticolo2423CodiceCivile', 'itcc-ci:RiservaDaDerogheExArticolo2423CodiceCivile', 'itcc-ci:AltreRiserveRiservaDaDerogheExArticolo2423CodiceCivile', 'itcc-ci:RiservaDaDerogheExArt2423CodiceCivile'], instantCtx, year, true),
                    'Riserva azioni (quote) della società controllante': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaAzioniQuoteSocietaControllante', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaAzioniQuoteSocietaControllante', 'itcc-ci:RiservaAzioniQuoteSocietaControllante', 'itcc-ci:AltreRiserveRiservaAzioniQuoteSocietaControllante', 'itcc-ci:RiservaAzioniQuoteControllante'], instantCtx, year, true),
                    'Riserva da rivalutazione delle partecipazioni': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaRivalutazionePartecipazioni', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaDaRivalutazionePartecipazioni', 'itcc-ci:RiservaDaRivalutazionePartecipazioni', 'itcc-ci:AltreRiserveRiservaDaRivalutazionePartecipazioni', 'itcc-ci:RiservaRivalutazionePartecipazioni'], instantCtx, year, true),
                    'Versamenti in conto aumento di capitale': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoAumentoCapitale', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoAumentoCapitale', 'itcc-ci:VersamentiInContoAumentoCapitale', 'itcc-ci:VersamentiContoAumentoCapitale', 'itcc-ci:AltreRiserveVersamentiInContoAumentoCapitale', 'itcc-ci:VersamentiInContoAumentoCapitaleSociale'], instantCtx, year, true),
                    'Versamenti in conto futuro aumento di capitale': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoFuturoAumentoCapitale', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoFuturoAumentoCapitale', 'itcc-ci:VersamentiInContoFuturoAumentoCapitale', 'itcc-ci:VersamentiContoFuturoAumentoCapitale', 'itcc-ci:AltreRiserveVersamentiInContoFuturoAumentoCapitale', 'itcc-ci:VersamentiFuturoAumentoCapitale'], instantCtx, year, true),
                    'Versamenti in conto capitale': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoCapitale', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoCapitale', 'itcc-ci:VersamentiInContoCapitale', 'itcc-ci:VersamentiContoCapitale', 'itcc-ci:AltreRiserveVersamentiInContoCapitale', 'itcc-ci:VersamentiContoCapitaleSociale'], instantCtx, year, true),
                    'Versamenti a copertura perdite': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiACoperturaPerdite', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiCoperturaPerdite', 'itcc-ci:VersamentiACoperturaPerdite', 'itcc-ci:VersamentiCoperturaPerdite', 'itcc-ci:AltreRiserveVersamentiACoperturaPerdite', 'itcc-ci:VersamentiCoperturePerdite'], instantCtx, year, true),
                    'Riserva da riduzione capitale sociale': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaRiduzioneCapitaleSociale', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaDaRiduzioneCapitaleSociale', 'itcc-ci:RiservaDaRiduzioneCapitaleSociale', 'itcc-ci:AltreRiserveRiservaDaRiduzioneCapitaleSociale', 'itcc-ci:RiservaRiduzioneCapitale'], instantCtx, year, true),
                    'Riserva avanzo di fusione': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaAvanzoFusione', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaAvanzoFusione', 'itcc-ci:RiservaAvanzoFusione', 'itcc-ci:AltreRiserveRiservaAvanzoFusione', 'itcc-ci:RiservaAvanzoDiFusione'], instantCtx, year, true),
                    'Riserva per utili su cambi non realizzati': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaPerUtiliSuCambiNonRealizzati', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaPerUtiliSuCambiNonRealizzati', 'itcc-ci:RiservaPerUtiliSuCambiNonRealizzati', 'itcc-ci:AltreRiserveRiservaPerUtiliSuCambiNonRealizzati', 'itcc-ci:RiservaUtiliSuCambi'], instantCtx, year, true),
                    'Riserva da conguaglio utili in corso': getValue(['itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaConguaglioUtiliInCorso', 'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaDaConguaglioUtiliInCorso', 'itcc-ci:RiservaDaConguaglioUtiliInCorso', 'itcc-ci:AltreRiserveRiservaDaConguaglioUtiliInCorso', 'itcc-ci:RiservaConguaglioUtili'], instantCtx, year, true),
                    'Varie altre riserve': getValue([
                        'itcc-ci:PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVarieAltreRiserve',
                        'itcc-ci:PatrimonioNettoRiserveAltreRiserveVarieAltreRiserve',
                        'itcc-ci:VarieAltreRiserve',
                        'itcc-ci:AltreRiserveVarieAltreRiserve',
                        'itcc-ci:RiservaArrotondamentoEuro',
                        'itcc-ci:RiservaPerArrotondamentoEuro',
                        'itcc-ci:PatrimonioNettoRiserveAltreRiserveRiservaArrotondamentoEuro'
                    ], instantCtx, year, true),
                    'Totale altre riserve': totaleAltreRiserve,
                    'Riserva per operazioni di copertura dei flussi finanziari attesi': getValue(['itcc-ci:PatrimonioNettoRiservaOperazioniCoperturaFlussiFinanziariAttesi', 'itcc-ci:RiservaOperazioniCoperturaFlussiFinanziariAttesi'], instantCtx, year, true),
                    'Utili (perdite) portati a nuovo': getValue(['itcc-ci:PatrimonioNettoUtiliPerditePortatiNuovo', 'itcc-ci:UtiliPerditePortatiNuovo'], instantCtx, year, true),
                    'Utile (perdita) dell\'esercizio': getValue(['itcc-ci:PatrimonioNettoUtilePerditaEsercizio', 'itcc-ci:UtilePerditaEsercizio', 'itcc-ci:UtilePerditaDelPEsercizio'], instantCtx, year, true),
                    'Perdita ripianata nell\'esercizio': getValue(['itcc-ci:PatrimonioNettoPerditaRipianataEsercizio', 'itcc-ci:PerditaRipianataEsercizio'], instantCtx, year, true),
                    'Riserva negativa per azioni proprie in portafoglio': getValue(['itcc-ci:PatrimonioNettoRiservaNegativaAzioniPropriePortafoglio', 'itcc-ci:RiservaNegativaAzioniPropriePortafoglio'], instantCtx, year, true),
                    'Totale patrimonio netto': patrimonioNetto,

                    // B) Fondi per rischi e oneri
                    'Fondi per rischi e oneri': getValue(['itcc-ci:TotaleFondiRischiOneri', 'FondiRischiOneri'], instantCtx, year, true),
                    'Fondi per trattamento di quiescenza': getValue('itcc-ci:FondiRischiOneriTrattamentoQuiescenzaObblighiSimili', instantCtx, year, true),
                    'Fondi per imposte, anche differite': getValue('itcc-ci:FondiRischiOneriImposteAncheDifferite', instantCtx, year, true),
                    'Strumenti finanziari derivati passivi': getValue('itcc-ci:FondiRischiOneriStrumentiFinanziariDerivatiPassivi', instantCtx, year, true),
                    'Altri fondi per rischi e oneri': getValue('itcc-ci:FondiRischiOneriAltri', instantCtx, year, true),
                    'Totale fondi per rischi e oneri': getValue('itcc-ci:TotaleFondiRischiOneri', instantCtx, year, true),

                    // C) Trattamento di fine rapporto di lavoro subordinato
                    'Trattamento di fine rapporto di lavoro subordinato': getValue('itcc-ci:TrattamentoFineRapportoLavoroSubordinato', instantCtx, year, true),

                    // D) Debiti
                    'Debiti': getValue(['itcc-ci:TotaleDebiti', 'Debiti'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiObbligazioni', 'Obbligazioni'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiObbligazioniConvertibili', 'ObbligazioniConvertibili'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoSociPerFinanziamenti', 'itcc-ci:DebitiDebitiVersoSociFinanziamenti', 'DebitiVersoSoci'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoBanche', 'itcc-ci:DebitiDebitiVersoBanche', 'itcc-ci:TotaleDebitiVersoBanche', 'itcc-ci:DebitiVersoBancheTotale', 'itcc-ci:DebitiVersoBancheEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheEsigibiliOltreEsercizioSuccessivo', 'DebitiVersoBanche'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoAltriFinanziatori', 'itcc-ci:DebitiDebitiVersoAltriFinanziatori', 'itcc-ci:TotaleDebitiVersoAltriFinanziatori', 'itcc-ci:DebitiVersoAltriFinanziatoriTotale', 'DebitiVersoAltriFinanziatori'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiAcconti', 'itcc-ci:AccontiPassivi', 'AccontiPassivi'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoFornitori', 'itcc-ci:DebitiDebitiVersoFornitori', 'DebitiVersoFornitori'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiRappresentatiDaTitoliDiCredito', 'itcc-ci:DebitiDebitiRappresentatiTitoliCredito', 'DebitiRappresentatiTitoliCredito'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoImpreseControllate', 'itcc-ci:DebitiDebitiVersoImpreseControllate', 'DebitiVersoImpreseControllate'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoImpreseCollegate', 'itcc-ci:DebitiDebitiVersoImpreseCollegate', 'DebitiVersoImpreseCollegate'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoControllanti', 'itcc-ci:DebitiDebitiVersoControllanti', 'DebitiVersoControllanti'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoImpreseSottoposteControlloControllanti', 'itcc-ci:DebitiDebitiVersoImpreseSottoposteControlloControllanti', 'DebitiVersoImpreseSottoposteControlloControllanti'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiTributari', 'itcc-ci:DebitiDebitiTributari', 'DebitiTributari'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSociale', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSociale', 'DebitiVersoIstitutiPrevidenzaSicurezzaSociale'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiAltriDebiti', 'AltriDebiti'], instantCtx, year, true)
                    ),
                    'Obbligazioni': getValue(['itcc-ci:DebitiObbligazioni', 'itcc-ci:TotaleDebitiObbligazioni', 'Obbligazioni'], instantCtx, year, true) || (
                        getValue(['itcc-ci:ObbligazioniEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniQuotaEsigibileEntroEsercizioSuccessivo', 'ObbligazioniEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:ObbligazioniEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniQuotaEsigibileOltreEsercizioSuccessivo', 'ObbligazioniOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Obbligazioni entro esercizio successivo': getValue(['itcc-ci:ObbligazioniEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniQuotaEsigibileEntroEsercizioSuccessivo', 'ObbligazioniEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Obbligazioni oltre esercizio successivo': getValue(['itcc-ci:ObbligazioniEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniQuotaEsigibileOltreEsercizioSuccessivo', 'ObbligazioniOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Obbligazioni convertibili': getValue(['itcc-ci:DebitiObbligazioniConvertibili', 'itcc-ci:TotaleDebitiObbligazioniConvertibili', 'ObbligazioniConvertibili'], instantCtx, year, true) || (
                        getValue(['itcc-ci:ObbligazioniConvertibiliEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniConvertibiliDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniConvertibiliQuotaEsigibileEntroEsercizioSuccessivo', 'ObbligazioniConvertibiliEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:ObbligazioniConvertibiliEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniConvertibiliDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniConvertibiliQuotaEsigibileOltreEsercizioSuccessivo', 'ObbligazioniConvertibiliOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Obbligazioni convertibili entro esercizio successivo': getValue(['itcc-ci:ObbligazioniConvertibiliEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniConvertibiliDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniConvertibiliQuotaEsigibileEntroEsercizioSuccessivo', 'ObbligazioniConvertibiliEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Obbligazioni convertibili oltre esercizio successivo': getValue(['itcc-ci:ObbligazioniConvertibiliEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniConvertibiliDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiObbligazioniConvertibiliQuotaEsigibileOltreEsercizioSuccessivo', 'ObbligazioniConvertibiliOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso soci per finanziamenti': getValue(['itcc-ci:DebitiVersoSociPerFinanziamenti', 'itcc-ci:DebitiDebitiVersoSociFinanziamenti', 'itcc-ci:TotaleDebitiVersoSociPerFinanziamenti', 'DebitiVersoSoci'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoSociPerFinanziamentiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoSociFinanziamentiDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoSociPerFinanziamentiQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiVersoSociFinanziamentiEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoSociPerFinanziamentiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoSociFinanziamentiDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoSociPerFinanziamentiQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiVersoSociFinanziamentiOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso soci entro esercizio successivo': getValue(['itcc-ci:DebitiVersoSociPerFinanziamentiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoSociFinanziamentiDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoSociPerFinanziamentiQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiVersoSociFinanziamentiEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso soci oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoSociPerFinanziamentiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoSociFinanziamentiDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoSociPerFinanziamentiQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiVersoSociFinanziamentiOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso banche': getValue(['itcc-ci:DebitiVersoBanche', 'itcc-ci:DebitiDebitiVersoBanche', 'itcc-ci:TotaleDebitiVersoBanche', 'itcc-ci:DebitiVersoBancheTotale', 'itcc-ci:DebitiVersoBancheEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheEsigibiliOltreEsercizioSuccessivo', 'DebitiVersoBanche'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoBancheEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoBancheDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheQuotaEsigibileEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheImportiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheQuotaEntroEsercizioSuccessivo', 'DebitiVersoBancheEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoBancheEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoBancheDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheQuotaEsigibileOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheImportiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheQuotaOltreEsercizioSuccessivo', 'DebitiVersoBancheOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso banche entro esercizio successivo': getValue(['itcc-ci:DebitiVersoBancheEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoBancheDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheQuotaEsigibileEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheImportiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheQuotaEntroEsercizioSuccessivo', 'DebitiVersoBancheEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso banche oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoBancheEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoBancheDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheQuotaEsigibileOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheImportiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoBancheQuotaOltreEsercizioSuccessivo', 'DebitiVersoBancheOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso altri finanziatori': getValue(['itcc-ci:DebitiVersoAltriFinanziatori', 'itcc-ci:DebitiDebitiVersoAltriFinanziatori', 'itcc-ci:TotaleDebitiVersoAltriFinanziatori', 'itcc-ci:DebitiVersoAltriFinanziatoriTotale', 'itcc-ci:DebitiVersoAltriFinanziatoriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriEsigibiliOltreEsercizioSuccessivo', 'DebitiVersoAltriFinanziatori'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoAltriFinanziatoriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoAltriFinanziatoriDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriQuotaEsigibileEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriImportiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriQuotaEntroEsercizioSuccessivo', 'DebitiVersoAltriFinanziatoriEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoAltriFinanziatoriEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoAltriFinanziatoriDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriQuotaEsigibileOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriImportiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriQuotaOltreEsercizioSuccessivo', 'DebitiVersoAltriFinanziatoriOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso altri finanziatori entro esercizio successivo': getValue(['itcc-ci:DebitiVersoAltriFinanziatoriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoAltriFinanziatoriDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriQuotaEsigibileEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriImportiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriQuotaEntroEsercizioSuccessivo', 'DebitiVersoAltriFinanziatoriEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso altri finanziatori oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoAltriFinanziatoriEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoAltriFinanziatoriDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriQuotaEsigibileOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriImportiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoAltriFinanziatoriQuotaOltreEsercizioSuccessivo', 'DebitiVersoAltriFinanziatoriOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Acconti passivi': getValue(['itcc-ci:DebitiAcconti', 'itcc-ci:AccontiPassivi', 'AccontiPassivi'], instantCtx, year, true) || (
                        getValue(['itcc-ci:AccontiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiAccontiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiAccontiDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiAccontiQuotaEsigibileEntroEsercizioSuccessivo', 'AccontiEntroEsercizioSuccessivo', 'DebitiAccontiEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:AccontiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiAccontiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiAccontiDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiAccontiQuotaEsigibileOltreEsercizioSuccessivo', 'AccontiOltreEsercizioSuccessivo', 'DebitiAccontiOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Acconti passivi entro esercizio successivo': getValue(['itcc-ci:AccontiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiAccontiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiAccontiDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiAccontiQuotaEsigibileEntroEsercizioSuccessivo', 'AccontiEntroEsercizioSuccessivo', 'DebitiAccontiEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Acconti passivi oltre esercizio successivo': getValue(['itcc-ci:AccontiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiAccontiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiAccontiDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiAccontiQuotaEsigibileOltreEsercizioSuccessivo', 'AccontiOltreEsercizioSuccessivo', 'DebitiAccontiOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso fornitori': getValue(['itcc-ci:DebitiVersoFornitori', 'itcc-ci:DebitiDebitiVersoFornitori', 'itcc-ci:TotaleDebitiVersoFornitori', 'DebitiVersoFornitori'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoFornitoriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoFornitoriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoFornitoriQuotaEsigibileEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoFornitoriDebitiEntroEsercizioSuccessivo', 'DebitiVersoFornitoriEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoFornitoriEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoFornitoriEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoFornitoriQuotaEsigibileOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoFornitoriDebitiOltreEsercizioSuccessivo', 'DebitiVersoFornitoriOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso fornitori entro esercizio successivo': getValue(['itcc-ci:DebitiVersoFornitoriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoFornitoriEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoFornitoriQuotaEsigibileEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoFornitoriDebitiEntroEsercizioSuccessivo', 'DebitiVersoFornitoriEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso fornitori oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoFornitoriEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoFornitoriEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoFornitoriQuotaEsigibileOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoFornitoriDebitiOltreEsercizioSuccessivo', 'DebitiVersoFornitoriOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti rappresentati da titoli di credito': getValue(['itcc-ci:DebitiRappresentatiDaTitoliDiCredito', 'itcc-ci:DebitiDebitiRappresentatiTitoliCredito', 'itcc-ci:TotaleDebitiRappresentatiTitoliDiCredito', 'DebitiRappresentatiTitoliCredito'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiRappresentatiDaTitoliDiCreditoEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiRappresentatiTitoliCreditoDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiRappresentatiTitoliCreditoQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiRappresentatiTitoliCreditoEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiRappresentatiDaTitoliDiCreditoEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiRappresentatiTitoliCreditoDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiRappresentatiTitoliCreditoQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiRappresentatiTitoliCreditoOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti titoli di credito entro esercizio successivo': getValue(['itcc-ci:DebitiRappresentatiDaTitoliDiCreditoEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiRappresentatiTitoliCreditoDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiRappresentatiTitoliCreditoQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiRappresentatiTitoliCreditoEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti titoli di credito oltre esercizio successivo': getValue(['itcc-ci:DebitiRappresentatiDaTitoliDiCreditoEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiRappresentatiTitoliCreditoDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiRappresentatiTitoliCreditoQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiRappresentatiTitoliCreditoOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso imprese controllate': getValue(['itcc-ci:DebitiVersoImpreseControllate', 'itcc-ci:DebitiDebitiVersoImpreseControllate', 'itcc-ci:TotaleDebitiVersoImpreseControllate', 'DebitiVersoImpreseControllate'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoImpreseControllateEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseControllateDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoImpreseControllateQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiVersoImpreseControllateEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoImpreseControllateEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseControllateDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoImpreseControllateQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiVersoImpreseControllateOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso imprese controllate entro esercizio successivo': getValue(['itcc-ci:DebitiVersoImpreseControllateEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseControllateDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoImpreseControllateQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiVersoImpreseControllateEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso imprese controllate oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoImpreseControllateEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseControllateDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoImpreseControllateQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiVersoImpreseControllateOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso imprese collegate': getValue(['itcc-ci:DebitiVersoImpreseCollegate', 'itcc-ci:DebitiDebitiVersoImpreseCollegate', 'DebitiVersoImpreseCollegate'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoImpreseCollegateEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseCollegateDebitiEntroEsercizioSuccessivo', 'DebitiVersoImpreseCollegateEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoImpreseCollegateEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseCollegateDebitiOltreEsercizioSuccessivo', 'DebitiVersoImpreseCollegateOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso imprese collegate entro esercizio successivo': getValue(['itcc-ci:DebitiVersoImpreseCollegateEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseCollegateDebitiEntroEsercizioSuccessivo', 'DebitiVersoImpreseCollegateEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso imprese collegate oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoImpreseCollegateEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseCollegateDebitiOltreEsercizioSuccessivo', 'DebitiVersoImpreseCollegateOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso controllanti': getValue(['itcc-ci:DebitiVersoControllanti', 'itcc-ci:DebitiDebitiVersoControllanti', 'itcc-ci:TotaleDebitiVersoControllanti', 'DebitiVersoControllanti'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoControllantiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoControllantiDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoControllantiQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiVersoControllantiEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoControllantiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoControllantiDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoControllantiQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiVersoControllantiOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso controllanti entro esercizio successivo': getValue(['itcc-ci:DebitiVersoControllantiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoControllantiDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoControllantiQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiVersoControllantiEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso controllanti oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoControllantiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoControllantiDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoControllantiQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiVersoControllantiOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso imprese sottoposte al controllo delle controllanti': getValue(['itcc-ci:DebitiVersoImpreseSottoposteControlloControllanti', 'itcc-ci:DebitiDebitiVersoImpreseSottoposteControlloControllanti', 'DebitiVersoImpreseSottoposteControlloControllanti'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoImpreseSottoposteControlloControllantiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseSottoposteControlloControllantiDebitiEntroEsercizioSuccessivo', 'DebitiVersoImpreseSottoposteControlloControllantiEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoImpreseSottoposteControlloControllantiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseSottoposteControlloControllantiDebitiOltreEsercizioSuccessivo', 'DebitiVersoImpreseSottoposteControlloControllantiOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso imprese sottoposte entro esercizio successivo': getValue(['itcc-ci:DebitiVersoImpreseSottoposteControlloControllantiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseSottoposteControlloControllantiDebitiEntroEsercizioSuccessivo', 'DebitiVersoImpreseSottoposteControlloControllantiEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso imprese sottoposte oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoImpreseSottoposteControlloControllantiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoImpreseSottoposteControlloControllantiDebitiOltreEsercizioSuccessivo', 'DebitiVersoImpreseSottoposteControlloControllantiOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti tributari': getValue(['itcc-ci:DebitiTributari', 'itcc-ci:DebitiDebitiTributari', 'itcc-ci:TotaleDebitiTributari', 'DebitiTributari'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiTributariEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiTributariEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiTributariDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiTributariQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiTributariEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiTributariEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiTributariEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiTributariDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiTributariQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiTributariOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti tributari entro esercizio successivo': getValue(['itcc-ci:DebitiTributariEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiTributariEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiTributariDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiTributariQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiTributariEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti tributari oltre esercizio successivo': getValue(['itcc-ci:DebitiTributariEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiTributariEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiTributariDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiTributariQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiTributariOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso istituti di previdenza': getValue(['itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSociale', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSociale', 'itcc-ci:TotaleDebitiVersoIstitutiPrevidenzaSicurezzaSociale', 'DebitiVersoIstitutiPrevidenzaSicurezzaSociale'], instantCtx, year, true) || (
                        getValue(['itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSocialeEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSocialeEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSocialeDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSocialeQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiVersoIstitutiPrevidenzaSicurezzaSocialeEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSocialeEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSocialeEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSocialeDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSocialeQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiVersoIstitutiPrevidenzaSicurezzaSocialeOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Debiti verso istituti di previdenza entro esercizio successivo': getValue(['itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSocialeEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSocialeEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSocialeDebitiEntroEsercizioSuccessivo', 'itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSocialeQuotaEsigibileEntroEsercizioSuccessivo', 'DebitiVersoIstitutiPrevidenzaSicurezzaSocialeEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Debiti verso istituti di previdenza oltre esercizio successivo': getValue(['itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSocialeEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSocialeEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiDebitiVersoIstitutiPrevidenzaSicurezzaSocialeDebitiOltreEsercizioSuccessivo', 'itcc-ci:DebitiVersoIstitutiPrevidenzaSicurezzaSocialeQuotaEsigibileOltreEsercizioSuccessivo', 'DebitiVersoIstitutiPrevidenzaSicurezzaSocialeOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Altri debiti': getValue(['itcc-ci:DebitiAltriDebiti', 'itcc-ci:TotaleAltriDebiti', 'AltriDebiti'], instantCtx, year, true) || (
                        getValue(['itcc-ci:AltriDebitiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiAltriDebitiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiAltriDebitiDebitiEntroEsercizioSuccessivo', 'itcc-ci:AltriDebitiQuotaEsigibileEntroEsercizioSuccessivo', 'AltriDebitiEntroEsercizioSuccessivo'], instantCtx, year, true) +
                        getValue(['itcc-ci:AltriDebitiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiAltriDebitiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiAltriDebitiDebitiOltreEsercizioSuccessivo', 'itcc-ci:AltriDebitiQuotaEsigibileOltreEsercizioSuccessivo', 'AltriDebitiOltreEsercizioSuccessivo'], instantCtx, year, true)
                    ),
                    'Altri debiti entro esercizio successivo': getValue(['itcc-ci:AltriDebitiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiAltriDebitiEsigibiliEntroEsercizioSuccessivo', 'itcc-ci:DebitiAltriDebitiDebitiEntroEsercizioSuccessivo', 'itcc-ci:AltriDebitiQuotaEsigibileEntroEsercizioSuccessivo', 'AltriDebitiEntroEsercizioSuccessivo'], instantCtx, year, true),
                    'Altri debiti oltre esercizio successivo': getValue(['itcc-ci:AltriDebitiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiAltriDebitiEsigibiliOltreEsercizioSuccessivo', 'itcc-ci:DebitiAltriDebitiDebitiOltreEsercizioSuccessivo', 'itcc-ci:AltriDebitiQuotaEsigibileOltreEsercizioSuccessivo', 'AltriDebitiOltreEsercizioSuccessivo'], instantCtx, year, true),
                    'Totale debiti': getValue(['itcc-ci:TotaleDebiti', 'TotaleDebiti'], instantCtx, year, true),

                    // E) Ratei e risconti
                    'Ratei e risconti passivi': getValue('itcc-ci:PassivoRateiRisconti', instantCtx, year, true),

                    // Totale passivo
                    'Totale passivo': getValue('itcc-ci:TotalePassivo', instantCtx, year, true)
                },
                contoEconomico: {
                    // A) Valore della produzione
                    'Valore della produzione': getValue(['itcc-ci:TotaleValoreProduzione', 'itcc-ci:ValoreProduzione', 'ValoreProduzione'], durCtx, year, false),
                    'Ricavi delle vendite e delle prestazioni': getValue(['itcc-ci:ValoreProduzioneRicaviVenditePrestazioni', 'itcc-ci:RicaviDelleVenditeEDellePrestazioni', 'itcc-ci:Ricavi', 'RicaviVenditePrestazioni'], durCtx, year, false),
                    'Variazioni delle rimanenze di prodotti': getValue(['itcc-ci:ValoreProduzioneVariazioniRimanenzeProdottiCorsoLavorazioneSemilavoratiFinitiLavoriCorsoOrdinazione', 'itcc-ci:VariazioniDelleRimanenzeDiProdottiInCorsoDiLavorazioneSemilavoratiEFiniti', 'VariazioniRimanenzeProdotti'], durCtx, year, false),
                    'Variazioni dei lavori in corso su ordinazione': getValue(['itcc-ci:ValoreProduzioneVariazioniLavoriCorsoOrdinazione', 'itcc-ci:VariazioniDeiLavoriInCorsoSuOrdinazione', 'VariazioniLavoriCorsoOrdinazione'], durCtx, year, false),
                    'Incrementi di immobilizzazioni per lavori interni': getValue(['itcc-ci:ValoreProduzioneIncrementiImmobilizzazioniLavoriInterni', 'itcc-ci:IncrementiDelleImmobilizzazioniPerLavoriInterni', 'IncrementiImmobilizzazioniLavoriInterni'], durCtx, year, false),
                    'Contributi in conto esercizio': getValue(['itcc-ci:ValoreProduzioneAltriRicaviProventiContributiContoEsercizio', 'itcc-ci:AltriRicaviEProventiContributiInContoEsercizio', 'ContributiContoEsercizio'], durCtx, year, false),
                    'Altri ricavi vari': getValue(['itcc-ci:ValoreProduzioneAltriRicaviProventiAltri', 'AltriRicaviProventiAltri'], durCtx, year, false),
                    'Altri ricavi e proventi': getValue(['itcc-ci:ValoreProduzioneAltriRicaviProventiTotaleAltriRicaviProventi', 'itcc-ci:AltriRicaviEProventi', 'AltriRicaviProventi'], durCtx, year, false),
                    'Totale valore della produzione': getValue(['itcc-ci:TotaleValoreProduzione', 'itcc-ci:ValoreProduzione', 'itcc-ci:A-ValoreDellaProduzione'], durCtx, year, false),

                    // B) Costi della produzione
                    'Costi della produzione': getValue(['itcc-ci:TotaleCostiProduzione', 'itcc-ci:CostiProduzione', 'CostiProduzione'], durCtx, year, false),
                    'Per materie prime, sussidiarie, di consumo e di merci': getValue(['itcc-ci:CostiProduzioneMateriePrimeSussidiarieConsumoMerci', 'itcc-ci:CostiDellaProduzionePerMateriePrimeSussidiarieDiConsumoEDiMerci', 'CostiMateriePrime'], durCtx, year, false),
                    'Per servizi': getValue(['itcc-ci:CostiProduzioneServizi', 'itcc-ci:CostiDellaProduzionePerServizi', 'CostiServizi'], durCtx, year, false),
                    'Per godimento di beni di terzi': getValue(['itcc-ci:CostiProduzioneGodimentoBeniTerzi', 'itcc-ci:CostiDellaProduzionePerGodimentoDiBeniDiTerzi', 'CostiGodimentoBeniTerzi'], durCtx, year, false),
                    'Personale': getValue(['itcc-ci:CostiProduzionePersonaleTotaleCostiPersonale', 'itcc-ci:CostiDellaProduzionePerIlPersonale', 'Personale'], durCtx, year, false),
                    'Salari e stipendi': getValue(['itcc-ci:CostiProduzionePersonaleSalariStipendi', 'itcc-ci:CostiDellaProduzionePerIlPersonaleSalariEStipendi', 'SalariStipendi'], durCtx, year, false),
                    'Oneri sociali': getValue(['itcc-ci:CostiProduzionePersonaleOneriSociali', 'itcc-ci:CostiDellaProduzionePerIlPersonaleOneriSociali', 'OneriSociali'], durCtx, year, false),
                    'Trattamento di fine rapporto': getValue(['itcc-ci:CostiProduzionePersonaleTrattamentoFineRapporto', 'itcc-ci:CostiDellaProduzionePerIlPersonaleTrattamentoDiFineRapporto', 'TrattamentoFineRapporto'], durCtx, year, false),
                    'Trattamento di quiescenza e simili': getValue(['itcc-ci:CostiProduzionePersonaleTrattamentoQuiescenzaSimili', 'itcc-ci:CostiDellaProduzionePerIlPersonaleTrattamentoDiQuiescenzaESimili', 'TrattamentoQuiescenza'], durCtx, year, false),
                    'Altri costi del personale': getValue(['itcc-ci:CostiProduzionePersonaleAltriCosti', 'itcc-ci:CostiDellaProduzionePerIlPersonaleAltriCosti', 'AltriCostiPersonale'], durCtx, year, false),
                    'Per il personale': getValue(['itcc-ci:CostiProduzionePersonaleTotaleCostiPersonale', 'itcc-ci:CostiDellaProduzionePerIlPersonale', 'TotaleCostiPersonale'], durCtx, year, false),

                    'Ammortamento delle immobilizzazioni immateriali': getValue(['itcc-ci:CostiProduzioneAmmortamentiSvalutazioniAmmortamentoImmobilizzazioniImmateriali', 'itcc-ci:CostiDellaProduzioneAmmortamentiESvalutazioniAmmortamentoDelleImmobilizzazioniImmateriali', 'AmmortamentoImmobilizzazioniImmateriali'], durCtx, year, false),
                    'Ammortamento delle immobilizzazioni materiali': getValue(['itcc-ci:CostiProduzioneAmmortamentiSvalutazioniAmmortamentoImmobilizzazioniMateriali', 'itcc-ci:CostiDellaProduzioneAmmortamentiESvalutazioniAmmortamentoDelleImmobilizzazioniMateriali', 'AmmortamentoImmobilizzazioniMateriali'], durCtx, year, false),
                    'Altre svalutazioni delle immobilizzazioni': getValue(['itcc-ci:CostiProduzioneAmmortamentiSvalutazioniAltreSvalutazioniImmobilizzazioni', 'itcc-ci:CostiDellaProduzioneAmmortamentiESvalutazioniAltreSvalutazioniDelleImmobilizzazioni', 'AltreSvalutazioniImmobilizzazioni'], durCtx, year, false),
                    'Svalutazioni dei crediti': getValue(['itcc-ci:CostiProduzioneAmmortamentiSvalutazioniSvalutazioniCreditiCompresiAttivoCircolanteDisponibilitaLiquide', 'itcc-ci:CostiDellaProduzioneAmmortamentiESvalutazioniSvalutazioniDeiCreditiCompresiNellattivoCircolanteEDelleDisponibilitaLiquide', 'SvalutazioniCrediti'], durCtx, year, false),
                    'Ammortamenti e svalutazioni': getValue(['itcc-ci:CostiProduzioneAmmortamentiSvalutazioniTotaleAmmortamentiSvalutazioni', 'itcc-ci:CostiDellaProduzioneAmmortamentiESvalutazioni', 'TotaleAmmortamentiSvalutazioni'], durCtx, year, false),

                    'Variazioni delle rimanenze di materie prime': getValue(['itcc-ci:CostiProduzioneVariazioniRimanenzeMateriePrimeSussidiarieConsumoMerci', 'itcc-ci:CostiDellaProduzioneVariazioniDelleRimanenzeDiMateriePrimeSussidiarieDiConsumoEMerci', 'VariazioniRimanenzeMaterie'], durCtx, year, false),
                    'Accantonamenti per rischi': getValue(['itcc-ci:CostiProduzioneAccantonamentiRischi', 'itcc-ci:CostiDellaProduzioneAccantonamentiPerRischi', 'AccantonamentiRischi'], durCtx, year, false),
                    'Altri accantonamenti': getValue(['itcc-ci:CostiProduzioneAltriAccantonamenti', 'itcc-ci:CostiDellaProduzioneAltriAccantonamenti', 'AltriAccantonamenti'], durCtx, year, false),
                    'Oneri diversi di gestione': getValue(['itcc-ci:CostiProduzioneOneriDiversiGestione', 'itcc-ci:CostiDellaProduzioneOneriDiversiDiGestione', 'OneriDiversiGestione'], durCtx, year, false),
                    'Totale costi della produzione': getValue(['itcc-ci:TotaleCostiProduzione', 'itcc-ci:CostiProduzione', 'itcc-ci:B-CostiDellaProduzione', 'TotaleCostiProduzione'], durCtx, year, false),

                    'Differenza tra valore e costi della produzione': getValue(['itcc-ci:DifferenzaValoreCostiProduzione', 'itcc-ci:DifferenzaTraValoreECostiDellaProduzione', 'itcc-ci:DifferenzaAB', 'DifferenzaValoreCostiProduzione'], durCtx, year, false),

                    // C) Proventi e oneri finanziari
                    'Proventi e oneri finanziari': getValue(['itcc-ci:TotaleProventiOneriFinanziari', 'ProventiOneriFinanziari'], durCtx, year, false),
                    'Proventi da partecipazioni': getValue(['itcc-ci:ProventiOneriFinanziariProventiPartecipazioniTotaleProventiPartecipazioni', 'itcc-ci:ProventiDaPartecipazioni', 'ProventiPartecipazioni'], durCtx, year, false),
                    'Proventi da partecipazioni in controllate': getValue(['itcc-ci:ProventiOneriFinanziariProventiPartecipazioniImpreseControllate', 'ProventiPartecipazioniControllate'], durCtx, year, false),
                    'Proventi da partecipazioni in collegate': getValue(['itcc-ci:ProventiOneriFinanziariProventiPartecipazioniImpreseCollegate', 'ProventiPartecipazioniCollegate'], durCtx, year, false),
                    'Proventi da partecipazioni in controllanti': getValue(['itcc-ci:ProventiOneriFinanziariProventiPartecipazioniImpreseControllanti', 'ProventiPartecipazioniControllanti'], durCtx, year, false),
                    'Proventi da partecipazioni in sottoposte': getValue(['itcc-ci:ProventiOneriFinanziariProventiPartecipazioniImpreseSottoposteControlloControllanti', 'ProventiPartecipazioniSottoposte'], durCtx, year, false),
                    'Proventi da altre partecipazioni': getValue(['itcc-ci:ProventiOneriFinanziariProventiPartecipazioniAltri', 'ProventiPartecipazioniAltri'], durCtx, year, false),

                    // Altri proventi finanziari
                    'Da crediti immobilizzati verso controllate': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariCreditiIscrittiImmobilizzazioniImpreseControllate', 'ProventiFinanziariCreditiControllate'], durCtx, year, false),
                    'Da crediti immobilizzati verso collegate': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariCreditiIscrittiImmobilizzazioniImpreseCollegate', 'ProventiFinanziariCreditiCollegate'], durCtx, year, false),
                    'Da crediti immobilizzati verso controllanti': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariCreditiIscrittiImmobilizzazioniImpreseControllanti', 'ProventiFinanziariCreditiControllanti'], durCtx, year, false),
                    'Da crediti immobilizzati verso sottoposte': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariCreditiIscrittiImmobilizzazioniImpreseSottoposteControlloControllanti', 'ProventiFinanziariCreditiSottoposte'], durCtx, year, false),
                    'Da crediti immobilizzati verso altri': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariCreditiIscrittiImmobilizzazioniAltri', 'ProventiFinanziariCreditiAltri'], durCtx, year, false),
                    'Proventi da crediti iscritti nelle immobilizzazioni': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariCreditiIscrittiImmobilizzazioniTotaleCreditiIscrittiImmobilizzazioni', 'TotaleProventiFinanziariCreditiImmobilizzati'], durCtx, year, false),

                    'Da titoli iscritti nelle immobilizzazioni': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariTitoliIscrittiImmobilizzazioni', 'ProventiFinanziariTitoliImmobilizzati'], durCtx, year, false),
                    'Da titoli iscritti nell\'attivo circolante': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariTitoliIscrittiAttivoCircolante', 'ProventiFinanziariTitoliCircolante'], durCtx, year, false),

                    'Proventi diversi verso controllate': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariProventiDiversiImpreseControllate', 'ProventiDiversiControllate'], durCtx, year, false),
                    'Proventi diversi verso collegate': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariProventiDiversiImpreseCollegate', 'ProventiDiversiCollegate'], durCtx, year, false),
                    'Proventi diversi verso controllanti': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariProventiDiversiImpreseControllanti', 'ProventiDiversiControllanti'], durCtx, year, false),
                    'Proventi diversi verso sottoposte': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariProventiDiversiImpreseSottoposteControlloControllanti', 'ProventiDiversiSottoposte'], durCtx, year, false),
                    'Proventi diversi verso altri': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariProventiDiversiAltri', 'ProventiDiversiAltri'], durCtx, year, false),
                    'Proventi diversi dai precedenti': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariProventiDiversiTotaleProventiDiversi', 'TotaleProventiDiversi'], durCtx, year, false),

                    'Altri proventi finanziari': getValue(['itcc-ci:ProventiOneriFinanziariAltriProventiFinanziariTotaleAltriProventiFinanziari', 'TotaleAltriProventiFinanziari'], durCtx, year, false),

                    // Interessi e oneri finanziari
                    'Interessi verso controllate': getValue(['itcc-ci:ProventiOneriFinanziariInteressiAltriOneriFinanziariImpreseControllate', 'InteressiPassiviControllate'], durCtx, year, false),
                    'Interessi verso collegate': getValue(['itcc-ci:ProventiOneriFinanziariInteressiAltriOneriFinanziariImpreseCollegate', 'InteressiPassiviCollegate'], durCtx, year, false),
                    'Interessi verso controllanti': getValue(['itcc-ci:ProventiOneriFinanziariInteressiAltriOneriFinanziariImpreseControllanti', 'InteressiPassiviControllanti'], durCtx, year, false),
                    'Interessi verso sottoposte': getValue(['itcc-ci:ProventiOneriFinanziariInteressiAltriOneriFinanziariImpreseSottoposteControlloControllanti', 'InteressiPassiviSottoposte'], durCtx, year, false),
                    'Interessi verso altri': getValue(['itcc-ci:ProventiOneriFinanziariInteressiAltriOneriFinanziariAltri', 'InteressiPassiviAltri'], durCtx, year, false),
                    'Interessi e altri oneri finanziari': getValue(['itcc-ci:ProventiOneriFinanziariInteressiAltriOneriFinanziariTotaleInteressiAltriOneriFinanziari', 'itcc-ci:InteressiEAltriOneriFinanziari', 'TotaleInteressiPassivi'], durCtx, year, false),

                    'Utili e perdite su cambi': getValue(['itcc-ci:ProventiOneriFinanziariUtiliPerditeCambi', 'UtiliPerditeCambi'], durCtx, year, false),
                    'Totale proventi e oneri finanziari': getValue(['itcc-ci:TotaleProventiOneriFinanziari', 'TotaleProventiOneriFinanziari'], durCtx, year, false),

                    // D) Rettifiche di valore di attività e passività finanziarie
                    'Rettifiche di valore': getValue(['itcc-ci:TotaleRettificheValoreAttivitaPassivitaFinanziarie', 'RettificheValore'], durCtx, year, false),
                    'Rivalutazioni di partecipazioni': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieRivalutazioniPartecipazioni', 'RivalutazioniPartecipazioni'], durCtx, year, false),
                    'Rivalutazioni di immobilizzazioni finanziarie': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieRivalutazioniImmobilizzazioniFinanziarie', 'RivalutazioniImmobilizzazioniFinanziarie'], durCtx, year, false),
                    'Rivalutazioni di titoli circolante': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieRivalutazioniTitoliIscrittiAttivoCircolante', 'RivalutazioniTitoliCircolante'], durCtx, year, false),
                    'Rivalutazioni di derivati': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieRivalutazioniStrumentiFinanziariDerivati', 'RivalutazioniDerivati'], durCtx, year, false),
                    'Rivalutazioni tesoreria': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieRivalutazioniAttivitaFinanziarieGestioneAccentrataTesoreria', 'RivalutazioniTesoreria'], durCtx, year, false),
                    'Rivalutazioni': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieRivalutazioniTotaleRivalutazioni', 'TotaleRivalutazioni'], durCtx, year, false),

                    'Svalutazioni di partecipazioni': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieSvalutazioniPartecipazioni', 'SvalutazioniPartecipazioni'], durCtx, year, false),
                    'Svalutazioni di immobilizzazioni finanziarie': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieSvalutazioniImmobilizzazioniFinanziarie', 'SvalutazioniImmobilizzazioniFinanziarie'], durCtx, year, false),
                    'Svalutazioni di titoli circolante': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieSvalutazioniTitoliIscrittiAttivoCircolante', 'SvalutazioniTitoliCircolante'], durCtx, year, false),
                    'Svalutazioni di derivati': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieSvalutazioniStrumentiFinanziariDerivati', 'SvalutazioniDerivati'], durCtx, year, false),
                    'Svalutazioni tesoreria': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieSvalutazioniAttivitaFinanziarieGestioneAccentrataTesoreria', 'SvalutazioniTesoreria'], durCtx, year, false),
                    'Svalutazioni': getValue(['itcc-ci:RettificheValoreAttivitaPassivitaFinanziarieSvalutazioniTotaleSvalutazioni', 'TotaleSvalutazioni'], durCtx, year, false),

                    'Totale rettifiche di valore': getValue(['itcc-ci:TotaleRettificheValoreAttivitaPassivitaFinanziarie', 'TotaleRettificheValore'], durCtx, year, false),

                    'Risultato prima delle imposte': getValue(['itcc-ci:RisultatoPrimaImposte', 'itcc-ci:RisultatoPrimaDelleImposte', 'itcc-ci:UtilePerditaPrimaDelleImposte', 'RisultatoPrimaImposte'], durCtx, year, false),

                    'Imposte correnti': getValue(['itcc-ci:ImposteRedditoEsercizioCorrentiDifferiteAnticipateImposteCorrenti', 'itcc-ci:ImposteSulRedditoDellesercizioCorrentiDifferiteEAnticipateImposteCorrenti', 'ImposteCorrenti'], durCtx, year, false),
                    'Imposte relative a esercizi precedenti': getValue(['itcc-ci:ImposteRedditoEsercizioCorrentiDifferiteAnticipateImposteRelativeEserciziPrecedenti', 'ImposteEserciziPrecedenti'], durCtx, year, false),
                    'Imposte differite e anticipate': getValue(['itcc-ci:ImposteRedditoEsercizioCorrentiDifferiteAnticipateImposteDifferiteAnticipate', 'itcc-ci:ImposteSulRedditoDellesercizioCorrentiDifferiteEAnticipateImposteDifferiteEAnticipate', 'ImposteDifferiteAnticipate'], durCtx, year, false),
                    'Proventi da consolidato fiscale': getValue(['itcc-ci:ImposteRedditoEsercizioCorrentiDifferiteAnticipateProventiOneriAdesioneRegimeConsolidatoFiscaleTrasparenzaFiscale', 'ProventiConsolidatoFiscale'], durCtx, year, false),
                    'Imposte sul reddito': getValue(['itcc-ci:ImposteRedditoEsercizioCorrentiDifferiteAnticipateTotaleImposteRedditoEsercizioCorrentiDifferiteAnticipate', 'itcc-ci:ImposteSulRedditoDellesercizioCorrentiDifferiteEAnticipate', 'itcc-ci:ImposteReddito', 'TotaleImposte'], durCtx, year, false),

                    'Utile (perdita) dell\'esercizio': getValue(['itcc-ci:UtilePerditaEsercizio', 'itcc-ci:UtilePerditaDellesercizio', 'itcc-ci:UtileEsercizio', 'itcc-ci:PerditaEsercizio'], durCtx, year, false)
                }
            };
        });

        return {
            companiesData,
            denominazione: globalDenominazione
        };
    } catch (error) {
        console.error('Errore parsing XBRL:', error);
        showStatus(`Errore nel parsing del file XBRL: ${error.message}`, 'error');
        return null;
    }
}

function handleXBRLImport(event) {
    console.log('handleXBRLImport chiamato');
    const file = event.target.files[0];
    if (!file) {
        console.log('Nessun file selezionato');
        return;
    }

    console.log('File selezionato:', file.name, file.size, 'bytes');

    const reader = new FileReader();
    reader.onloadstart = () => {
        console.log('Lettura file iniziata');
    };
    reader.onload = (e) => {
        console.log('File letto con successo, dimensione:', e.target.result.length, 'caratteri');
        showStatus('Caricamento file in corso...', 'info');
        const xmlContent = e.target.result;
        console.log('Primi 200 caratteri del file:', xmlContent.substring(0, 200));

        const result = parseXBRL(xmlContent);
        console.log('Risultato parsing:', result);

        if (result) {
            const { companiesData, denominazione } = result;
            console.log('Parsing OK, società trovate:', companiesData.length);

            // Crea una società per ogni anno importato
            companiesData.forEach(data => {
                const newCompany = {
                    id: Date.now() + data.anno + Math.random(),
                    nome: denominazione,
                    ragioneSociale: denominazione,
                    anno: data.anno,
                    statoPatrimoniale: data.statoPatrimoniale,
                    contoEconomico: data.contoEconomico
                };
                console.log('Aggiunta società:', newCompany);
                companies.push(newCompany);
            });

            document.getElementById('xbrlFile').value = '';
            toggleForm();
            const anniImportati = companiesData.map(d => d.anno).join(', ');
            showModal('Importazione Completata', `Importazione avvenuta correttamente per la società "${denominazione}" - Anni: ${anniImportati}`, 'success');

            // Aggiungi le nuove aziende alla selezione corrente per facilitare il confronto
            // E SALVA SU DATABASE
            const savePromises = [];

            companiesData.forEach((data, index) => {
                // Recuperiamo l'ID dell'azienda appena aggiunta
                const companyIndex = companies.length - companiesData.length + index;
                if (companies[companyIndex]) {
                    const newCompany = companies[companyIndex];

                    // Aggiungi a selezione
                    if (!selectedCompanies.includes(newCompany.id)) {
                        selectedCompanies.push(newCompany.id);
                    }
                    if (!selectedYears.includes(newCompany.anno)) {
                        selectedYears.push(newCompany.anno);
                    }

                    // Salva nel DB
                    if (window.dbModule) {
                        savePromises.push(window.dbModule.saveCompany(newCompany));
                    }
                }
            });

            if (savePromises.length > 0) {
                Promise.all(savePromises)
                    .then(() => console.log('Tutte le aziende importate sono state salvate nel database.'))
                    .catch(e => console.error('Errore durante il salvataggio automatico nel DB:', e));
            }

            console.log('Aziende selezionate:', selectedCompanies.length, 'Anni selezionati:', selectedYears.length);

            updateUI();

            // Mostra i controlli di selezione
            document.getElementById('selectionControls').classList.remove('hidden');
            document.getElementById('analysisSection').classList.add('hidden');
            document.getElementById('emptyState').classList.add('hidden');

            console.log('Importazione completata con successo');
        } else {
            console.log('Parsing fallito');
            showStatus('Errore nell\'importazione del file XBRL', 'error');
        }
    };
    reader.onerror = (e) => {
        console.error('Errore lettura file:', e);
        showStatus('Errore nella lettura del file', 'error');
    };
    reader.onloadend = () => {
        console.log('Lettura file completata');
    };

    reader.readAsText(file);
}
