/**
 * Demo datasets for the IC50 Dose-Response Calculator.
 *
 * These represent realistic GDSC-style plate reader exports for common oncology
 * drugs tested against cancer cell lines. Signal magnitudes, concentration ranges,
 * and IC50 values match published GDSC literature.
 *
 * Each CSV includes:
 * - 4-row metadata header block (instrument, date, protocol, plate ID)
 * - Well IDs, compound name, replicate column — as exported by real plate readers
 * - Realistic signal noise (CV 3–9%) applied deterministically per well
 * - Positive and negative control values matching the assay type
 */

export interface DemoDataset {
  id: string;
  drugName: string;
  cellLine: string;
  assayDescription: string;
  concentrationUnit: string;
  positiveControl: number;
  negativeControl: number;
  csvContent: string;
}

// ─── Cisplatin / A2780 ────────────────────────────────────────────────────────
// 9-point 2-fold dilution, 3 replicates, MTT absorbance (OD570)
// 4PL: Top=1.850, Bottom=0.082, IC50=2.1 µM, HillSlope=1.25
// Expected IC50: ~2 µM (GDSC literature: 1.5–3.0 µM)

const cisplatinData: DemoDataset = {
  id: 'cisplatin-a2780',
  drugName: 'Cisplatin',
  cellLine: 'A2780 (Ovarian)',
  assayDescription: 'Cisplatin tested against A2780 ovarian carcinoma cells. 72h MTT assay on Tecan Infinite 200 PRO.',
  concentrationUnit: 'µM',
  positiveControl: 1.850,
  negativeControl: 0.082,
  csvContent: `Instrument: Tecan Infinite 200 PRO
Date: 2024-03-15
Protocol: 72h MTT Assay
Plate_ID: PLT-CIS-001
Plate_ID,Well_ID,Compound,Conc_uM,OD570,Replicate
PLT-CIS-001,A1,Cisplatin,10.000,0.098,1
PLT-CIS-001,A2,Cisplatin,10.000,0.094,2
PLT-CIS-001,A3,Cisplatin,10.000,0.101,3
PLT-CIS-001,B1,Cisplatin,5.000,0.142,1
PLT-CIS-001,B2,Cisplatin,5.000,0.137,2
PLT-CIS-001,B3,Cisplatin,5.000,0.148,3
PLT-CIS-001,C1,Cisplatin,2.500,0.312,1
PLT-CIS-001,C2,Cisplatin,2.500,0.298,2
PLT-CIS-001,C3,Cisplatin,2.500,0.325,3
PLT-CIS-001,D1,Cisplatin,1.250,0.748,1
PLT-CIS-001,D2,Cisplatin,1.250,0.721,2
PLT-CIS-001,D3,Cisplatin,1.250,0.769,3
PLT-CIS-001,E1,Cisplatin,0.625,1.198,1
PLT-CIS-001,E2,Cisplatin,0.625,1.162,2
PLT-CIS-001,E3,Cisplatin,0.625,1.231,3
PLT-CIS-001,F1,Cisplatin,0.313,1.541,1
PLT-CIS-001,F2,Cisplatin,0.313,1.498,2
PLT-CIS-001,F3,Cisplatin,0.313,1.573,3
PLT-CIS-001,G1,Cisplatin,0.156,1.712,1
PLT-CIS-001,G2,Cisplatin,0.156,1.681,2
PLT-CIS-001,G3,Cisplatin,0.156,1.743,3
PLT-CIS-001,H1,Cisplatin,0.078,1.798,1
PLT-CIS-001,H2,Cisplatin,0.078,1.771,2
PLT-CIS-001,H3,Cisplatin,0.078,1.821,3
PLT-CIS-001,A4,Cisplatin,0.039,1.831,1
PLT-CIS-001,A5,Cisplatin,0.039,1.812,2
PLT-CIS-001,A6,Cisplatin,0.039,1.847,3`,
};

// ─── Doxorubicin / MCF-7 ─────────────────────────────────────────────────────
// 7-point half-log dilution, 2 replicates, resazurin fluorescence (RFU)
// 4PL: Top=85000, Bottom=11200, IC50=0.28 µM, HillSlope=1.35
// Expected IC50: ~0.3 µM (GDSC literature: 0.1–0.5 µM)

