// Excel Parsing Logic
async function parseExcel(file) {
    console.log('[EXCEL] Lettura file Excel...');

    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                console.log('[EXCEL] Workbook caricato. Fogli:', workbook.SheetNames);

                // Prova prima il parser strutturato (CSV-style)
                const structuredResult = parseStructuredBalanceSheet(workbook);
                if (structuredResult) {
                    console.log('[EXCEL] Parser strutturato ha avuto successo');
                    resolve(structuredResult);
                    return;
                }

                // Fallback: parser generico (context-aware)
                console.log('[EXCEL] Parser strutturato fallito, uso parser generico...');
                const genericResult = processExcelData(XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header: 1, defval: '' }));
                resolve(genericResult);

            } catch (error) {
                console.error('[EXCEL] Errore parsing:', error);
                reject(error);
            }
        };

        reader.onerror = () => reject(new Error('Errore lettura file'));
        reader.readAsArrayBuffer(file);
    });
}

function processExcelData(rows) {
    if (!rows || rows.length === 0) return null;

    let denominazione = 'Società da Excel';
    const yearsFound = [];
    const yearColumnMap = new Map(); // colIndex -> year

    // 1. Identify Company Name and Year Columns
    for (let i = 0; i < Math.min(30, rows.length); i++) {
        const row = rows[i];
        for (let j = 0; j < row.length; j++) {
            const val = String(row[j] || '').trim();

            // Look for year (e.g., 2023, 2024, or just "2023")
            const yearMatch = val.match(/\b(20[1-2][0-9])\b/);
            if (yearMatch) {
                const year = parseInt(yearMatch[1]);
                if (!yearColumnMap.has(j)) {
                    yearsFound.push(year);
                    yearColumnMap.set(j, year);
                    console.log(`Found year ${year} in column ${j}`);
                }
            }

            // Look for company name
            if (i < 10 && val.length > 10 && denominazione === 'Società da Excel') {
                if (!val.match(/bilancio|stato|conto|esercizio|anno/i) && !val.match(/^\d+$/)) {
                    denominazione = val;
                    console.log('Found company name:', denominazione);
                }
            }
        }
    }

    // Default years if none found
    if (yearsFound.length === 0) {
        const currentYear = new Date().getFullYear();
        yearsFound.push(currentYear, currentYear - 1);
        console.log('No years found in Excel, using:', yearsFound);
    }
    yearsFound.sort((a, b) => b - a);

    // 2. Prepare data structure
    const companiesData = yearsFound.map(year => ({
        anno: year,
        statoPatrimoniale: {},
        contoEconomico: {}
    }));

    // 3. Flatten structure but keep hierarchy info for matching
    // We need a list of all potential items, but we'll match dynamically based on structure
    const allKnownItems = [];

    // Helper to clean labels for matching
    const cleanFn = (l) => {
        let clean = l
            .replace(/^[A-Z0-9IVX]+[\)\-\.\s]+/i, '')  // Remove letter/number prefixes (A), I -, 1)
            .replace(/^[IVX]+\s*-\s*/i, '')              // Remove Roman numeral prefixes  
            .replace(/^\d+[\)\-]\s*/i, '')               // Remove number prefixes
            .replace(/^[a-z]+[\)\-]\s*/i, '')            // Remove lowercase letter prefixes
            .replace(/^\d+-[a-z]+[\)\-]\s*/i, '')        // Remove "5-bis)", "11-bis)" style
            .trim().toLowerCase();

        // Normalizations
        clean = clean
            .replace(/\bv\.\s/g, 'verso ')
            .replace(/\bvs\s/g, 'verso ')
            .replace(/\bv\s/g, 'verso ')
            .replace(/\s+/g, ' ') // Collapse spaces
            .trim();

        return clean;
    };

    const collectVoci = (voci, type, parent = null) => {
        voci.forEach(v => {
            const cleanLabel = cleanFn(v.label);
            const itemObj = {
                key: v.key,
                label: v.label,
                cleanLabel: cleanLabel,
                type: type,
                parent: parent,
                subItems: [] // Will be populated with children objects
            };

            allKnownItems.push(itemObj);

            // Add this item to parent's subItems list if parent exists
            if (parent) {
                parent.subItems.push(itemObj);
            }

            if (v.subItems) collectVoci(v.subItems, type, itemObj);
        });
    };

    if (window.statoPatrimonialeVoci) {
        collectVoci(window.statoPatrimonialeVoci.attivo.voci, 'SP');
        collectVoci(window.statoPatrimonialeVoci.passivo.voci, 'SP');
    }
    if (window.contoEconomicoStruttura) {
        collectVoci(window.contoEconomicoStruttura.voci, 'CE');
    }

    console.log(`Loaded ${allKnownItems.length} known items for matching`);

    // 4. Process rows with Context Awareness
    // We keep track of the "current active parent" to resolve ambiguities (like "esigibili entro...")
    let currentParentStack = []; // Stack of active parents [Level0, Level1, ...]

    let matchedCount = 0;

    rows.forEach((row, rowIndex) => {
        if (row.length < 2) return;
        const firstCell = String(row[0] || '').trim();
        if (!firstCell || firstCell.length < 3) return;

        const rowCleanLabel = cleanFn(firstCell);

        // --- Context-Aware Matching Strategy ---

        let match = null;

        // Strategy A: Check if it's a child of the current deepest parent (highest priority)
        // This handles "1) Obbligazioni" -> "entro 12 mesi"
        if (currentParentStack.length > 0) {
            const currentParent = currentParentStack[currentParentStack.length - 1];

            // Check children of current parent
            match = currentParent.subItems.find(child =>
                child.cleanLabel === rowCleanLabel ||
                (child.cleanLabel.length > 10 && rowCleanLabel.includes(child.cleanLabel))
            );

            // If matched, we found a child. 
            // NOTE: A child might also be a parent for the next rows (though rare in this flat list, but "Altre riserve" has children)
            // If the matched item HAS sub-sub-items, it becomes the new current parent.
            if (match) {
                // Determine if we should push this as a new parent
                // If the item in config has subItems, it's a parent.
                if (match.subItems.length > 0) {
                    currentParentStack.push(match);
                }
                // We don't pop yet, usually siblings come next. 
                // How to decide when to pop? 
                // If we find a row that is NOT a child of current parent, but IS a sibling of current parent?
            }
        }

        // Strategy B: If no child match, check if it's a SIBLING of the current parent (move up one level)
        // Or a sibling of the parent's parent, etc.
        if (!match && currentParentStack.length > 0) {
            // Traverse stack upwards
            for (let i = currentParentStack.length - 1; i >= 0; i--) {
                const ancestor = currentParentStack[i]; // This is a parent
                const grandParent = ancestor.parent;

                // We are looking for a sibling of 'ancestor', which means a child of 'grandParent'
                // Or if ancestor is top level, just another top level item.

                let potentialSiblings = [];
                if (grandParent) {
                    potentialSiblings = grandParent.subItems;
                } else {
                    // Top level items (roots)
                    potentialSiblings = allKnownItems.filter(item => item.parent === null);
                }

                const siblingMatch = potentialSiblings.find(sib =>
                    sib !== ancestor && // Don't match self
                    (sib.cleanLabel === rowCleanLabel ||
                        (sib.cleanLabel.length > 10 && rowCleanLabel.includes(sib.cleanLabel)))
                );

                if (siblingMatch) {
                    match = siblingMatch;
                    // We matched a sibling of stack[i]. 
                    // This means we are done with stack[i] and all its deeper children.
                    // The new stack should be up to grandparent + this new sibling (if it's a parent)

                    // Reset stack to up to grandparent (level i-1)
                    currentParentStack = currentParentStack.slice(0, i);

                    if (match.subItems.length > 0) {
                        currentParentStack.push(match);
                    }
                    break;
                }
            }
        }

        // Strategy C: Global Fallback / Root Match
        // If we are completely lost or at the start, match correctly against any item, preferring Roots or high-level items.
        if (!match) {
            // Try to find ANY match, but if duplicates exist (like "entro..."), avoid them unless we are really sure?
            // Actually, if we are here, we failed context matching.
            // We can search global list, but filter out "common ambiguous items" if possible?
            // Or just match the first one.

            // Let's filter candidates
            const candidates = allKnownItems.filter(item =>
                item.cleanLabel === rowCleanLabel ||
                (item.cleanLabel.length > 10 && rowCleanLabel.includes(item.cleanLabel))
            );

            if (candidates.length > 0) {
                // Ideally pick the one that makes sense contextually, but we lost context.
                // Pick the first one (usually top down order in list)
                // Or pick the one that is a "Root" or "Parent" if possible?
                match = candidates[0];

                // Reset stack based on this new anchor
                currentParentStack = [];
                let ptr = match;
                while (ptr.parent) {
                    currentParentStack.unshift(ptr.parent);
                    ptr = ptr.parent;
                }
                if (match.subItems.length > 0) {
                    currentParentStack.push(match);
                }
            }
        }

        if (match) {
            matchedCount++;
            // Extract values
            yearColumnMap.forEach((year, colIndex) => {
                const rawVal = row[colIndex];
                const cleanVal = parseExcelValue(rawVal);

                const yearData = companiesData.find(d => d.anno === year);
                if (yearData) {
                    if (match.type === 'SP') {
                        yearData.statoPatrimoniale[match.key] = cleanVal;
                    } else {
                        yearData.contoEconomico[match.key] = cleanVal;
                    }
                }
            });
        } else {
            // FALLBACK: Se la riga non è stata matchata ma contiene valori numerici,
            // la salviamo comunque con la sua etichetta originale per permettere al calcolo metriche
            // di trovarla tramite fuzzy search (es. se contiene "1)" o "ricavi").
            yearColumnMap.forEach((year, colIndex) => {
                const rawVal = row[colIndex];
                const cleanVal = parseExcelValue(rawVal);

                if (cleanVal !== 0) {
                    const yearData = companiesData.find(d => d.anno === year);
                    if (yearData) {
                        const rawLabel = String(row[0] || '').trim();
                        if (rawLabel.length > 3) {
                            // Determiniamo il bucket (SP o CE) in base allo stack di parent attuale
                            let currentType = 'CE'; // Default se siamo persi
                            if (currentParentStack.length > 0) {
                                currentType = currentParentStack[0].type;
                            }

                            if (currentType === 'SP') {
                                yearData.statoPatrimoniale[rawLabel] = cleanVal;
                            } else {
                                yearData.contoEconomico[rawLabel] = cleanVal;
                            }
                        }
                    }
                }
            });
        }
    });

    console.log(`Matched ${matchedCount} rows to known items`);

    return {
        companiesData,
        denominazione
    };
}

function parseExcelValue(val) {
    if (typeof val === 'number') return val;
    if (!val) return 0;

    // Handle Italian number format: 1.234,56 or negative values
    const s = String(val)
        .replace(/\s/g, '')  // Remove spaces
        .replace(/\./g, '')  // Remove thousand separators (dots)
        .replace(',', '.');  // Replace decimal comma with dot

    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
}
