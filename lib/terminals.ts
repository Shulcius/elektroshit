export type ModuleTerminal = {
  label: string;
  x: number;
  y: number;
};

export const TERMINALS: Record<string, ModuleTerminal[]> = {
  "iek-armat-1p": [
    { label: "Верх", x: 0.5, y: 0.09 },
    { label: "Низ", x: 0.5, y: 0.9 },
  ],
  "iek-armat-2p": [
    { label: "1", x: 0.25, y: 0.096 },
    { label: "2", x: 0.75, y: 0.096 },
    { label: "1", x: 0.25, y: 0.904 },
    { label: "2", x: 0.75, y: 0.904 },
  ],
  "iek-armat-3p": [
    { label: "1", x: 0.167, y: 0.08 },
    { label: "2", x: 0.5, y: 0.08 },
    { label: "3", x: 0.833, y: 0.08 },
    { label: "1", x: 0.167, y: 0.92 },
    { label: "2", x: 0.5, y: 0.92 },
    { label: "3", x: 0.833, y: 0.92 },
  ],
  "iek-armat-4p": [
    { label: "1", x: 0.125, y: 0.09 },
    { label: "2", x: 0.375, y: 0.09 },
    { label: "3", x: 0.625, y: 0.09 },
    { label: "4", x: 0.875, y: 0.09 },
    { label: "1", x: 0.125, y: 0.91 },
    { label: "2", x: 0.375, y: 0.91 },
    { label: "3", x: 0.625, y: 0.91 },
    { label: "4", x: 0.875, y: 0.91 },
  ],
  "schneider-ic60h": [
    { label: "Верх", x: 0.5, y: 0.11 },
    { label: "Низ", x: 0.5, y: 0.89 },
  ],
  "schneider-mcb-3p": [
    { label: "1", x: 0.109, y: 0.1 },
    { label: "3", x: 0.444, y: 0.1 },
    { label: "5", x: 0.778, y: 0.1 },
    { label: "2", x: 0.226, y: 0.893 },
    { label: "4", x: 0.56, y: 0.893 },
    { label: "6", x: 0.887, y: 0.9 },
  ],
  "generica-mcb": [
    { label: "Верх", x: 0.5, y: 0.12 },
    { label: "Низ", x: 0.5, y: 0.88 },
  ],
  "era-ba47": [
    { label: "Верх", x: 0.5, y: 0.1 },
    { label: "Низ", x: 0.5, y: 0.88 },
  ],
  "ekf-mcb": [
    { label: "Верх", x: 0.5, y: 0.1 },
    { label: "Низ", x: 0.5, y: 0.9 },
  ],
  "wifi-mcb-2p": [
    { label: "Верх 1", x: 0.53, y: 0.09 },
    { label: "N", x: 0.8, y: 0.09 },
    { label: "Низ 1", x: 0.53, y: 0.91 },
    { label: "N", x: 0.8, y: 0.91 },
  ],
  "wifi-mcb-3p": [
    { label: "1", x: 0.42, y: 0.09 },
    { label: "2", x: 0.64, y: 0.09 },
    { label: "3", x: 0.86, y: 0.09 },
    { label: "1", x: 0.42, y: 0.91 },
    { label: "2", x: 0.64, y: 0.91 },
    { label: "3", x: 0.86, y: 0.91 },
  ],
  "wifi-mcb-4p": [
    { label: "1", x: 0.3, y: 0.086 },
    { label: "2", x: 0.5, y: 0.086 },
    { label: "3", x: 0.7, y: 0.086 },
    { label: "4", x: 0.9, y: 0.086 },
    { label: "1", x: 0.3, y: 0.907 },
    { label: "2", x: 0.5, y: 0.907 },
    { label: "3", x: 0.7, y: 0.907 },
    { label: "4", x: 0.9, y: 0.914 },
  ],
  "iek-gv2p": [
    { label: "1/L1", x: 0.2, y: 0.1 },
    { label: "3/L2", x: 0.5, y: 0.1 },
    { label: "5/L3", x: 0.8, y: 0.1 },
    { label: "2/T1", x: 0.2, y: 0.9 },
    { label: "4/T2", x: 0.5, y: 0.9 },
    { label: "6/T3", x: 0.8, y: 0.9 },
  ],
  "ekf-apd32": [
    { label: "1/L1", x: 0.18, y: 0.1 },
    { label: "3/L2", x: 0.48, y: 0.1 },
    { label: "5/L3", x: 0.78, y: 0.1 },
    { label: "2/T1", x: 0.18, y: 0.9 },
    { label: "4/T2", x: 0.48, y: 0.9 },
    { label: "6/T3", x: 0.78, y: 0.9 },
  ],
  "rcd-ild-2p": [
    { label: "N", x: 0.28, y: 0.14 },
    { label: "1", x: 0.72, y: 0.14 },
    { label: "N", x: 0.3, y: 0.86 },
    { label: "2", x: 0.7, y: 0.86 },
  ],
  "rcd-ildk-4p": [
    { label: "N", x: 0.16, y: 0.16 },
    { label: "1", x: 0.39, y: 0.16 },
    { label: "3", x: 0.62, y: 0.16 },
    { label: "5", x: 0.85, y: 0.16 },
    { label: "N", x: 0.16, y: 0.86 },
    { label: "2", x: 0.39, y: 0.86 },
    { label: "4", x: 0.62, y: 0.86 },
    { label: "6", x: 0.85, y: 0.86 },
  ],
  "schneider-iid": [
    { label: "N", x: 0.14, y: 0.12 },
    { label: "1", x: 0.38, y: 0.12 },
    { label: "3", x: 0.62, y: 0.12 },
    { label: "5", x: 0.86, y: 0.12 },
    { label: "N", x: 0.14, y: 0.88 },
    { label: "2", x: 0.38, y: 0.88 },
    { label: "4", x: 0.62, y: 0.88 },
    { label: "6", x: 0.86, y: 0.88 },
  ],
  "schneider-resi9-rcbo": [
    { label: "N", x: 0.32, y: 0.1 },
    { label: "1", x: 0.68, y: 0.1 },
    { label: "N", x: 0.32, y: 0.9 },
    { label: "2", x: 0.68, y: 0.9 },
  ],
  "schneider-idpna": [
    { label: "N", x: 0.16, y: 0.1 },
    { label: "1", x: 0.36, y: 0.1 },
    { label: "2", x: 0.64, y: 0.9 },
    { label: "N", x: 0.84, y: 0.9 },
  ],
  "schneider-dpn-n": [
    { label: "N", x: 0.09, y: 0.1 },
    { label: "N", x: 0.16, y: 0.1 },
    { label: "1", x: 0.35, y: 0.1 },
    { label: "3", x: 0.55, y: 0.1 },
    { label: "N", x: 0.09, y: 0.92 },
    { label: "N", x: 0.16, y: 0.92 },
    { label: "2", x: 0.35, y: 0.92 },
    { label: "N", x: 0.64, y: 0.92 },
    { label: "N", x: 0.72, y: 0.92 },
    { label: "N", x: 0.8, y: 0.92 },
    { label: "N", x: 0.88, y: 0.92 },
    { label: "N", x: 0.95, y: 0.92 },
  ],
  "averes-rcbo": [
    { label: "N", x: 0.28, y: 0.1 },
    { label: "1", x: 0.72, y: 0.1 },
    { label: "N", x: 0.28, y: 0.9 },
    { label: "2", x: 0.72, y: 0.9 },
  ],
  "dekraft-dk": [
    { label: "Верх", x: 0.7, y: 0.06 },
    { label: "Низ 1", x: 0.35, y: 0.9 },
    { label: "Низ 2", x: 0.72, y: 0.92 },
  ],
  "dekraft-nddk": [
    { label: "1", x: 0.18, y: 0.78 },
    { label: "2", x: 0.36, y: 0.78 },
    { label: "3", x: 0.18, y: 0.92 },
    { label: "4", x: 0.36, y: 0.92 },
  ],
  "dekraft-pmm": [
    { label: "1", x: 0.22, y: 0.74 },
    { label: "2", x: 0.48, y: 0.74 },
  ],
  "uzm16": [
    { label: "N", x: 0.32, y: 0.06 },
    { label: "L", x: 0.68, y: 0.06 },
    { label: "N", x: 0.32, y: 0.94 },
    { label: "U", x: 0.68, y: 0.94 },
  ],
  "uzm50c": [
    { label: "L", x: 0.176, y: 0.096 },
    { label: "N", x: 0.815, y: 0.096 },
    { label: "U", x: 0.176, y: 0.918 },
    { label: "N", x: 0.815, y: 0.918 },
  ],
  "uzm50cm": [
    { label: "Верх", x: 0.5, y: 0.08 },
    { label: "Низ", x: 0.5, y: 0.9 },
  ],
  "uzm51m": [
    { label: "L", x: 0.18, y: 0.1 },
    { label: "N", x: 0.82, y: 0.1 },
    { label: "U", x: 0.18, y: 0.9 },
    { label: "N", x: 0.82, y: 0.9 },
  ],
  "relay-220": [
    { label: "L", x: 0.28, y: 0.08 },
    { label: "N", x: 0.72, y: 0.08 },
    { label: "L'", x: 0.28, y: 0.92 },
    { label: "N'", x: 0.72, y: 0.92 },
  ],
  "relay-3ph-63a": [
    { label: "N", x: 0.22, y: 0.08 },
    { label: "L1", x: 0.42, y: 0.08 },
    { label: "L2", x: 0.64, y: 0.08 },
    { label: "L3", x: 0.84, y: 0.08 },
    { label: "Y1", x: 0.08, y: 0.9 },
    { label: "Y2", x: 0.14, y: 0.9 },
    { label: "N", x: 0.28, y: 0.9 },
    { label: "U", x: 0.48, y: 0.9 },
    { label: "V", x: 0.68, y: 0.9 },
    { label: "W", x: 0.86, y: 0.9 },
  ],
  "tomzn": [
    { label: "N", x: 0.121, y: 0.079 },
    { label: "T1", x: 0.371, y: 0.079 },
    { label: "T2", x: 0.621, y: 0.079 },
    { label: "T3", x: 0.879, y: 0.079 },
    { label: "N", x: 0.129, y: 0.917 },
    { label: "L1", x: 0.379, y: 0.917 },
    { label: "L2", x: 0.629, y: 0.917 },
    { label: "L3", x: 0.879, y: 0.917 },
  ],
  "rku1m": [
    { label: "18", x: 0.18, y: 0.05 },
    { label: "15", x: 0.38, y: 0.05 },
    { label: "15", x: 0.55, y: 0.05 },
    { label: "16", x: 0.75, y: 0.05 },
    { label: "T1", x: 0.12, y: 0.95 },
    { label: "T2", x: 0.24, y: 0.95 },
    { label: "T3", x: 0.36, y: 0.95 },
    { label: "A1", x: 0.62, y: 0.95 },
    { label: "A2", x: 0.78, y: 0.95 },
  ],
  "fr9m": [
    { label: "A1", x: 0.22, y: 0.06 },
    { label: "+A3", x: 0.5, y: 0.06 },
    { label: "A2", x: 0.78, y: 0.06 },
    { label: "T1", x: 0.22, y: 0.16 },
    { label: "T2", x: 0.5, y: 0.16 },
    { label: "Y1", x: 0.78, y: 0.16 },
    { label: "18", x: 0.22, y: 0.94 },
    { label: "15", x: 0.5, y: 0.94 },
    { label: "16", x: 0.78, y: 0.94 },
  ],
  "bk1er-lin": [
    { label: "1", x: 0.22, y: 0.04 },
    { label: "2", x: 0.5, y: 0.04 },
    { label: "3", x: 0.78, y: 0.04 },
    { label: "4", x: 0.22, y: 0.96 },
    { label: "5", x: 0.5, y: 0.96 },
    { label: "6", x: 0.78, y: 0.96 },
  ],
  "abb-sqz3": [
    { label: "7", x: 0.12, y: 0.1 },
    { label: "8", x: 0.27, y: 0.1 },
    { label: "9", x: 0.42, y: 0.1 },
    { label: "10", x: 0.57, y: 0.1 },
    { label: "11", x: 0.72, y: 0.1 },
    { label: "12", x: 0.87, y: 0.1 },
    { label: "1", x: 0.12, y: 0.9 },
    { label: "2", x: 0.27, y: 0.9 },
    { label: "3", x: 0.42, y: 0.9 },
    { label: "4", x: 0.57, y: 0.9 },
    { label: "5", x: 0.72, y: 0.9 },
    { label: "6", x: 0.87, y: 0.9 },
  ],
  "abb-cm-mps": [
    { label: "L1", x: 0.22, y: 0.08 },
    { label: "L2", x: 0.5, y: 0.08 },
    { label: "L3", x: 0.78, y: 0.08 },
    { label: "N", x: 0.22, y: 0.2 },
    { label: "N", x: 0.5, y: 0.2 },
    { label: "N", x: 0.78, y: 0.2 },
    { label: "26", x: 0.22, y: 0.78 },
    { label: "25", x: 0.5, y: 0.78 },
    { label: "28", x: 0.78, y: 0.78 },
    { label: "16", x: 0.22, y: 0.92 },
    { label: "15", x: 0.5, y: 0.92 },
    { label: "18", x: 0.78, y: 0.92 },
  ],
  "abb-cm-pve": [
    { label: "L1", x: 0.22, y: 0.18 },
    { label: "L2", x: 0.5, y: 0.18 },
    { label: "L3", x: 0.78, y: 0.18 },
    { label: "N", x: 0.22, y: 0.82 },
    { label: "13", x: 0.5, y: 0.82 },
    { label: "14", x: 0.78, y: 0.82 },
  ],
  "abb-tl1": [
    { label: "1", x: 0.28, y: 0.08 },
    { label: "2", x: 0.72, y: 0.08 },
    { label: "3", x: 0.28, y: 0.2 },
    { label: "4", x: 0.72, y: 0.2 },
    { label: "5", x: 0.28, y: 0.9 },
    { label: "6", x: 0.72, y: 0.9 },
  ],
  "abb-contactor-2p": [
    { label: "1", x: 0.14, y: 0.12 },
    { label: "A1", x: 0.5, y: 0.08 },
    { label: "3(13)", x: 0.86, y: 0.12 },
    { label: "2", x: 0.14, y: 0.88 },
    { label: "A2", x: 0.5, y: 0.92 },
    { label: "4(14)", x: 0.86, y: 0.88 },
  ],
  "abb-contactor-4p": [
    { label: "1", x: 0.12, y: 0.12 },
    { label: "3", x: 0.3, y: 0.12 },
    { label: "A1", x: 0.5, y: 0.08 },
    { label: "5", x: 0.7, y: 0.12 },
    { label: "7(13)", x: 0.88, y: 0.12 },
    { label: "2", x: 0.12, y: 0.88 },
    { label: "4", x: 0.3, y: 0.88 },
    { label: "A2", x: 0.5, y: 0.92 },
    { label: "6", x: 0.7, y: 0.88 },
    { label: "8(14)", x: 0.88, y: 0.88 },
  ],
  "abb-esb20": [
    { label: "1", x: 0.26, y: 0.08 },
    { label: "3", x: 0.74, y: 0.08 },
    { label: "A1", x: 0.5, y: 0.2 },
    { label: "A2", x: 0.5, y: 0.8 },
    { label: "2", x: 0.26, y: 0.9 },
    { label: "4", x: 0.74, y: 0.9 },
  ],
  "abb-esb25": [
    { label: "1", x: 0.14, y: 0.16 },
    { label: "3", x: 0.36, y: 0.16 },
    { label: "A1", x: 0.55, y: 0.1 },
    { label: "5", x: 0.7, y: 0.16 },
    { label: "7(13)", x: 0.86, y: 0.16 },
    { label: "2", x: 0.14, y: 0.84 },
    { label: "4", x: 0.36, y: 0.84 },
    { label: "6", x: 0.64, y: 0.84 },
    { label: "8(14)", x: 0.86, y: 0.84 },
    { label: "A2", x: 0.55, y: 0.92 },
  ],
  "abb-cr-p": [
    { label: "22", x: 0.28, y: 0.08 },
    { label: "12", x: 0.72, y: 0.08 },
    { label: "21", x: 0.28, y: 0.16 },
    { label: "11", x: 0.72, y: 0.16 },
    { label: "24", x: 0.28, y: 0.24 },
    { label: "14", x: 0.72, y: 0.24 },
    { label: "A1", x: 0.28, y: 0.92 },
    { label: "A2", x: 0.72, y: 0.92 },
  ],
  "abb-e290": [
    { label: "1", x: 0.28, y: 0.08 },
    { label: "3", x: 0.72, y: 0.08 },
    { label: "A1", x: 0.5, y: 0.18 },
    { label: "A2", x: 0.5, y: 0.82 },
    { label: "2", x: 0.28, y: 0.92 },
    { label: "4", x: 0.72, y: 0.92 },
  ],
  "tr330": [
    { label: "1", x: 0.12, y: 0.06 },
    { label: "2", x: 0.28, y: 0.06 },
    { label: "3", x: 0.72, y: 0.06 },
    { label: "4", x: 0.88, y: 0.06 },
    { label: "5", x: 0.12, y: 0.94 },
    { label: "6", x: 0.28, y: 0.94 },
    { label: "7", x: 0.72, y: 0.94 },
    { label: "8", x: 0.88, y: 0.94 },
  ],
  "abb-timer": [
    { label: "A1", x: 0.18, y: 0.1 },
    { label: "15", x: 0.5, y: 0.1 },
    { label: "Y1/B1", x: 0.82, y: 0.1 },
    { label: "18", x: 0.18, y: 0.9 },
    { label: "16", x: 0.5, y: 0.9 },
    { label: "A2", x: 0.82, y: 0.9 },
  ],
  "abb-ad1co": [
    { label: "1", x: 0.12, y: 0.92 },
    { label: "2", x: 0.31, y: 0.92 },
    { label: "3", x: 0.5, y: 0.92 },
    { label: "4", x: 0.69, y: 0.92 },
    { label: "5", x: 0.88, y: 0.92 },
  ],
  "ce301": [
    { label: "Выход L", x: 0.34, y: 0.88 },
    { label: "Выход N", x: 0.66, y: 0.88 },
  ],
  "abb-odps": [
    { label: "L", x: 0.36, y: 0.1 },
    { label: "N", x: 0.44, y: 0.1 },
    { label: "L", x: 0.6, y: 0.1 },
    { label: "N", x: 0.68, y: 0.1 },
    { label: "LN", x: 0.42, y: 0.94 },
    { label: "C", x: 0.62, y: 0.94 },
  ],
  "wifi-mcb-1p": [
    { label: "IN", x: 0.72, y: 0.09 },
    { label: "OUT", x: 0.72, y: 0.9 },
  ],
  "chint-nxb-1p": [
    { label: "Верх", x: 0.49, y: 0.1 },
    { label: "Низ", x: 0.49, y: 0.9 },
  ],
  "chint-nxb-2p": [
    { label: "1", x: 0.25, y: 0.1 },
    { label: "2", x: 0.75, y: 0.1 },
    { label: "1", x: 0.25, y: 0.9 },
    { label: "2", x: 0.75, y: 0.9 },
  ],
  "chint-nxb-3p": [
    { label: "1", x: 0.167, y: 0.1 },
    { label: "2", x: 0.5, y: 0.1 },
    { label: "3", x: 0.833, y: 0.1 },
    { label: "1", x: 0.167, y: 0.9 },
    { label: "2", x: 0.5, y: 0.9 },
    { label: "3", x: 0.833, y: 0.9 },
  ],
  "chint-nxb-4p": [
    { label: "1", x: 0.125, y: 0.1 },
    { label: "2", x: 0.375, y: 0.1 },
    { label: "3", x: 0.625, y: 0.1 },
    { label: "4", x: 0.875, y: 0.1 },
    { label: "1", x: 0.125, y: 0.9 },
    { label: "2", x: 0.375, y: 0.9 },
    { label: "3", x: 0.625, y: 0.9 },
    { label: "4", x: 0.875, y: 0.9 },
  ],
  "chint-ns2-25": [
    { label: "1/L1", x: 0.2, y: 0.1 },
    { label: "3/L2", x: 0.5, y: 0.1 },
    { label: "5/L3", x: 0.8, y: 0.1 },
    { label: "2/T1", x: 0.2, y: 0.9 },
    { label: "4/T2", x: 0.5, y: 0.9 },
    { label: "6/T3", x: 0.8, y: 0.9 },
  ],
  "chint-mcb-1p": [
    { label: "Верх", x: 0.5, y: 0.09 },
    { label: "Низ", x: 0.5, y: 0.9 },
  ],
  "chint-mcb-2p": [
    { label: "1", x: 0.25, y: 0.09 },
    { label: "2", x: 0.75, y: 0.09 },
    { label: "1", x: 0.25, y: 0.9 },
    { label: "2", x: 0.75, y: 0.9 },
  ],
  "chint-mcb-3p": [
    { label: "1", x: 0.167, y: 0.09 },
    { label: "2", x: 0.5, y: 0.09 },
    { label: "3", x: 0.833, y: 0.09 },
    { label: "1", x: 0.167, y: 0.9 },
    { label: "2", x: 0.5, y: 0.9 },
    { label: "3", x: 0.833, y: 0.9 },
  ],
  "chint-mcb-4p": [
    { label: "1", x: 0.138, y: 0.089 },
    { label: "2", x: 0.379, y: 0.089 },
    { label: "3", x: 0.621, y: 0.096 },
    { label: "4", x: 0.871, y: 0.089 },
    { label: "1", x: 0.129, y: 0.904 },
    { label: "2", x: 0.379, y: 0.904 },
    { label: "3", x: 0.621, y: 0.896 },
    { label: "4", x: 0.863, y: 0.896 },
  ],
  "abb-xt2n": [
    { label: "Верх 1", x: 0.25, y: 0.08 },
    { label: "Верх 2", x: 0.5, y: 0.08 },
    { label: "Верх 3", x: 0.75, y: 0.08 },
    { label: "Низ 1", x: 0.25, y: 0.92 },
    { label: "Низ 2", x: 0.5, y: 0.92 },
    { label: "Низ 3", x: 0.75, y: 0.92 },
  ],
  "abb-xt1b": [
    { label: "Верх 1", x: 0.25, y: 0.08 },
    { label: "Верх 2", x: 0.5, y: 0.08 },
    { label: "Верх 3", x: 0.75, y: 0.08 },
    { label: "Низ 1", x: 0.25, y: 0.92 },
    { label: "Низ 2", x: 0.5, y: 0.92 },
    { label: "Низ 3", x: 0.75, y: 0.92 },
  ],
  "abb-tmax": [
    { label: "Верх 1", x: 0.25, y: 0.06 },
    { label: "Верх 2", x: 0.5, y: 0.06 },
    { label: "Верх 3", x: 0.75, y: 0.06 },
    { label: "Низ 1", x: 0.25, y: 0.94 },
    { label: "Низ 2", x: 0.5, y: 0.94 },
    { label: "Низ 3", x: 0.75, y: 0.94 },
  ],
  "abb-c1c2": [
    { label: "C1", x: 0.5, y: 0.1 },
    { label: "C2", x: 0.5, y: 0.9 },
  ],
  "abb-sh201l": [
    { label: "Верх", x: 0.5, y: 0.1 },
    { label: "Низ", x: 0.5, y: 0.9 },
  ],
  "abb-sh202l": [
    { label: "1", x: 0.25, y: 0.1 },
    { label: "2", x: 0.75, y: 0.1 },
    { label: "1", x: 0.25, y: 0.9 },
    { label: "2", x: 0.75, y: 0.9 },
  ],
  "abb-sh203l": [
    { label: "1", x: 0.167, y: 0.09 },
    { label: "2", x: 0.5, y: 0.09 },
    { label: "3", x: 0.833, y: 0.09 },
    { label: "1", x: 0.167, y: 0.91 },
    { label: "2", x: 0.5, y: 0.91 },
    { label: "3", x: 0.833, y: 0.91 },
  ],
  "abb-sh204l": [
    { label: "1", x: 0.125, y: 0.09 },
    { label: "2", x: 0.375, y: 0.09 },
    { label: "3", x: 0.625, y: 0.09 },
    { label: "4", x: 0.875, y: 0.09 },
    { label: "1", x: 0.125, y: 0.91 },
    { label: "2", x: 0.375, y: 0.91 },
    { label: "3", x: 0.625, y: 0.91 },
    { label: "4", x: 0.875, y: 0.91 },
  ],
  "abb-s201": [
    { label: "Верх", x: 0.5, y: 0.11 },
    { label: "Низ", x: 0.5, y: 0.89 },
  ],
  "abb-s202": [
    { label: "1", x: 0.25, y: 0.1 },
    { label: "2", x: 0.75, y: 0.1 },
    { label: "1", x: 0.25, y: 0.9 },
    { label: "2", x: 0.75, y: 0.9 },
  ],
  "abb-s203": [
    { label: "1", x: 0.167, y: 0.1 },
    { label: "2", x: 0.5, y: 0.1 },
    { label: "3", x: 0.833, y: 0.1 },
    { label: "1", x: 0.167, y: 0.9 },
    { label: "2", x: 0.5, y: 0.9 },
    { label: "3", x: 0.833, y: 0.9 },
  ],
  "abb-s204": [
    { label: "1", x: 0.125, y: 0.1 },
    { label: "2", x: 0.375, y: 0.1 },
    { label: "3", x: 0.625, y: 0.1 },
    { label: "4", x: 0.875, y: 0.1 },
    { label: "1", x: 0.125, y: 0.9 },
    { label: "2", x: 0.375, y: 0.9 },
    { label: "3", x: 0.625, y: 0.9 },
    { label: "4", x: 0.875, y: 0.9 },
  ],
  "abb-s803": [
    { label: "1", x: 0.167, y: 0.1 },
    { label: "2", x: 0.5, y: 0.1 },
    { label: "3", x: 0.833, y: 0.1 },
    { label: "1", x: 0.167, y: 0.89 },
    { label: "2", x: 0.5, y: 0.89 },
    { label: "3", x: 0.833, y: 0.89 },
  ],
  "abb-s803p": [
    { label: "1", x: 0.17, y: 0.21 },
    { label: "2", x: 0.5, y: 0.21 },
    { label: "3", x: 0.83, y: 0.21 },
    { label: "1", x: 0.17, y: 0.78 },
    { label: "2", x: 0.5, y: 0.78 },
    { label: "3", x: 0.83, y: 0.78 },
  ],
  "abb-ms132": [
    { label: "1L1", x: 0.2, y: 0.1 },
    { label: "3L2", x: 0.5, y: 0.1 },
    { label: "5L3", x: 0.8, y: 0.1 },
    { label: "2T1", x: 0.2, y: 0.9 },
    { label: "4T2", x: 0.5, y: 0.9 },
    { label: "6T3", x: 0.8, y: 0.9 },
  ],
  "term-gray": [
    { label: "1", x: 0.5, y: 0.35 },
    { label: "2", x: 0.5, y: 0.51 },
    { label: "3", x: 0.5, y: 0.68 },
  ],
  "term-blue": [
    { label: "1", x: 0.5, y: 0.35 },
    { label: "2", x: 0.5, y: 0.51 },
    { label: "3", x: 0.5, y: 0.68 },
  ],
  "term-pe": [
    { label: "1", x: 0.5, y: 0.35 },
    { label: "2", x: 0.5, y: 0.51 },
    { label: "3", x: 0.5, y: 0.68 },
  ],
  "iek-rbd80": [
    { label: "1", x: 0.22, y: 0.4 },
    { label: "2", x: 0.5, y: 0.4 },
    { label: "3", x: 0.78, y: 0.4 },
    { label: "4", x: 0.16, y: 0.64 },
    { label: "5", x: 0.38, y: 0.64 },
    { label: "6", x: 0.6, y: 0.64 },
    { label: "7", x: 0.82, y: 0.64 },
  ],
  "bar-4": [
    { label: "1", x: 0.29, y: 0.5 },
    { label: "2", x: 0.42, y: 0.5 },
    { label: "3", x: 0.57, y: 0.5 },
    { label: "4", x: 0.71, y: 0.5 },
  ],
  "bar-6": [
    { label: "1", x: 0.22, y: 0.5 },
    { label: "2", x: 0.33, y: 0.5 },
    { label: "3", x: 0.45, y: 0.5 },
    { label: "4", x: 0.55, y: 0.5 },
    { label: "5", x: 0.67, y: 0.5 },
    { label: "6", x: 0.78, y: 0.5 },
  ],
  "bar-8": [
    { label: "1", x: 0.18, y: 0.5 },
    { label: "2", x: 0.28, y: 0.5 },
    { label: "3", x: 0.38, y: 0.5 },
    { label: "4", x: 0.48, y: 0.5 },
    { label: "5", x: 0.58, y: 0.5 },
    { label: "6", x: 0.68, y: 0.5 },
    { label: "7", x: 0.78, y: 0.5 },
    { label: "8", x: 0.88, y: 0.5 },
  ],
  "bus-blue": [
    { label: "1", x: 0.37, y: 0.055 },
    { label: "2", x: 0.37, y: 0.128 },
    { label: "3", x: 0.37, y: 0.201 },
    { label: "4", x: 0.37, y: 0.274 },
    { label: "5", x: 0.37, y: 0.347 },
    { label: "6", x: 0.37, y: 0.42 },
    { label: "7", x: 0.37, y: 0.493 },
    { label: "8", x: 0.37, y: 0.566 },
    { label: "9", x: 0.37, y: 0.639 },
    { label: "10", x: 0.37, y: 0.712 },
    { label: "11", x: 0.37, y: 0.785 },
    { label: "12", x: 0.37, y: 0.858 },
  ],
  "bus-white": [
    { label: "1", x: 0.37, y: 0.055 },
    { label: "2", x: 0.37, y: 0.128 },
    { label: "3", x: 0.37, y: 0.201 },
    { label: "4", x: 0.37, y: 0.274 },
    { label: "5", x: 0.37, y: 0.347 },
    { label: "6", x: 0.37, y: 0.42 },
    { label: "7", x: 0.37, y: 0.493 },
    { label: "8", x: 0.37, y: 0.566 },
    { label: "9", x: 0.37, y: 0.639 },
    { label: "10", x: 0.37, y: 0.712 },
    { label: "11", x: 0.37, y: 0.785 },
    { label: "12", x: 0.37, y: 0.858 },
  ],
  "bus-yellow": [
    { label: "1", x: 0.37, y: 0.055 },
    { label: "2", x: 0.37, y: 0.128 },
    { label: "3", x: 0.37, y: 0.201 },
    { label: "4", x: 0.37, y: 0.274 },
    { label: "5", x: 0.37, y: 0.347 },
    { label: "6", x: 0.37, y: 0.42 },
    { label: "7", x: 0.37, y: 0.493 },
    { label: "8", x: 0.37, y: 0.566 },
    { label: "9", x: 0.37, y: 0.639 },
    { label: "10", x: 0.37, y: 0.712 },
    { label: "11", x: 0.37, y: 0.785 },
    { label: "12", x: 0.37, y: 0.858 },
  ],
};

