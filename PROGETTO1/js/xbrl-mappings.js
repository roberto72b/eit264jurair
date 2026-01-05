// XBRL Mappings Configuration
// Mappature complete per tag XBRL -> Voci di Bilancio
// Supporta namespace multipli: itcc-ci, itcc-ci-abb, varianti

const XBRL_MAPPINGS = {
    // ========================================
    // STATO PATRIMONIALE - ATTIVO
    // ========================================
    statoPatrimoniale: {
        attivo: {
            // A) Crediti verso soci
            'Crediti verso soci per versamenti ancora dovuti': [
                'CreditiVersoSociPerVersamentiAncoraDovuti'
            ],
            'Crediti verso soci - Parte richiamata': [
                'CreditiVersoSociPerVersamentiAncoraDovutiParteRichiamata'
            ],
            'Crediti verso soci - Parte da richiamare': [
                'CreditiVersoSociPerVersamentiAncoraDovutiParteDaRichiamare'
            ],

            // B) Immobilizzazioni
            'Immobilizzazioni': [
                'TotaleImmobilizzazioni',
                'Immobilizzazioni'
            ],

            // I - Immobilizzazioni immateriali
            'Immobilizzazioni immateriali': [
                'TotaleImmobilizzazioniImmateriali',
                'ImmobilizzazioniImmateriali'
            ],
            'Costi di impianto e di ampliamento': [
                'ImmobilizzazioniImmaterialiCostiImpiantoAmpliamento'
            ],
            'Costi di sviluppo': [
                'ImmobilizzazioniImmaterialiCostiSviluppo'
            ],
            'Diritti di brevetto industriale': [
                'ImmobilizzazioniImmaterialiDirittiBrevettoIndustrialeDirittiUtilizzazioneOpereIngegno'
            ],
            'Concessioni, licenze, marchi': [
                'ImmobilizzazioniImmaterialiConcessioniLicenzeMarchiDirittiSimili'
            ],
            'Avviamento': [
                'ImmobilizzazioniImmaterialiAvviamento'
            ],
            'Immobilizzazioni immateriali in corso e acconti': [
                'ImmobilizzazioniImmaterialiImmobilizzazioniCorsoAcconti'
            ],
            'Altre immobilizzazioni immateriali': [
                'ImmobilizzazioniImmaterialiAltre'
            ],

            // II - Immobilizzazioni materiali
            'Immobilizzazioni materiali': [
                'TotaleImmobilizzazioniMateriali',
                'ImmobilizzazioniMateriali'
            ],
            'Terreni e fabbricati': [
                'ImmobilizzazioniMaterialiTerreniFabbricati'
            ],
            'Impianti e macchinario': [
                'ImmobilizzazioniMaterialiImpiantiMacchinario'
            ],
            'Attrezzature industriali e commerciali': [
                'ImmobilizzazioniMaterialiAttrezzatureIndustrialiCommerciali'
            ],
            'Altri beni materiali': [
                'ImmobilizzazioniMaterialiAltriBeni'
            ],
            'Immobilizzazioni materiali in corso e acconti': [
                'ImmobilizzazioniMaterialiImmobilizzazioniCorsoAcconti'
            ],

            // III - Immobilizzazioni finanziarie
            'Immobilizzazioni finanziarie': [
                'TotaleImmobilizzazioniFinanziarie',
                'ImmobilizzazioniFinanziarie'
            ],
            'Partecipazioni': [
                'ImmobilizzazioniFinanziariePartecipazioni',
                'PartecipazioniImmobilizzazioni'
            ],

            // C) Attivo circolante
            'Attivo circolante': [
                'TotaleAttivoCircolante',
                'AttivoCircolante'
            ],

            // I - Rimanenze
            'Rimanenze': [
                'TotaleRimanenze',
                'Rimanenze'
            ],
            'Materie prime, sussidiarie e di consumo': [
                'RimanenzeMateriePrimeSussidiarieConsumo'
            ],
            'Prodotti in corso di lavorazione e semilavorati': [
                'RimanenzeProdottiCorsoLavorazioneSemilavorati'
            ],
            'Lavori in corso su ordinazione': [
                'RimanenzeLavoriCorsoOrdinazione'
            ],
            'Prodotti finiti e merci': [
                'RimanenzeProdottiFinitiMerci'
            ],

            // II - Crediti
            'Crediti attivo circolante': [
                'CreditiAttivoCircolante',
                'TotaleCrediti',
                'CreditiCircolante',
                'AttivoCircolanteCrediti'
            ],
            'Crediti verso clienti circolante': [
                'CreditiVersoClienti',
                'CreditiAttivoCircolanteCreditiVersoClienti'
            ],

            // IV - Disponibilità liquide
            'Disponibilità liquide': [
                'TotaleDisponibilitaLiquide',
                'DisponibilitaLiquide'
            ],
            'Depositi bancari e postali': [
                'DisponibilitaLiquideDepositiBancariPostali'
            ],
            'Assegni': [
                'DisponibilitaLiquideAssegni'
            ],
            'Danaro e valori in cassa': [
                'DisponibilitaLiquideDanaroValoriCassa'
            ],

            // D) Ratei e risconti
            'Ratei e risconti attivi': [
                'AttivoRateiRisconti'
            ],

            // Totale attivo
            'Totale attivo': [
                'TotaleAttivo'
            ]
        },

        // ========================================
        // STATO PATRIMONIALE - PASSIVO
        // ========================================
        passivo: {
            // A) Patrimonio netto
            'Patrimonio netto': [
                'TotalePatrimonioNetto',
                'PatrimonioNetto'
            ],
            'Capitale': [
                'PatrimonioNettoCapitale',
                'Capitale'
            ],
            'Riserva da soprapprezzo delle azioni': [
                'PatrimonioNettoRiservaSoprapprezzoAzioni',
                'RiservaSoprapprezzoAzioni',
                'RiservaDaSoprapprezzoDelleAzioni'
            ],
            'Riserve di rivalutazione': [
                'PatrimonioNettoRiserveRivalutazione',
                'RiserveRivalutazione',
                'RiserveDiRivalutazione'
            ],
            'Riserva legale': [
                'PatrimonioNettoRiservaLegale',
                'RiservaLegale'
            ],
            'Riserve statutarie': [
                'PatrimonioNettoRiserveStatutarie',
                'RiserveStatutarie'
            ],
            'Altre riserve': [
                'PatrimonioNettoAltreRiserveDistintamenteIndicateTotaleAltreRiserve',
                'AltreRiserveDistintamenteIndicate',
                'PatrimonioNettoRiserveAltreRiserve',
                'AltreRiserve'
            ],
            'Utili (perdite) portati a nuovo': [
                'PatrimonioNettoUtiliPerditePortatiNuovo',
                'UtiliPerditePortatiNuovo'
            ],
            'Utile (perdita) dell\'esercizio': [
                'PatrimonioNettoUtilePerditaEsercizio',
                'UtilePerditaEsercizio',
                'UtilePerditaDelPEsercizio'
            ],

            // B) Fondi per rischi e oneri
            'Fondi per rischi e oneri': [
                'TotaleFondiRischiOneri',
                'FondiRischiOneri'
            ],

            // C) TFR
            'Trattamento di fine rapporto di lavoro subordinato': [
                'TrattamentoFineRapportoLavoroSubordinato'
            ],

            // D) Debiti
            'Debiti': [
                'TotaleDebiti',
                'Debiti'
            ],
            'Debiti verso banche': [
                'DebitiVersoBanche',
                'DebitiDebitiVersoBanche',
                'TotaleDebitiVersoBanche'
            ],
            'Debiti verso fornitori': [
                'DebitiVersoFornitori',
                'DebitiDebitiVersoFornitori'
            ],

            // E) Ratei e risconti
            'Ratei e risconti passivi': [
                'PassivoRateiRisconti'
            ],

            // Totale passivo
            'Totale passivo': [
                'TotalePassivo'
            ]
        }
    },

    // ========================================
    // CONTO ECONOMICO
    // ========================================
    contoEconomico: {
        // A) Valore della produzione
        'Valore della produzione': [
            'TotaleValoreProduzione',
            'ValoreProduzione'
        ],
        'Ricavi delle vendite e delle prestazioni': [
            'ValoreProduzioneRicaviVenditePrestazioni',
            'RicaviDelleVenditeEDellePrestazioni',
            'Ricavi',
            'RicaviVenditePrestazioni'
        ],
        'Variazioni delle rimanenze di prodotti': [
            'ValoreProduzioneVariazioniRimanenzeProdottiCorsoLavorazioneSemilavoratiFinitiLavoriCorsoOrdinazione',
            'VariazioniDelleRimanenzeDiProdottiInCorsoDiLavorazioneSemilavoratiEFiniti',
            'VariazioniRimanenzeProdotti'
        ],
        'Altri ricavi e proventi': [
            'ValoreProduzioneAltriRicaviProventiTotaleAltriRicaviProventi',
            'AltriRicaviEProventi',
            'AltriRicaviProventi'
        ],

        // B) Costi della produzione
        'Costi della produzione': [
            'TotaleCostiProduzione',
            'CostiProduzione'
        ],
        'Per materie prime, sussidiarie, di consumo e di merci': [
            'CostiProduzioneMateriePrimeSussidiarieConsumoMerci',
            'CostiDellaProduzionePerMateriePrimeSussidiarieDiConsumoEDiMerci',
            'CostiMateriePrime'
        ],
        'Per servizi': [
            'CostiProduzioneServizi',
            'CostiDellaProduzionePerServizi',
            'CostiServizi'
        ],
        'Per godimento di beni di terzi': [
            'CostiProduzioneGodimentoBeniTerzi',
            'CostiDellaProduzionePerGodimentoDiBeniDiTerzi',
            'CostiGodimentoBeniTerzi'
        ],
        'Personale': [
            'CostiProduzionePersonaleTotaleCostiPersonale',
            'CostiDellaProduzionePerIlPersonale',
            'Personale',
            'TotaleCostiPersonale'
        ],
        'Salari e stipendi': [
            'CostiProduzionePersonaleSalariStipendi',
            'CostiDellaProduzionePerIlPersonaleSalariEStipendi',
            'SalariStipendi'
        ],
        'Oneri sociali': [
            'CostiProduzionePersonaleOneriSociali',
            'CostiDellaProduzionePerIlPersonaleOneriSociali',
            'OneriSociali'
        ],
        'Ammortamenti e svalutazioni': [
            'CostiProduzioneAmmortamentiSvalutazioniTotaleAmmortamentiSvalutazioni',
            'CostiDellaProduzioneAmmortamentiESvalutazioni',
            'TotaleAmmortamentiSvalutazioni'
        ],

        // Differenza A-B
        'Differenza tra valore e costi della produzione': [
            'DifferenzaValoreCostiProduzione',
            'DifferenzaTraValoreECostiDellaProduzione',
            'DifferenzaAB'
        ],

        // C) Proventi e oneri finanziari
        'Proventi e oneri finanziari': [
            'TotaleProventiOneriFinanziari',
            'ProventiOneriFinanziari'
        ],
        'Interessi e altri oneri finanziari': [
            'ProventiOneriFinanziariInteressiAltriOneriFinanziariTotaleInteressiAltriOneriFinanziari',
            'InteressiEAltriOneriFinanziari',
            'TotaleInteressiPassivi'
        ],

        // Risultato prima delle imposte
        'Risultato prima delle imposte': [
            'RisultatoPrimaImposte',
            'RisultatoPrimaDelleImposte',
            'UtilePerditaPrimaDelleImposte'
        ],

        // Imposte
        'Imposte sul reddito': [
            'ImposteRedditoEsercizioCorrentiDifferiteAnticipateTotaleImposteRedditoEsercizioCorrentiDifferiteAnticipate',
            'ImposteSulRedditoDellesercizioCorrentiDifferiteEAnticipate',
            'ImposteReddito',
            'TotaleImposte'
        ],

        // Utile/Perdita
        'Utile (perdita) dell\'esercizio': [
            'UtilePerditaEsercizio',
            'UtilePerditaDellesercizio',
            'UtileEsercizio',
            'PerditaEsercizio'
        ]
    }
};

