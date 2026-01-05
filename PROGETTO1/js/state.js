// Global State Variables
let companies = [];
let selectedCompanies = JSON.parse(localStorage.getItem('selectedCompanies') || '[]');
let selectedYears = JSON.parse(localStorage.getItem('selectedYears') || '[]');
let chartInstances = [];
let currentChartType = 'dettaglio'; // Default to detail view
let currentContoVoce = 'ricavi';
let currentContoVisualizzazione = localStorage.getItem('currentContoVisualizzazione') || 'utile-ebitda';
let currentPatrimonialeChartType = 'pie'; // Chart type: 'pie' or 'bar'
let comparisonMode = 'company';
let companyFilterText = '';
let yearFilterText = '';
let currentPatrimonialeLevel = 1; // 1: Gruppi Macro, 2: Categorie, 3: Dettaglio
let currentIndicesChartType = localStorage.getItem('currentIndicesChartType') || 'bar';
let tipoVisualizzazionePatrimoniale = localStorage.getItem('tipoVisualizzazionePatrimoniale') || 'sintetico';
let currentPatrimonialeItem = localStorage.getItem('currentPatrimonialeItem') || 'Totale attivo';
let vociPatrimonialiSelezionate = JSON.parse(localStorage.getItem('vociPatrimonialiSelezionate') || '["Totale attivo", "Patrimonio netto"]');

let vociSelezionate = [
    'Ricavi delle Vendite',
    'Costi per Materie Prime',
    'Costi Personale - Stipendi',
    'Totale Ammortamenti',
    'Differenza Valore-Costi',
    'Utile/Perdita Esercizio'
];

let tipoGraficoConfronto = 'bar';
let currentChartTypePersonalizzato = localStorage.getItem('currentChartTypePersonalizzato') || 'bar';
let currentChartTypeRedditivita = localStorage.getItem('currentChartTypeRedditivita') || 'bar';
let currentSortOrder = localStorage.getItem('currentSortOrder') || 'societa';
let tipoVisualizzazioneRedditivita = localStorage.getItem('tipoVisualizzazioneRedditivita') || 'valori';
let tipoVisualizzazione = localStorage.getItem('tipoVisualizzazione') || 'valori';
let categoriaFiltro = 'tutte';

function saveSelectionState() {
    localStorage.setItem('selectedCompanies', JSON.stringify(selectedCompanies));
    localStorage.setItem('selectedYears', JSON.stringify(selectedYears));
    localStorage.setItem('currentChartTypePersonalizzato', currentChartTypePersonalizzato);
    localStorage.setItem('currentChartTypeRedditivita', currentChartTypeRedditivita);
    localStorage.setItem('currentSortOrder', currentSortOrder);
    localStorage.setItem('tipoVisualizzazioneRedditivita', tipoVisualizzazioneRedditivita);
    localStorage.setItem('tipoVisualizzazione', tipoVisualizzazione);
    localStorage.setItem('currentIndicesChartType', currentIndicesChartType);
    localStorage.setItem('tipoVisualizzazionePatrimoniale', tipoVisualizzazionePatrimoniale);
    localStorage.setItem('currentPatrimonialeItem', currentPatrimonialeItem);
    localStorage.setItem('vociPatrimonialiSelezionate', JSON.stringify(vociPatrimonialiSelezionate));
    localStorage.setItem('currentContoVisualizzazione', currentContoVisualizzazione);
}