export function terminalsOf(id: string): ModuleTerminal[] {
  return TERMINALS[id] ?? [];
}

export function roleFromLabel(label: string): "phase" | "neutral" | "pe" | "free" {
  const raw = label.trim().toLocaleUpperCase("ru").replace(/['′]/g, "");
  if (!raw || raw === "LN") return "free";
  const tokens = raw.split(/[^A-ZА-ЯЁ0-9]+/).filter(Boolean);
  const hasPe = tokens.some((token) => token === "PE" || token === "PEN");
  const hasN = tokens.some((token) => token === "N");
  const hasL = tokens.some((token) => token === "L" || token === "L1" || token === "L2" || token === "L3");
  const hits = Number(hasPe) + Number(hasN) + Number(hasL);
  if (hits !== 1) return "free";
  if (hasPe) return "pe";
  if (hasN) return "neutral";
  return "phase";
}

export function terminalSide(id: string, index: number): "top" | "bottom" {
  const terminal = terminalsOf(id)[index];
  if (!terminal) return "top";
  return terminal.y < 0.5 ? "top" : "bottom";
}

export function routeSide(id: string, index: number, mount: "rail" | "bar"): "top" | "bottom" {
  if (mount === "bar") return "bottom";
  return terminalSide(id, index);
}

function consecutiveNeighbor(id: string, index: number, axis: "x" | "y") {
  const terminals = terminalsOf(id);
  const current = terminals[index];
  if (!current) return [];
  const group = terminals
    .map((terminal, terminalIndex) => ({ terminal, terminalIndex }))
    .filter(({ terminal }) => Math.abs((axis === "x" ? terminal.y : terminal.x) - (axis === "x" ? current.y : current.x)) <= 0.12)
    .sort((a, b) => a.terminal[axis] - b.terminal[axis] || a.terminalIndex - b.terminalIndex);
  const position = group.findIndex((entry) => entry.terminalIndex === index);
  if (position < 0) return [];
  return [group[position - 1]?.terminalIndex, group[position + 1]?.terminalIndex].filter((value): value is number => value != null);
}

export function neighborTerminals(id: string, index: number) {
  return [...new Set([...consecutiveNeighbor(id, index, "x"), ...consecutiveNeighbor(id, index, "y")])];
}

export function areNeighborTerminals(id: string, from: number, to: number) {
  return neighborTerminals(id, from).includes(to);
}
