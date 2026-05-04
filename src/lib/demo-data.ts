/**
 * Demo datasets for the IC50 Dose-Response Calculator.
 *
 * These represent realistic dose-response data for common oncology drugs
 * tested against cancer cell lines. Values are based on published IC50 ranges
 * from literature (Springer, PMC/NIH sources).
 *
 * Each dataset includes:
 * - Drug name and target cell line
 * - Concentration series (µM) with corresponding viability readings
 * - Known approximate IC50 for validation
 * - Positive control (untreated cells) and negative control (lysed cells) values
 */

export interface DemoDataset {
  id: string;
  drugName: string;
  cellLine: string;
  description: string;
  expectedIC50: string;
  concentrationUnit: string;
  positiveControl: number;
  negativeControl: number;
  csvContent: string;
}

/**
 * Cisplatin against A2780 ovarian cancer cells.
 * Expected IC50 ~5-15 µM based on published literature.
 */
const cisplatinData: DemoDataset = {
  id: 'cisplatin-a2780',
  drugName: 'Cisplatin',
  cellLine: 'A2780 (Ovarian)',
  description: 'Cisplatin tested against A2780 ovarian carcinoma cells. 72h MTT assay.',
  expectedIC50: '~8 µM',
  concentrationUnit: 'µM',
  positiveControl: 1.85,
  negativeControl: 0.08,
  csvContent: `concentration,viability
0.1,1.82
0.3,1.79
1,1.71
3,1.52
5,1.25
8,0.98
10,0.78
15,0.45
30,0.22
50,0.14
100,0.10`,
};

/**
 * Doxorubicin against MCF-7 breast cancer cells.
 * Expected IC50 ~0.5-2 µM based on published literature.
 */
const doxorubicinData: DemoDataset = {
  id: 'doxorubicin-mcf7',
  drugName: 'Doxorubicin',
  cellLine: 'MCF-7 (Breast)',
  description: 'Doxorubicin tested against MCF-7 breast adenocarcinoma cells. 48h resazurin assay.',
  expectedIC50: '~1.2 µM',
  concentrationUnit: 'µM',
  positiveControl: 45200,
  negativeControl: 1800,
  csvContent: `concentration,fluorescence
0.01,44800
0.03,43900
0.1,41200
0.3,35600
0.5,28900
1,21400
2,12800
5,6200
10,3800
20,2400
50,2000`,
};

/**
 * Paclitaxel against HeLa cervical cancer cells.
 * Expected IC50 ~5-20 nM based on published literature.
 */
const paclitaxelData: DemoDataset = {
  id: 'paclitaxel-hela',
  drugName: 'Paclitaxel',
  cellLine: 'HeLa (Cervical)',
  description: 'Paclitaxel tested against HeLa cervical carcinoma cells. 72h CellTiter-Glo assay.',
  expectedIC50: '~10 nM',
  concentrationUnit: 'nM',
  positiveControl: 125000,
  negativeControl: 4200,
  csvContent: `dose,signal
0.1,123500
0.3,121800
1,118200
3,108500
5,95200
10,68400
15,48200
20,35800
50,12600
100,6800
200,5100`,
};

export const DEMO_DATASETS: DemoDataset[] = [
  cisplatinData,
  doxorubicinData,
  paclitaxelData,
];

/**
 * Creates a File object from a demo dataset's CSV content.
 */
export function createDemoFile(dataset: DemoDataset): File {
  const blob = new Blob([dataset.csvContent], { type: 'text/csv' });
  return new File([blob], `${dataset.id}-demo.csv`, { type: 'text/csv' });
}
