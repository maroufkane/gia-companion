import { Component, ElementRef, ViewChild, signal, effect, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl, FormGroup, FormArray, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

interface DataPoint {
  time: number;
  temp: number;
  lethality: number;
  cumulativeF: number;
}

const SAMPLE_DATA = `Time,Temperature
0,98.5
5,102.3
10,108.7
15,115.2
20,120.1
25,121.5
30,121.8
35,121.7
40,121.6
45,121.5
50,118.4
55,110.2
60,100.5
65,90.1
70,80.5
`;

type Tab = 'heat' | 'formulation' | 'process';
type Lang = 'en' | 'fr';

const TRANSLATIONS: Record<Lang, Record<string, string>> = {
  en: {
    appTitle: 'Food Process Engineering',
    appDesc: 'Analysis & Formulation Dashboard',
    tabHeat: 'Heat Penetration',
    tabFormulation: 'Formulation',
    tabProcess: 'Process Design',
    parameters: 'Parameters',
    refTemp: 'Reference Temperature (°C)',
    refTempTooltip: 'The temperature at which the z-value and D-value are defined (standard is 121.1°C for botulinum cook).',
    zValue: 'z-value (°C)',
    zValueTooltip: 'The temperature increase required to reduce the D-value by a factor of 10. Indicates the sensitivity of the microorganism to changes in temperature.',
    dataInput: 'Data Input',
    clickUpload: 'Click to upload',
    dragDrop: 'or drag and drop',
    csvHint: 'CSV (Time, Temperature)',
    or: 'or',
    trySample: 'Try Sample Data',
    finalFValue: 'Final Cumulative F-value',
    heatChartTitle: 'Heat Penetration & Lethality',
    uploadToView: 'Upload data to view chart',
    min: 'min',
    ingredientsTitle: 'Ingredients Formulation',
    addRow: 'Add Row',
    ingName: 'Ingredient Name',
    weight: 'Weight (g)',
    costPerKg: 'Cost ($/kg)',
    brix: 'Brix/Solids (%)',
    action: 'Action',
    massBalanceTitle: 'Mass Balance & Cost',
    totalBatchWeight: 'Total Batch Weight',
    targetWeight: 'Target Weight (g)',
    scaleRecipe: 'Scale Recipe',
    scaleSuccess: 'Recipe scaled successfully!',
    scaleZeroError: 'Target weight must be greater than 0',
    scaleCurrentZero: 'Current total weight is 0. Cannot scale proportional recipe.',
    scaleNoChange: 'Recipe is already at target weight.',
    finalProcessBrix: 'Final Process Brix',
    totalCost: 'Total Cost',
    finalCostPerKg: 'Cost per kg',
    requiredFValue: 'Required Target F-value',
    fTargetDesc: 'Theoretical lethality required to achieve the desired microbial log reduction (12-D concept assuming instant come-up time).',
    microbialParams: 'Microbial Load Parameters',
    dValue: 'D-value of target microorganism (minutes)',
    dValueDesc: 'Time required at the reference temperature to reduce the population by 90% (1-log).',
    n0: 'Initial Load (N₀)',
    n0Desc: 'Estimated initial CFU per container.',
    nf: 'Target Final Load (Nf)',
    nfDesc: 'Desired probability of non-sterile container (e.g., 10⁻⁶).',
    errorCsvOpen: 'CSV file is empty or missing data rows.',
    errorCsvCols: "CSV must contain 'Time' and 'Temperature' columns.",
    errorCsvNum: 'No valid numerical data found in the CSV.',
    errorCsvExt: 'Please upload a valid CSV file.',
    errorRead: 'Failed to read the file.',
    egSugar: 'E.g. Sugar'
  },
  fr: {
    appTitle: 'Génie des Procédés Alimentaires',
    appDesc: 'Tableau de bord d\'Analyse et Formulation',
    tabHeat: 'Pénétration de Chaleur',
    tabFormulation: 'Formulation',
    tabProcess: 'Calcul de Barème',
    parameters: 'Paramètres',
    refTemp: 'Température de Référence (°C)',
    refTempTooltip: 'La température à laquelle la valeur z et la valeur D sont définies (le standard est 121,1°C pour la cuisson botulique).',
    zValue: 'Valeur z (°C)',
    zValueTooltip: 'Augmentation de température nécessaire pour réduire la valeur D d\'un facteur 10. Indique la sensibilité du microorganisme aux changements de température.',
    dataInput: 'Entrée des Données',
    clickUpload: 'Cliquez pour télécharger',
    dragDrop: 'ou glisser-déposer',
    csvHint: 'CSV (Temps, Température)',
    or: 'ou',
    trySample: 'Essayer avec Données Simples',
    finalFValue: 'Valeur F Cumulée Finale',
    heatChartTitle: 'Pénétration de Chaleur & Létalité',
    uploadToView: 'Téléchargez des données pour voir le graphique',
    min: 'min',
    ingredientsTitle: 'Formulation des Ingrédients',
    addRow: 'Ajouter',
    ingName: 'Nom de l\'ingrédient',
    weight: 'Poids (g)',
    costPerKg: 'Coût (€/kg)',
    brix: 'Brix/Matière Sèche (%)',
    action: 'Action',
    massBalanceTitle: 'Bilan Massique & Coût',
    totalBatchWeight: 'Poids Total',
    targetWeight: 'Poids Cible (g)',
    scaleRecipe: 'Échelonner',
    scaleSuccess: 'Recette mise à l\'échelle avec succès!',
    scaleZeroError: 'Le poids cible doit être supérieur à 0',
    scaleCurrentZero: 'Le poids total actuel est de 0. Impossible de mettre à l\'échelle la recette.',
    scaleNoChange: 'La recette est déjà au poids cible.',
    finalProcessBrix: 'Brix Final',
    totalCost: 'Coût Total',
    finalCostPerKg: 'Coût par kg',
    requiredFValue: 'Valeur F Cible Requise',
    fTargetDesc: 'Létalité théorique requise pour atteindre la réduction logarithmique microbienne souhaitée (concept 12-D en supposant un temps de montée en température instantané).',
    microbialParams: 'Paramètres de Charge Microbienne',
    dValue: 'Valeur D du microorganisme cible (minutes)',
    dValueDesc: 'Temps nécessaire à la température de référence pour réduire la population de 90% (1-log).',
    n0: 'Charge Initiale (N₀)',
    n0Desc: 'UFC initiale estimée par récipient.',
    nf: 'Charge Finale Cible (Nf)',
    nfDesc: 'Probabilité souhaitée d\'un récipient non stérile (par ex., 10⁻⁶).',
    errorCsvOpen: 'Le fichier CSV est vide ou ne contient pas de données.',
    errorCsvCols: "Le CSV doit contenir les colonnes 'Time' et 'Temperature'.",
    errorCsvNum: 'Aucune donnée numérique valide trouvée dans le CSV.',
    errorCsvExt: 'Veuillez télécharger un fichier CSV valide.',
    errorRead: 'Échec de la lecture du fichier.',
    egSugar: 'Ex. Sucre'
  }
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  templateUrl: './app.html',
})
export class App {
  @ViewChild('chartCanvas') chartCanvas!: ElementRef<HTMLCanvasElement>;
  
