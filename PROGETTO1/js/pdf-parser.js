// PDF Parsing Logic
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

async function parsePDF(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const typedarray = new Uint8Array(e.target.result);
                const pdf = await pdfjsLib.getDocument(typedarray).promise;
                let fullText = '';
                let structuredPages = [];

                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();

                    // Preserve some structure by tracking positions
                    const pageLines = [];
                    let currentLine = { y: null, text: '' };

                    textContent.items.forEach(item => {
                        const y = Math.round(item.transform[5]);

                        if (currentLine.y === null || Math.abs(y - currentLine.y) < 2) {
                            // Same line
                            currentLine.y = y;
                            currentLine.text += ' ' + item.str;
                        } else {
                            // New line
                            if (currentLine.text.trim()) {
                                pageLines.push(currentLine.text.trim());
                            }
                            currentLine = { y: y, text: item.str };
                        }
                    });

                    if (currentLine.text.trim()) {
                        pageLines.push(currentLine.text.trim());
                    }

                    structuredPages.push(pageLines);
                    fullText += pageLines.join('\n') + '\n';
                }

                console.log('PDF text extracted:', fullText.substring(0, 500));

                // Process the extracted text
                const result = processPDFText(fullText, structuredPages);
                resolve(result);
            } catch (error) {
                reject(error);
            }
        };
        reader.readAsArrayBuffer(file);
    });
}