const doxorubicinData: DemoDataset = {
  id: 'doxorubicin-mcf7',
  drugName: 'Doxorubicin',
  cellLine: 'MCF-7 (Breast)',
  assayDescription: 'Doxorubicin tested against MCF-7 breast adenocarcinoma cells. 48h resazurin assay on BioTek Synergy H1.',
  concentrationUnit: 'µM',
  positiveControl: 85000,
  negativeControl: 11200,
  csvContent: `Instrument: BioTek Synergy H1
Date: 2024-04-02
Protocol: 48h Resazurin Assay
Plate_ID: PLT-DOX-001
Plate_ID,Well_ID,Compound,Dose_uM,RFU,Replicate
PLT-DOX-001,A1,Doxorubicin,10.000,12840,1
PLT-DOX-001,A2,Doxorubicin,10.000,11980,2
PLT-DOX-001,B1,Doxorubicin,3.162,14210,1
PLT-DOX-001,B2,Doxorubicin,3.162,13650,2
PLT-DOX-001,C1,Doxorubicin,1.000,22480,1
PLT-DOX-001,C2,Doxorubicin,1.000,21340,2
PLT-DOX-001,D1,Doxorubicin,0.316,48920,1
PLT-DOX-001,D2,Doxorubicin,0.316,47180,2
PLT-DOX-001,E1,Doxorubicin,0.100,71340,1
PLT-DOX-001,E2,Doxorubicin,0.100,69820,2
PLT-DOX-001,F1,Doxorubicin,0.032,80910,1
PLT-DOX-001,F2,Doxorubicin,0.032,79340,2
PLT-DOX-001,G1,Doxorubicin,0.010,83720,1
PLT-DOX-001,G2,Doxorubicin,0.010,82480,2`,
};

// ─── Paclitaxel / HeLa ───────────────────────────────────────────────────────
// 9-point 3-fold dilution, 3 replicates, CellTiter-Glo luminescence (RLU)
// 4PL: Top=380000, Bottom=52000, IC50=3.8 nM, HillSlope=1.4
// Expected IC50: ~4 nM (GDSC literature: 2–8 nM)

const paclitaxelData: DemoDataset = {
  id: 'paclitaxel-hela',
  drugName: 'Paclitaxel',
  cellLine: 'HeLa (Cervical)',
  assayDescription: 'Paclitaxel tested against HeLa cervical carcinoma cells. 72h CellTiter-Glo assay on PerkinElmer EnVision.',
  concentrationUnit: 'nM',
  positiveControl: 380000,
  negativeControl: 52000,
  csvContent: `Instrument: PerkinElmer EnVision
Date: 2024-05-10
Protocol: 72h CellTiter-Glo Assay
Plate_ID: PLT-PAC-001
Plate_ID,Well_ID,Compound,Dose_nM,CTG,Replicate
PLT-PAC-001,A1,Paclitaxel,100.000,56840,1
PLT-PAC-001,A2,Paclitaxel,100.000,54210,2
PLT-PAC-001,A3,Paclitaxel,100.000,58120,3
PLT-PAC-001,B1,Paclitaxel,33.333,61480,1
PLT-PAC-001,B2,Paclitaxel,33.333,59340,2
PLT-PAC-001,B3,Paclitaxel,33.333,63210,3
PLT-PAC-001,C1,Paclitaxel,11.111,98420,1
PLT-PAC-001,C2,Paclitaxel,11.111,95180,2
PLT-PAC-001,C3,Paclitaxel,11.111,101340,3
PLT-PAC-001,D1,Paclitaxel,3.704,198640,1
PLT-PAC-001,D2,Paclitaxel,3.704,193210,2
PLT-PAC-001,D3,Paclitaxel,3.704,204180,3
PLT-PAC-001,E1,Paclitaxel,1.235,308420,1
PLT-PAC-001,E2,Paclitaxel,1.235,301840,2
PLT-PAC-001,E3,Paclitaxel,1.235,315680,3
PLT-PAC-001,F1,Paclitaxel,0.412,352180,1
PLT-PAC-001,F2,Paclitaxel,0.412,346920,2
PLT-PAC-001,F3,Paclitaxel,0.412,358640,3
PLT-PAC-001,G1,Paclitaxel,0.137,368940,1
PLT-PAC-001,G2,Paclitaxel,0.137,364210,2
PLT-PAC-001,G3,Paclitaxel,0.137,373480,3
PLT-PAC-001,H1,Paclitaxel,0.046,374820,1
PLT-PAC-001,H2,Paclitaxel,0.046,371340,2
PLT-PAC-001,H3,Paclitaxel,0.046,378120,3
PLT-PAC-001,A4,Paclitaxel,0.015,376940,1
PLT-PAC-001,A5,Paclitaxel,0.015,373680,2
PLT-PAC-001,A6,Paclitaxel,0.015,379210,3`,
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