  // Language & Translation State
  lang = signal<Lang>('en');

  t(key: string): string {
    return TRANSLATIONS[this.lang()][key] || key;
  }

  toggleLang() {
    this.lang.update(l => l === 'en' ? 'fr' : 'en');
    
    // Slight delay to allow DOM/chart redraw translations
    if (this.activeTab() === 'heat' && this.results().length > 0) {
      setTimeout(() => this.updateChart(this.results()), 50);
    }
  }

  // Tabs Navigation
  activeTab = signal<Tab>('heat');

  // Heat Penetration State
  refTempControl = new FormControl(121.1, { nonNullable: true });
  zValueControl = new FormControl(10.0, { nonNullable: true });
  
  results = signal<DataPoint[]>([]);
  finalFValue = signal<number | null>(null);
  fileName = signal<string | null>(null);
  rawData = signal<{time: number, temp: number}[]>([]);
  errorMessage = signal<string | null>(null);
  isDragging = signal<boolean>(false);
  chart: Chart | null = null;

  // Recipe Formulation State
  recipeForm: FormGroup;
  recipeData = signal<any[]>([]);
  targetWeightControl = new FormControl<number>(1000, { nonNullable: true });
  scaleSuccessMsg = signal<string | null>(null);
  scaleErrorMsg = signal<string | null>(null);
  