function processPDFText(text, structuredPages) {
    if (!text) return null;

    let denominazione = 'Società da PDF';

    // Try to find company name in the first few lines
    const allLines = structuredPages.flat();
    for (let i = 0; i < Math.min(15, allLines.length); i++) {
        const line = allLines[i];
        if (line.length > 10 && !line.match(/bilancio|stato|conto|esercizio|pagina|nota/i)) {
            denominazione = line.trim();
            console.log('Found company name:', denominazione);
            break;
        }
    }

    // Find years in the document
    const yearMatches = text.match(/\b(20[1-2][0-9])\b/g) || [];
    const yearsFound = [...new Set(yearMatches)].map(Number).sort((a, b) => b - a).slice(0, 2);

    if (yearsFound.length === 0) {
        const currentYear = new Date().getFullYear();
        yearsFound.push(currentYear, currentYear - 1);
    }

    console.log('Years found in PDF:', yearsFound);

    const companiesData = yearsFound.map(year => ({
        anno: year,
        statoPatrimoniale: {},
        contoEconomico: {}
    }));

    // Collect all known labels for matching
    // Collect all known items with hierarchy
    const allKnownItems = [];
    const collectVoci = (voci, type, parentKey = null) => {
        voci.forEach(v => {
            // Remove prefixes like "A)", "I -", "1)", "a)", "5-bis)", "11-bis)", etc.
            const cleanLabel = v.label
                .replace(/^[A-Z0-9IVX]+[\)\-\.\s]+/i, '')  // Remove letter/number prefixes
                .replace(/^[IVX]+\s*-\s*/i, '')              // Remove Roman numeral prefixes
                .replace(/^\d+[\)\-]\s*/i, '')               // Remove number prefixes
                .replace(/^[a-z]+[\)\-]\s*/i, '')            // Remove lowercase letter prefixes
                .replace(/^\d+-[a-z]+[\)\-]\s*/i, '')        // Remove "5-bis)", "11-bis)" style
                .trim();

            // Clean specific abbreviations
            let normalizedLabel = cleanLabel.toLowerCase()
                .replace(/\bv\.\s/g, 'verso ')
                .replace(/\bvs\s/g, 'verso ')
                .replace(/\bv\s/g, 'verso ')
                .replace(/\s+/g, ' ')
                .trim();

            const item = {
                key: v.key,
                label: v.label,
                cleanLabel: normalizedLabel,
                originalLabel: v.label,
                type,
                parentKey: parentKey,
                isGroup: !!(v.subItems && v.subItems.length > 0)
            };
            allKnownItems.push(item);

            if (v.subItems) collectVoci(v.subItems, type, v.key);
        });
    };

    if (window.statoPatrimonialeVoci) {
        collectVoci(window.statoPatrimonialeVoci.attivo.voci, 'SP');
        collectVoci(window.statoPatrimonialeVoci.passivo.voci, 'SP');
    }
    if (window.contoEconomicoStruttura) {
        collectVoci(window.contoEconomicoStruttura.voci, 'CE');
    }

    console.log(`Loaded ${allKnownItems.length} known items for PDF matching`);

    // Context tracking
    let currentContext = null;
    let matchedCount = 0;

    allLines.forEach(line => {
        const cleanedLineRaw = line
            .replace(/^[A-Z0-9IVX]+[\)\-\.\s]+/i, '')
            .replace(/^[IVX]+\s*-\s*/i, '')
            .replace(/^\d+[\)\-]\s*/i, '')
            .replace(/^[a-z]+[\)\-]\s*/i, '')
            .replace(/^\d+-[a-z]+[\)\-]\s*/i, '')
            .trim().toLowerCase();

        const cleanedLine = cleanedLineRaw
            .replace(/\bv\.\s/g, 'verso ')
            .replace(/\bvs\s/g, 'verso ')
            .replace(/\bv\s/g, 'verso ')
            .replace(/\s+/g, ' ')
            .trim();

        // Check if line matches a Group Header (Context Switch) or a Leaf Item
        // We find ALL potential matches
        let candidates = allKnownItems.filter(item => {
            // Exact match
            if (cleanedLine === item.cleanLabel) return true;
            // Starts with
            if (cleanedLine.startsWith(item.cleanLabel) && item.cleanLabel.length > 5) return true;
            // Partial inclusion for long labels
            if (item.cleanLabel.length > 10 && cleanedLine.includes(item.cleanLabel)) return true;
            if (cleanedLine.length > 10 && item.cleanLabel.includes(cleanedLine)) return true;
            return false;
        });

        if (candidates.length === 0) return;

        // Select best match based on Context
        let match = null;

        // 1. Try to find a match that IS the current context's child
        if (currentContext) {
            match = candidates.find(c => c.parentKey === currentContext);
        }

        // 2. If no context match, or if the candidate ITSELF is a group (potential new context)
        // prioritize longer matches or exact matches?
        if (!match) {
            // If we have a candidate that is a Group, it might be setting a NEW context
            const groupCandidate = candidates.find(c => c.isGroup);
            if (groupCandidate) {
                match = groupCandidate;
            } else {
                // simple fallback
                match = candidates[0];
            }
        }

        if (match) {
            // ... (existing logic)
            // If this item is a group, update context
            if (match.isGroup) {
                currentContext = match.key;
            }

            // Attempt to extract values
            const numRegex = /-?\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|-?\d+(?:,\d{1,2})?/g;
            const foundNumbers = line.match(numRegex) || [];

            // Check if we have valid numbers
            const hasValues = foundNumbers.some(n => Math.abs(parsePDFValue(n)) > 0);

            if (hasValues) {
                matchedCount++;

                // Filter out years or non-values
                const valueNumbers = foundNumbers.filter(num => {
                    const parsed = parsePDFValue(num);
                    return Math.abs(parsed) < 10000000000;
                });

                yearsFound.forEach((year, index) => {
                    if (valueNumbers[index]) {
                        const val = parsePDFValue(valueNumbers[index]);
                        const yearData = companiesData.find(d => d.anno === year);
                        if (yearData) {
                            if (match.type === 'SP') {
                                yearData.statoPatrimoniale[match.key] = val;
                            } else {
                                yearData.contoEconomico[match.key] = val;
                            }
                        }
                    }
                });
            }
        } else {
            // FALLBACK: Se la riga non è stata matchata ma contiene valori numerici e testo sufficiente
            const potentialLabel = line.replace(/-?\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|-?\d+(?:,\d{1,2})?/g, '').trim();

            if (potentialLabel.length > 5) {
                const numRegex = /-?\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|-?\d+(?:,\d{1,2})?/g;
                const foundNumbers = line.match(numRegex) || [];
                const valueNumbers = foundNumbers.filter(num => Math.abs(parsePDFValue(num)) > 0);

                if (valueNumbers.length > 0) {
                    yearsFound.forEach((year, index) => {
                        if (valueNumbers[index]) {
                            const val = parsePDFValue(valueNumbers[index]);
                            const yearData = companiesData.find(d => d.anno === year);
                            if (yearData) {
                                // Determiniamo il bucket in base al currentContext se possibile
                                let isSP = true;
                                if (currentContext) {
                                    const contextItem = allKnownItems.find(it => it.key === currentContext);
                                    if (contextItem && contextItem.type === 'CE') isSP = false;
                                }

                                if (isSP) {
                                    yearData.statoPatrimoniale[potentialLabel] = val;
                                } else {
                                    yearData.contoEconomico[potentialLabel] = val;
                                }
                            }
                        }
                    });
                }
            }
        }
    });

    console.log(`Matched ${matchedCount} lines to known items in PDF`);

    return {
        companiesData,
        denominazione
    };
}

function parsePDFValue(val) {
    if (!val) return 0;

    // Handle Italian number format: 1.234,56
    // Remove thousand separators (dots) and replace comma with dot
    const clean = String(val)
        .replace(/\s/g, '')      // Remove spaces
        .replace(/\./g, '')      // Remove dots (thousand separators)
        .replace(',', '.');      // Replace comma with dot (decimal separator)

    const n = parseFloat(clean);
    return isNaN(n) ? 0 : n;
}