// ========================================
// CONFIGURAZIONE ALTRE RISERVE
// ========================================
const ALTRE_RISERVE_CONFIG = [
    {
        key: 's1',
        name: 'Riserva straordinaria',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaStraordinaria',
            'PatrimonioNettoRiserveAltreRiserveRiservaStraordinaria',
            'RiservaStraordinaria',
            'AltreRiserveRiservaStraordinaria',
            'PatrimonioNettoAltreRiserveDistintamenteIndicateRiservaStraordinaria'
        ]
    },
    {
        key: 's2',
        name: 'Riserva da deroghe ex articolo 2423 codice civile',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaDerogheExArticolo2423CodiceCivile',
            'PatrimonioNettoRiserveAltreRiserveRiservaDaDerogheExArticolo2423CodiceCivile',
            'RiservaDaDerogheExArticolo2423CodiceCivile',
            'AltreRiserveRiservaDaDerogheExArticolo2423CodiceCivile',
            'RiservaDaDerogheExArt2423CodiceCivile'
        ]
    },
    {
        key: 's3',
        name: 'Riserva azioni (quote) della società controllante',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaAzioniQuoteSocietaControllante',
            'PatrimonioNettoRiserveAltreRiserveRiservaAzioniQuoteSocietaControllante',
            'RiservaAzioniQuoteSocietaControllante',
            'AltreRiserveRiservaAzioniQuoteSocietaControllante',
            'RiservaAzioniQuoteControllante'
        ]
    },
    {
        key: 's4',
        name: 'Riserva da rivalutazione delle partecipazioni',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaRivalutazionePartecipazioni',
            'PatrimonioNettoRiserveAltreRiserveRiservaDaRivalutazionePartecipazioni',
            'RiservaDaRivalutazionePartecipazioni',
            'AltreRiserveRiservaDaRivalutazionePartecipazioni',
            'RiservaRivalutazionePartecipazioni'
        ]
    },
    {
        key: 's5',
        name: 'Versamenti in conto aumento di capitale',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoAumentoCapitale',
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoAumentoCapitale',
            'VersamentiInContoAumentoCapitale',
            'VersamentiContoAumentoCapitale',
            'AltreRiserveVersamentiInContoAumentoCapitale',
            'VersamentiInContoAumentoCapitaleSociale'
        ]
    },
    {
        key: 's6',
        name: 'Versamenti in conto futuro aumento di capitale',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoFuturoAumentoCapitale',
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoFuturoAumentoCapitale',
            'VersamentiInContoFuturoAumentoCapitale',
            'VersamentiContoFuturoAumentoCapitale',
            'AltreRiserveVersamentiInContoFuturoAumentoCapitale',
            'VersamentiFuturoAumentoCapitale'
        ]
    },
    {
        key: 's7',
        name: 'Versamenti in conto capitale',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiInContoCapitale',
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiContoCapitale',
            'VersamentiInContoCapitale',
            'VersamentiContoCapitale',
            'AltreRiserveVersamentiInContoCapitale',
            'VersamentiContoCapitaleSociale'
        ]
    },
    {
        key: 's8',
        name: 'Versamenti a copertura perdite',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiACoperturaPerdite',
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVersamentiCoperturaPerdite',
            'VersamentiACoperturaPerdite',
            'VersamentiCoperturaPerdite',
            'AltreRiserveVersamentiACoperturaPerdite',
            'VersamentiCoperturePerdite'
        ]
    },
    {
        key: 's9',
        name: 'Riserva da riduzione capitale sociale',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaRiduzioneCapitaleSociale',
            'PatrimonioNettoRiserveAltreRiserveRiservaDaRiduzioneCapitaleSociale',
            'RiservaDaRiduzioneCapitaleSociale',
            'AltreRiserveRiservaDaRiduzioneCapitaleSociale',
            'RiservaRiduzioneCapitale'
        ]
    },
    {
        key: 's10',
        name: 'Riserva avanzo di fusione',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaAvanzoFusione',
            'PatrimonioNettoRiserveAltreRiserveRiservaAvanzoFusione',
            'RiservaAvanzoFusione',
            'AltreRiserveRiservaAvanzoFusione',
            'RiservaAvanzoDiFusione'
        ]
    },
    {
        key: 's11',
        name: 'Riserva per utili su cambi non realizzati',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaPerUtiliSuCambiNonRealizzati',
            'PatrimonioNettoRiserveAltreRiserveRiservaPerUtiliSuCambiNonRealizzati',
            'RiservaPerUtiliSuCambiNonRealizzati',
            'AltreRiserveRiservaPerUtiliSuCambiNonRealizzati',
            'RiservaUtiliSuCambi'
        ]
    },
    {
        key: 's12',
        name: 'Riserva da conguaglio utili in corso',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateRiservaDaConguaglioUtiliInCorso',
            'PatrimonioNettoRiserveAltreRiserveRiservaDaConguaglioUtiliInCorso',
            'RiservaDaConguaglioUtiliInCorso',
            'AltreRiserveRiservaDaConguaglioUtiliInCorso',
            'RiservaConguaglioUtili'
        ]
    },
    {
        key: 's13',
        name: 'Varie altre riserve',
        tags: [
            'PatrimonioNettoRiserveAltreRiserveDistintamenteIndicateVarieAltreRiserve',
            'PatrimonioNettoRiserveAltreRiserveVarieAltreRiserve',
            'VarieAltreRiserve',
            'AltreRiserveVarieAltreRiserve',
            'RiservaArrotondamentoEuro',
            'RiservaPerArrotondamentoEuro',
            'PatrimonioNettoRiserveAltreRiserveRiservaArrotondamentoEuro'
        ]
    }
];

// Export per browser (window object)
if (typeof window !== 'undefined') {
    window.XBRL_MAPPINGS = XBRL_MAPPINGS;
    window.ALTRE_RISERVE_CONFIG = ALTRE_RISERVE_CONFIG;
}

// Export per uso in altri moduli (Node.js)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { XBRL_MAPPINGS, ALTRE_RISERVE_CONFIG };
}