  recipeTotals = computed(() => {
    const ingredients = this.recipeData();
    let totalWeight = 0;
    let totalCost = 0;
    let totalSolidsMass = 0;

    ingredients.forEach((ing: any) => {
      const weight = Number(ing.weight) || 0;
      const cost = Number(ing.cost) || 0;
      const brix = Number(ing.brix) || 0;

      totalWeight += weight;
      totalCost += ((weight / 1000) * cost);
      totalSolidsMass += (weight * (brix / 100));
    });

    const finalBrix = totalWeight > 0 ? (totalSolidsMass / totalWeight) * 100 : 0;
    const finalCostPerKg = totalWeight > 0 ? totalCost / totalWeight : 0;

    return {
      totalWeight,
      totalCost,
      finalCostPerKg,
      finalBrix
    };
  });

  // Thermal Process Design State
  dValueControl = new FormControl(1.5, { nonNullable: true });
  n0Control = new FormControl(10000, { nonNullable: true }); // Initial load
  nfControl = new FormControl(0.000001, { nonNullable: true }); // Target final load
  
  targetFValue = computed(() => {
    const d = this.dValueControl.value;
    const n0 = this.n0Control.value;
    const nf = this.nfControl.value;
    
    if (d > 0 && n0 > 0 && nf > 0 && n0 > nf) {
      return d * (Math.log10(n0) - Math.log10(nf));
    }
    return 0;
  });

  constructor(private fb: FormBuilder) {
    // Init Recipe Form
    this.recipeForm = this.fb.group({
      ingredients: this.fb.array([
        this.createIngredient('Water', 100, 0.01, 0),
        this.createIngredient('Sugar', 20, 1.20, 100),
        this.createIngredient('Puree', 50, 2.50, 12)
      ])
    });

    // Bridge form changes to signal
    this.recipeData.set(this.recipeForm.value.ingredients || []);
    this.recipeForm.valueChanges.subscribe(val => {
      this.recipeData.set(val.ingredients || []);
    });

    // Subscriptions for Heat Penetration
    this.refTempControl.valueChanges.subscribe(() => { if (this.activeTab() === 'heat') this.reprocess(); });
    this.zValueControl.valueChanges.subscribe(() => { if (this.activeTab() === 'heat') this.reprocess(); });

    // Handle tab change to draw chart if needed
    effect(() => {
      if (this.activeTab() === 'heat' && this.results().length > 0) {
        setTimeout(() => {
          if (this.chartCanvas) this.updateChart(this.results());
        }, 50);
      }
    });
  }

  // --- TAB NAVIGATION ---
  setTab(tab: Tab) {
    this.activeTab.set(tab);
  }

  // --- RECIPE FORMULATION LOGIC ---
  get ingredients() {
    return this.recipeForm.get('ingredients') as FormArray;
  }

  createIngredient(name: string = '', weight: number = 0, cost: number = 0, brix: number = 0) {
    return this.fb.group({
      name: [name, Validators.required],
      weight: [weight, [Validators.required, Validators.min(0)]],
      cost: [cost, [Validators.required, Validators.min(0)]],
      brix: [brix, [Validators.required, Validators.min(0), Validators.max(100)]]
    });
  }

  addIngredient() {
    this.ingredients.push(this.createIngredient());
  }

  removeIngredient(index: number) {
    this.ingredients.removeAt(index);
  }

  scaleRecipe() {
    this.scaleErrorMsg.set(null);
    this.scaleSuccessMsg.set(null);
    
    const target = this.targetWeightControl.value;
    if (!target || target <= 0) {
      this.scaleErrorMsg.set(this.t('scaleZeroError'));
      setTimeout(() => this.scaleErrorMsg.set(null), 3000);
      return;
    }

    const currentTotalWeight = this.recipeTotals().totalWeight;
    
    if (currentTotalWeight === 0) {
      this.scaleErrorMsg.set(this.t('scaleCurrentZero'));
      setTimeout(() => this.scaleErrorMsg.set(null), 3000);
      return;
    }

    if (Math.abs(currentTotalWeight - target) < 0.001) {
      this.scaleErrorMsg.set(this.t('scaleNoChange'));
      setTimeout(() => this.scaleErrorMsg.set(null), 3000);
      return;
    }

    const scaleFactor = target / currentTotalWeight;
    
    this.ingredients.controls.forEach(ctrl => {
      const currentWeight = Number(ctrl.get('weight')?.value) || 0;
      ctrl.patchValue({ weight: parseFloat((currentWeight * scaleFactor).toFixed(4)) });
    });

    this.scaleSuccessMsg.set(this.t('scaleSuccess'));
    setTimeout(() => this.scaleSuccessMsg.set(null), 3000);
  }

