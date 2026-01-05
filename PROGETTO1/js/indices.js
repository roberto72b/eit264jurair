
// Logic for calculating Financial Indices and Ratings

const IndicesModule = {
    // Generic fuzzy value getter
    findValue: (data, label, fallbackKey = null) => {
        if (!data) return 0;
        if (data[label] !== undefined) return data[label];
        if (fallbackKey && data[fallbackKey] !== undefined) return data[fallbackKey];

        const lowerLabel = label.toLowerCase();
        for (let k in data) {
            if (k.toLowerCase().includes(lowerLabel)) return data[k];
        }
        return 0;
    },

    // Helper to sum debt within 12 months
    getDebitiBreve: (passivo) => {
        let sum = 0;
        // Primary list for XBRL
        const keys = [
            'Obbligazioni entro esercizio successivo',
            'Obbligazioni convertibili entro esercizio successivo',
            'Debiti verso soci entro esercizio successivo',
            'Debiti verso banche entro esercizio successivo',
            'Debiti verso altri finanziatori entro esercizio successivo',
            'Acconti passivi entro esercizio successivo',
            'Debiti verso fornitori entro esercizio successivo',
            'Debiti titoli di credito entro esercizio successivo',
            'Debiti verso imprese controllate entro esercizio successivo',
            'Debiti verso imprese collegate entro esercizio successivo',
            'Debiti verso controllanti entro esercizio successivo',
            'Debiti verso imprese sottoposte entro esercizio successivo',
            'Debiti tributari entro esercizio successivo',
            'Debiti verso istituti di previdenza entro esercizio successivo',
            'Altri debiti entro esercizio successivo'
        ];
        keys.forEach(k => sum += (passivo[k] || 0));

        // If sum is 0, try a more aggressive approach for Excel/PDF
        if (sum === 0) {
            sum = IndicesModule.findValue(passivo, 'debiti entro l\'esercizio successivo') ||
                IndicesModule.findValue(passivo, 'totale debiti entro');
        }
        return sum;
    },

    // Helper to get Financial Debt
    getDebitiFinanziari: (sp) => {
        const keys = [
            'Obbligazioni entro esercizio successivo',
            'Obbligazioni oltre esercizio successivo',
            'Obbligazioni convertibili entro esercizio successivo',
            'Obbligazioni convertibili oltre esercizio successivo',
            'Debiti verso soci per finanziamenti entro l\'esercizio successivo',
            'Debiti verso soci per finanziamenti oltre l\'esercizio successivo',
            'Debiti verso soci entro esercizio successivo',
            'Debiti verso soci oltre esercizio successivo',
            'Debiti verso banche entro esercizio successivo',
            'Debiti verso banche oltre esercizio successivo',
            'Debiti verso altri finanziatori entro esercizio successivo',
            'Debiti verso altri finanziatori oltre esercizio successivo'
        ];
        let sum = 0;
        keys.forEach(k => sum += (sp[k] || 0));

        if (sum === 0) {
            sum = IndicesModule.findValue(sp, 'debiti verso banche') +
                IndicesModule.findValue(sp, 'obbligazioni') +
                IndicesModule.findValue(sp, 'altri finanziatori');
        }
        return sum;
    },

    calculate: (companyData) => {
        const sp = companyData.statoPatrimoniale || {};
        const ce = companyData.contoEconomico || {};

        // --- Data Extraction ---
        // Attivo
        const attivoCircolante = IndicesModule.findValue(sp, 'Attivo circolante', 'Totale attivo circolante');
        const rimanenze = IndicesModule.findValue(sp, 'Totale Rimanenze', 'Rimanenze');
        const liquiditaImmediate = IndicesModule.findValue(sp, 'Disponibilità liquide');
        const rateiAttivi = IndicesModule.findValue(sp, 'Ratei e risconti attivi');
        const totaleAttivo = IndicesModule.findValue(sp, 'Totale attivo') || 1;
        const immobilizzazioni = IndicesModule.findValue(sp, 'Totale Immobilizzazioni', 'Immobilizzazioni');

        // Passivo
        const patrimonioNetto = IndicesModule.findValue(sp, 'Totale patrimonio netto', 'Patrimonio netto') || 1;
        const debitiBreve = IndicesModule.getDebitiBreve(sp);
        const rateiPassivi = IndicesModule.findValue(sp, 'Ratei e risconti passivi');
        const passivitaCorrenti = (debitiBreve || 0) + (rateiPassivi || 0);
        const totalePassivo = IndicesModule.findValue(sp, 'Totale passivo') || totaleAttivo;

        // Debiti Finanziari (per PFN)
        const debitiFinanziari = IndicesModule.getDebitiFinanziari(sp);
        const pfn = debitiFinanziari - liquiditaImmediate;

        // CE
        const ricavi = IndicesModule.findValue(ce, 'Ricavi delle Vendite', 'Ricavi delle vendite e delle prestazioni') || 1;
        const utile = ce['Utile/Perdita Esercizio'] || 0;
        const ebit = ce['Differenza tra valore e costi della produzione'] ||
            (ce['Valore della produzione'] - ce['Costi della produzione']) || 0;
        const ebitda = ce['EBITDA'] || (ebit + (IndicesModule.findValue(ce, 'Ammortamenti e svalutazioni') || 0));
        const oneriFinanziari = Math.abs(IndicesModule.findValue(ce, 'Interessi e altri oneri finanziari')) || 1;

        // --- Indices Calculation ---

        // 1. LIQUIDITÀ
        const currentRatio = (attivoCircolante + rateiAttivi) / (passivitaCorrenti || 1);
        const quickRatio = ((attivoCircolante - rimanenze) + rateiAttivi) / (passivitaCorrenti || 1);
        const ccn = attivoCircolante - passivitaCorrenti;
        const margineTesoreria = (attivoCircolante - rimanenze) - passivitaCorrenti;

        // 2. SOLIDITÀ
        const debtEquityRatio = totalePassivo / patrimonioNetto;
        const equityRatio = (patrimonioNetto / totaleAttivo) * 100;
        const fixedAssetCoverage = patrimonioNetto / (immobilizzazioni || 1);

        // 3. REDDITIVITÀ
        const roe = (utile / patrimonioNetto) * 100;
        const ros = (ebit / ricavi) * 100;
        const roi = (ebit / totaleAttivo) * 100;
        const ebitdaMargin = (ebitda / ricavi) * 100;

        // 4. COPERTURA E PFN
        const interestCoverage = ebitda / (oneriFinanziari || 1);
        const pfnEbitda = ebitda !== 0 ? pfn / ebitda : (pfn > 0 ? 99 : 0);

        // 5. EFFICIENZA
        const assetTurnover = ricavi / totaleAttivo;

        return {
            liquidita: {
                currentRatio: { value: currentRatio, label: 'Current Ratio', format: 'number', formula: 'Attivo Circolante / Passività Correnti' },
                quickRatio: { value: quickRatio, label: 'Quick Ratio', format: 'number', formula: '(Attivo Circolante - Rimanenze) / Passività Correnti' },
                ccn: { value: ccn, label: 'CCN (Cap. Circ. Netto)', format: 'currency', formula: 'Attivo Circolante - Passività Correnti' },
                margineTesoreria: { value: margineTesoreria, label: 'Margine di Tesoreria', format: 'currency', formula: 'Liq. Differite + Liq. Immediate - Passività Correnti' }
            },
            solidita: {
                debtEquityRatio: { value: debtEquityRatio, label: 'Leva Finanziaria (D/E)', format: 'number', formula: 'Totale Passivo / Patrimonio Netto' },
                equityRatio: { value: equityRatio, label: 'Autonomia Finanziaria', format: 'percent', formula: 'Patrimonio Netto / Totale Attivo' },
                fixedAssetCoverage: { value: fixedAssetCoverage, label: 'Copertura Immobilizzazioni', format: 'number', formula: 'Patrimonio Netto / Immobilizzazioni' },
                pfn: { value: pfn, label: 'PFN (Pos. Fin. Netta)', format: 'currency', formula: 'Debiti Finanziari - Liquidità' }
            },
            redditivita: {
                roe: { value: roe, label: 'ROE', format: 'percent', formula: 'Utile Esercizio / Patrimonio Netto' },
                ros: { value: ros, label: 'ROS', format: 'percent', formula: 'EBIT / Ricavi' },
                roi: { value: roi, label: 'ROI (proxy)', format: 'percent', formula: 'EBIT / Totale Attivo' },
                ebitdaMargin: { value: ebitdaMargin, label: 'EBITDA Margin', format: 'percent', formula: 'EBITDA / Ricavi' }
            },
            copertura: {
                interestCoverage: { value: interestCoverage, label: 'Interest Coverage Ratio', format: 'number', formula: 'EBITDA / Oneri Finanziari' },
                pfnEbitda: { value: pfnEbitda, label: 'PFN / EBITDA', format: 'number', formula: 'PFN / EBITDA' }
            },
            efficienza: {
                assetTurnover: { value: assetTurnover, label: 'Rotazione Attivo', format: 'number', formula: 'Ricavi / Totale Attivo' }
            }
        };
    },

    getRating: (key, value) => {
        const R = { color: 'red', text: 'Critico' };
        const Y = { color: 'orange', text: 'Attenzione' };
        const G = { color: 'green', text: 'Buono' };
        const E = { color: 'blue', text: 'Eccellente' };

        switch (key) {
            case 'currentRatio':
                if (value < 1) return R;
                if (value < 1.5) return Y;
                return G;
            case 'quickRatio':
                if (value < 0.8) return R;
                if (value < 1.1) return Y;
                return G;
            case 'ccn':
                return value > 0 ? G : R;
            case 'margineTesoreria':
                return value > 0 ? G : R;

            case 'debtEquityRatio':
                if (value > 4) return R;
                if (value > 2) return Y;
                if (value < 1.5) return E;
                return G;
            case 'equityRatio':
                if (value < 15) return R;
                if (value < 30) return Y;
                if (value < 50) return G;
                return E;
            case 'fixedAssetCoverage':
                if (value < 0.7) return R;
                if (value < 1) return Y;
                return G;

            case 'roe':
                if (value <= 0) return R;
                if (value < 5) return Y;
                if (value < 15) return G;
                return E;
            case 'ros':
                if (value < 2) return R;
                if (value < 6) return Y;
                return G;
            case 'roi':
                if (value < 3) return R;
                if (value < 8) return Y;
                return G;
            case 'ebitdaMargin':
                if (value < 5) return R;
                if (value < 10) return Y;
                if (value < 18) return G;
                return E;

            case 'interestCoverage':
                if (value < 1.5) return R;
                if (value < 3) return Y;
                return G;
            case 'pfnEbitda':
                if (value > 5) return R;
                if (value > 3) return Y;
                if (value <= 0) return E;
                return G;

            case 'assetTurnover':
                if (value < 0.6) return Y;
                return G;

            default:
                return { color: 'gray', text: '-' };
        }
    }
};

// Export for browser
window.IndicesModule = IndicesModule;