  // --- HEAT PENETRATION LOGIC ---
  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.handleFile(input.files[0]);
    input.value = '';
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    
    if (event.dataTransfer?.files.length) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      this.showError(this.t('errorCsvExt'));
      return;
    }

    this.errorMessage.set(null);
    this.fileName.set(file.name);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      this.parseCSV(text);
    };
    reader.onerror = () => {
      this.showError(this.t('errorRead'));
    };
    reader.readAsText(file);
  }

  loadSampleData() {
    this.errorMessage.set(null);
    this.fileName.set('sample_heat_penetration.csv');
    this.parseCSV(SAMPLE_DATA);
  }

  showError(msg: string) {
    this.errorMessage.set(msg);
    setTimeout(() => this.errorMessage.set(null), 5000);
  }

  parseCSV(text: string) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l);
    if (lines.length < 2) {
      this.showError(this.t('errorCsvOpen'));
      return;
    }
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const timeIdx = headers.findIndex(h => h.includes('time') || h.includes('temps'));
    const tempIdx = headers.findIndex(h => h.includes('temp') || h.includes('temperature') || h.includes('température'));
    
    if (timeIdx === -1 || tempIdx === -1) {
      this.showError(this.t('errorCsvCols'));
      return;
    }
    
    const data = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      if (cols.length <= Math.max(timeIdx, tempIdx)) continue;
      
      const time = parseFloat(cols[timeIdx]);
      const temp = parseFloat(cols[tempIdx]);
      if (!isNaN(time) && !isNaN(temp)) {
        data.push({ time, temp });
      }
    }

    if (data.length === 0) {
      this.showError(this.t('errorCsvNum'));
      return;
    }
    
    data.sort((a, b) => a.time - b.time);
    this.rawData.set(data);
    this.reprocess();
  }

  reprocess() {
    const data = this.rawData();
    if (!data.length) return;
    
    const refTemp = this.refTempControl.value;
    const zValue = this.zValueControl.value;
    
    let cumulativeF = 0;
    const results: DataPoint[] = [];
    
    for (let i = 0; i < data.length; i++) {
      const currentL = Math.pow(10, (data[i].temp - refTemp) / zValue);
      
      if (i === 0) {
        results.push({ ...data[i], lethality: currentL, cumulativeF: 0 });
      } else {
        const prev = results[i - 1];
        const dt = data[i].time - prev.time;
        const avgL = (currentL + prev.lethality) / 2;
        cumulativeF += avgL * dt;
        results.push({ ...data[i], lethality: currentL, cumulativeF });
      }
    }
    
    this.results.set(results);
    this.finalFValue.set(cumulativeF);
    
    setTimeout(() => this.updateChart(results), 0);
  }

  updateChart(results: DataPoint[]) {
    if (!this.chartCanvas || this.activeTab() !== 'heat') return;
    
    if (this.chart) {
      this.chart.destroy();
    }
    
    this.chart = new Chart(this.chartCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: results.map(r => r.time),
        datasets: [
          {
            label: 'Temperature (°C)',
            data: results.map(r => r.temp),
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            yAxisID: 'y',
            tension: 0.4,
            pointRadius: 2,
            pointHoverRadius: 6,
            borderWidth: 2,
            fill: true
          },
          {
            label: 'Cumulative F-value',
            data: results.map(r => r.cumulativeF),
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            yAxisID: 'y1',
            tension: 0.4,
            pointRadius: 2,
            pointHoverRadius: 6,
            borderWidth: 2,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleFont: { size: 13, family: "'Inter', sans-serif" },
            bodyFont: { size: 13, family: "'Inter', sans-serif" },
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += context.parsed.y.toFixed(2);
                }
                return label;
              }
            }
          },
          legend: {
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              font: { family: "'Inter', sans-serif", size: 12 }
            }
          }
        },
        scales: {
          x: {
            title: { display: true, text: 'Time (min)', font: { family: "'Inter', sans-serif", weight: 500 } },
            grid: { display: false }
          },
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            title: { display: true, text: 'Temperature (°C)', font: { family: "'Inter', sans-serif", weight: 500 } },
            grid: { color: 'rgba(0,0,0,0.05)' }
          },
          y1: {
            type: 'linear',
            display: true,
            position: 'right',
            title: { display: true, text: 'Cumulative F-value', font: { family: "'Inter', sans-serif", weight: 500 } },
            grid: { drawOnChartArea: false }
          }
        }
      }
    });
  }
}

