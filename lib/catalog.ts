export const MODULE_PX = 46;
export const DIN_H = 208;
export const MAX_H = 236;

export type CategoryId =
  | "all"
  | "breakers"
  | "rcd"
  | "voltage"
  | "control"
  | "contactors"
  | "timers"
  | "terminals"
  | "phase-buses"
  | "neutral-buses"
  | "pe"
  | "other";

export type MountKind = "rail" | "bar";
export type TerminalRole = "phase" | "neutral" | "pe" | "free";

export type ModuleItem = {
  id: string;
  name: string;
  brand: string;
  category: Exclude<CategoryId, "all">;
  file: string;
  w: number;
  h: number;
  mount?: MountKind;
  role?: TerminalRole;
  switchable?: boolean;
};

export type PlacedModule = {
  uid: string;
  id: string;
  slot: number;
  on: boolean;
  label?: string;
  strip?: "phase" | "neutral";
  amps?: number;
};

export type Rail = {
  id: string;
  items: PlacedModule[];
  label?: string;
};

export const CATEGORIES: Array<[CategoryId, string]> = [
  ["all", "Все"],
  ["breakers", "Автоматы"],
  ["rcd", "УЗО и дифы"],
  ["voltage", "Реле напряжения"],
  ["control", "Реле контроля"],
  ["contactors", "Контакторы"],
  ["timers", "Таймеры и датчики"],
  ["terminals", "Клеммы и шины"],
  ["phase-buses", "Фазные шины"],
  ["neutral-buses", "Нулевые шины"],
  ["pe", "PE"],
  ["other", "Прочее"],
];

export const CATALOG: ModuleItem[] = [
  { id: "iek-armat-1p", name: "ARMAT, 1P", brand: "IEK", category: "breakers", file: "iek-armat-1p.png", w: 177, h: 796 },
  { id: "iek-armat-2p", name: "ARMAT, 2P", brand: "IEK", category: "breakers", file: "iek-armat-2p.png", w: 348, h: 796 },
  { id: "iek-armat-3p", name: "ARMAT, 3P", brand: "IEK", category: "breakers", file: "iek-armat-3p.png", w: 519, h: 796 },
  { id: "iek-armat-4p", name: "ARMAT, 4P", brand: "IEK", category: "breakers", file: "iek-armat-4p.png", w: 690, h: 796 },
  { id: "schneider-ic60h", name: "iC60H, 1P", brand: "Schneider Electric", category: "breakers", file: "schneider-ic60h.png", w: 216, h: 972 },
  { id: "schneider-mcb-3p", name: "Автомат, 3P", brand: "Schneider Electric", category: "breakers", file: "schneider-mcb-3p.png", w: 946, h: 963 },
  { id: "generica-mcb", name: "Автомат, 1P", brand: "GENERICA", category: "breakers", file: "generica-mcb.png", w: 178, h: 772 },
  { id: "era-ba47", name: "BA47-29", brand: "ЭРА", category: "breakers", file: "era-ba47.png", w: 216, h: 948 },
  { id: "ekf-mcb", name: "Автомат, 1P", brand: "EKF", category: "breakers", file: "ekf-mcb.png", w: 174, h: 746 },
  { id: "wifi-mcb-2p", name: "Wi-Fi автомат, 2P", brand: "CNC", category: "breakers", file: "wifi-mcb-2p.png", w: 642, h: 1055 },
  { id: "wifi-mcb-3p", name: "Wi-Fi автомат, 3P", brand: "CNC", category: "breakers", file: "wifi-mcb-3p.png", w: 839, h: 1055 },
  { id: "wifi-mcb-4p", name: "Wi-Fi автомат, 4P", brand: "CNC", category: "breakers", file: "wifi-mcb-4p.png", w: 1055, h: 1055 },
  { id: "iek-gv2p", name: "GV2P, защита двигателя", brand: "IEK", category: "breakers", file: "iek-gv2p.png", w: 534, h: 1066 },
  { id: "ekf-apd32", name: "APD-32, защита двигателя", brand: "EKF", category: "breakers", file: "ekf-apd32.png", w: 529, h: 1081 },
  { id: "rcd-ild-2p", name: "УЗО iLD, 2P", brand: "Schneider Electric", category: "rcd", file: "rcd-ild-2p.png", w: 539, h: 1316 },
  { id: "rcd-ildk-4p", name: "УЗО iLDK, 4P", brand: "Schneider Electric", category: "rcd", file: "rcd-ildk-4p.png", w: 1068, h: 1316 },
  { id: "schneider-iid", name: "УЗО iID, 4P", brand: "Schneider Electric", category: "rcd", file: "schneider-iid.png", w: 854, h: 971 },
  { id: "schneider-resi9-rcbo", name: "Resi9 RCBO", brand: "Schneider Electric", category: "rcd", file: "schneider-resi9-rcbo.png", w: 216, h: 1161 },
  { id: "schneider-idpna", name: "iDPNa C", brand: "Schneider Electric", category: "rcd", file: "schneider-idpna.png", w: 346, h: 807 },
  { id: "schneider-dpn-n", name: "DPN N", brand: "Schneider Electric", category: "rcd", file: "schneider-dpn-n.png", w: 854, h: 807 },
  { id: "averes-rcbo", name: "Дифавтомат AVERES", brand: "EKF", category: "rcd", file: "averes-rcbo.png", w: 367, h: 817 },
  { id: "dekraft-dk", name: "ДК", brand: "DEKraft", category: "rcd", file: "dekraft-dk.png", w: 105, h: 965 },
  { id: "dekraft-nddk", name: "НД+ДК", brand: "DEKraft", category: "rcd", file: "dekraft-nddk.png", w: 296, h: 926 },
  { id: "dekraft-pmm", name: "РММ", brand: "DEKraft", category: "rcd", file: "dekraft-pmm.png", w: 296, h: 926 },
  { id: "uzm16", name: "УЗМ-16", brand: "Меандр", category: "voltage", file: "uzm16.png", w: 256, h: 1259 },
  { id: "uzm50c", name: "УЗМ-50Ц", brand: "Меандр", category: "voltage", file: "uzm50c.png", w: 548, h: 1283 },
  { id: "uzm50cm", name: "УЗМ-50ЦМ", brand: "Меандр", category: "voltage", file: "uzm50cm.png", w: 223, h: 983 },
  { id: "uzm51m", name: "УЗМ-51М", brand: "Меандр", category: "voltage", file: "uzm51m.png", w: 548, h: 1283 },
  { id: "relay-220", name: "Реле напряжения 220 В", brand: "Без марки", category: "voltage", file: "relay-220.png", w: 231, h: 621 },
  { id: "relay-3ph-63a", name: "Реле напряжения, 3 фазы, 63 А", brand: "Без марки", category: "voltage", file: "relay-3ph-63a.png", w: 1250, h: 1070 },
  { id: "tomzn", name: "Реле напряжения и тока", brand: "TOMZN", category: "voltage", file: "tomzn.png", w: 652, h: 649 },
  { id: "rku1m", name: "РКУ-1М, реле уровня", brand: "Без марки", category: "control", file: "rku1m.png", w: 428, h: 1137 },
  { id: "fr9m", name: "ФР-9М, фотореле", brand: "Без марки", category: "control", file: "fr9m.png", w: 211, h: 1067 },
  { id: "bk1er-lin", name: "БК-1ЭР-ЛИН", brand: "Линия", category: "control", file: "bk1er-lin.png", w: 210, h: 1217 },
  { id: "abb-sqz3", name: "SQZ3, контроль фаз", brand: "ABB", category: "control", file: "abb-sqz3.png", w: 623, h: 972 },
  { id: "abb-cm-mps", name: "CM-MPS", brand: "ABB", category: "control", file: "abb-cm-mps.png", w: 268, h: 979 },
  { id: "abb-cm-pve", name: "CM-PVE", brand: "ABB", category: "control", file: "abb-cm-pve.png", w: 269, h: 930 },
  { id: "abb-tl1", name: "TL1, сумеречное реле", brand: "ABB", category: "control", file: "abb-tl1.png", w: 210, h: 1019 },
  { id: "abb-contactor-2p", name: "Контактор, 2P", brand: "ABB", category: "contactors", file: "abb-contactor-2p.png", w: 1616, h: 2511 },
  { id: "abb-contactor-4p", name: "Контактор, 4P", brand: "ABB", category: "contactors", file: "abb-contactor-4p.png", w: 518, h: 804 },
  { id: "abb-esb20", name: "ESB20-20N", brand: "ABB", category: "contactors", file: "abb-esb20.png", w: 216, h: 1007 },
  { id: "abb-esb25", name: "ESB25", brand: "ABB", category: "contactors", file: "abb-esb25.png", w: 438, h: 1014 },
  { id: "abb-cr-p", name: "CR-P, промежуточное реле", brand: "ABB", category: "contactors", file: "abb-cr-p.png", w: 190, h: 901 },
  { id: "abb-e290", name: "E 290, импульсное реле", brand: "ABB", category: "contactors", file: "abb-e290.png", w: 216, h: 1007 },
  { id: "tr330", name: "ТР-330, терморегулятор", brand: "Нагрев", category: "timers", file: "tr330.png", w: 416, h: 1007 },
  { id: "abb-timer", name: "Реле времени", brand: "ABB", category: "timers", file: "abb-timer.png", w: 210, h: 830 },
  { id: "abb-ad1co", name: "AD-1CO-15m, таймер", brand: "ABB", category: "timers", file: "abb-ad1co.png", w: 522, h: 1042 },
  { id: "ce301", name: "СЕ301, счётчик", brand: "Энергомера", category: "other", file: "ce301.png", w: 1680, h: 1772 },
  { id: "abb-odps", name: "ODPS, блок питания", brand: "ABB", category: "other", file: "abb-odps.png", w: 1187, h: 1185 },
  { id: "wifi-mcb-1p", name: "Wi-Fi автомат, 1P", brand: "CNC", category: "breakers", file: "wifi-mcb-1p.png", w: 428, h: 1055 },
  { id: "chint-nxb-4p", name: "NXB-63, 4P", brand: "CHINT", category: "breakers", file: "chint-nxb-4p.png", w: 854, h: 948 },
  { id: "chint-nxb-3p", name: "NXB-63, 3P", brand: "CHINT", category: "breakers", file: "chint-nxb-3p.png", w: 641, h: 948 },
  { id: "chint-nxb-2p", name: "NXB-63, 2P", brand: "CHINT", category: "breakers", file: "chint-nxb-2p.png", w: 428, h: 948 },
  { id: "chint-nxb-1p", name: "NXB-63, 1P", brand: "CHINT", category: "breakers", file: "chint-nxb-1p.png", w: 216, h: 948 },
  { id: "chint-ns2-25", name: "NS2-25, защита двигателя", brand: "CHINT", category: "breakers", file: "chint-ns2-25.png", w: 528, h: 1081 },
  { id: "chint-mcb-4p", name: "Автомат, 4P", brand: "CHINT", category: "breakers", file: "chint-mcb-4p.png", w: 890, h: 1035 },
  { id: "chint-mcb-3p", name: "Автомат, 3P", brand: "CHINT", category: "breakers", file: "chint-mcb-3p.png", w: 673, h: 1035 },
  { id: "chint-mcb-2p", name: "Автомат, 2P", brand: "CHINT", category: "breakers", file: "chint-mcb-2p.png", w: 455, h: 1035 },
  { id: "chint-mcb-1p", name: "Автомат, 1P", brand: "CHINT", category: "breakers", file: "chint-mcb-1p.png", w: 237, h: 1036 },
  { id: "abb-xt2n", name: "Tmax XT2N 160", brand: "ABB", category: "breakers", file: "abb-xt2n.png", w: 1066, h: 1540 },
  { id: "abb-xt1b", name: "Tmax XT1B 160", brand: "ABB", category: "breakers", file: "abb-xt1b.png", w: 903, h: 1539 },
  { id: "abb-c1c2", name: "Контакт C1/C2", brand: "ABB", category: "other", file: "abb-c1c2.png", w: 182, h: 857, switchable: false },
  { id: "abb-tmax", name: "Tmax", brand: "ABB", category: "breakers", file: "abb-tmax.png", w: 1656, h: 2425 },
  { id: "abb-sh204l", name: "SH204L, 4P", brand: "ABB", category: "breakers", file: "abb-sh204l.png", w: 681, h: 828 },
  { id: "abb-sh203l", name: "SH203L, 3P", brand: "ABB", category: "breakers", file: "abb-sh203l.png", w: 512, h: 828 },
  { id: "abb-sh202l", name: "SH202L, 2P", brand: "ABB", category: "breakers", file: "abb-sh202l.png", w: 343, h: 828 },
  { id: "abb-sh201l", name: "SH201L, 1P", brand: "ABB", category: "breakers", file: "abb-sh201l.png", w: 175, h: 828 },
  { id: "abb-s803p", name: "S803P, 3P", brand: "ABB", category: "breakers", file: "abb-s803p.png", w: 960, h: 1681 },
  { id: "abb-s803", name: "S803, 3P", brand: "ABB", category: "breakers", file: "abb-s803.png", w: 936, h: 1125 },
  { id: "abb-s204", name: "S204, 4P", brand: "ABB", category: "breakers", file: "abb-s204.png", w: 830, h: 1007 },
  { id: "abb-s203", name: "S203, 3P", brand: "ABB", category: "breakers", file: "abb-s203.png", w: 623, h: 1007 },
  { id: "abb-s202", name: "S202, 2P", brand: "ABB", category: "breakers", file: "abb-s202.png", w: 417, h: 1007 },
  { id: "abb-s201", name: "S201, 1P", brand: "ABB", category: "breakers", file: "abb-s201.png", w: 210, h: 1007 },
  { id: "abb-ms132", name: "Ms132, защита двигателя", brand: "ABB", category: "breakers", file: "abb-ms132.png", w: 532, h: 1064 },
  { id: "term-gray", name: "Клемма фазная", brand: "Без марки", category: "terminals", file: "term-gray.png", w: 233, h: 1259, role: "phase", switchable: false },
  { id: "term-blue", name: "Клемма нейтрали", brand: "Без марки", category: "terminals", file: "term-blue.png", w: 233, h: 1259, role: "neutral", switchable: false },
  { id: "term-pe", name: "Клемма PE", brand: "Без марки", category: "terminals", file: "term-pe.png", w: 233, h: 1259, role: "pe", switchable: false },
  { id: "iek-rbd80", name: "РБД-80А", brand: "IEK", category: "terminals", file: "iek-rbd80.png", w: 351, h: 782, switchable: false },
  { id: "bus-blue", name: "Шина синяя", brand: "Без марки", category: "terminals", file: "bus-blue.png", w: 316, h: 1449, role: "neutral", switchable: false },
  { id: "bus-white", name: "Шина белая", brand: "Без марки", category: "terminals", file: "bus-white.png", w: 316, h: 1449, role: "phase", switchable: false },
  { id: "bus-yellow", name: "Шина жёлтая", brand: "Без марки", category: "terminals", file: "bus-yellow.png", w: 316, h: 1449, role: "pe", switchable: false },
  { id: "bar-4", name: "Шина латунная, 4 винта", brand: "Без марки", category: "terminals", file: "bar-4.png", w: 499, h: 97, mount: "bar", switchable: false },
  { id: "bar-6", name: "Шина латунная, 6 винтов", brand: "Без марки", category: "terminals", file: "bar-6.png", w: 675, h: 97, mount: "bar", switchable: false },
  { id: "bar-8", name: "Шина латунная, 8 винтов", brand: "Без марки", category: "terminals", file: "bar-8.png", w: 780, h: 97, mount: "bar", switchable: false },
];

export const CATALOG_BY_ID = Object.fromEntries(CATALOG.map((item) => [item.id, item])) as Record<string, ModuleItem>;

export function moduleSrc(item: ModuleItem) {
  return `/modules/${item.file}`;
}

export function mountOf(item: ModuleItem): MountKind {
  return item.mount ?? "rail";
}

export function roleOf(item: ModuleItem): TerminalRole {
  return item.role ?? "free";
}

export function stripOf(item: PlacedModule): "phase" | "neutral" {
  return item.strip === "neutral" ? "neutral" : "phase";
}

export function roleOfPlaced(item: PlacedModule): TerminalRole {
  const catalog = CATALOG_BY_ID[item.id];
  if (!catalog) return "free";
  const role = roleOf(catalog);
  if (role !== "free") return role;
  if (mountOf(catalog) !== "bar") return "free";
  return stripOf(item) === "neutral" ? "neutral" : "phase";
}

export function ratedModule(item: ModuleItem) {
  return item.category === "breakers" || item.category === "rcd";
}

export function categoriesOf(item: ModuleItem): Array<Exclude<CategoryId, "all">> {
  const sections: Array<Exclude<CategoryId, "all">> = [item.category];
  if (item.id === "bus-white" || mountOf(item) === "bar") sections.push("phase-buses");
  if (item.id === "bus-blue" || mountOf(item) === "bar") sections.push("neutral-buses");
  if (item.id === "term-pe" || item.id === "bus-yellow") sections.push("pe");
  return sections;
}

export function isSwitchable(item: ModuleItem) {
  return item.switchable !== false;
}

export function sizeOf(item: ModuleItem, pitch = MODULE_PX) {
  const aspect = item.w / item.h;
  const scale = pitch / MODULE_PX;
  if (mountOf(item) === "bar") {
    const boxH = 44;
    const boxW = boxH * aspect;
    const modules = Math.max(1, Math.ceil(boxW / MODULE_PX));
    return { modules, boxW: boxW * scale, boxH: boxH * scale };
  }
  const width = DIN_H * aspect;
  let modules = Math.max(1, Math.round(width / MODULE_PX));
  let boxW = modules * MODULE_PX;
  let boxH = boxW / aspect;
  if (boxH > MAX_H) boxH = MAX_H;
  if (width < MODULE_PX * 0.72) {
    modules = 1;
    boxW = MODULE_PX;
    boxH = Math.min(MAX_H, MODULE_PX / aspect);
  }
  return { modules, boxW: boxW * scale, boxH: boxH * scale };
}

export function pitchForWidth(width: number) {
  if (width < 640) return 30;
  if (width < 980) return 36;
  if (width < 1280) return 42;
  return MODULE_PX;
}

export function railHeightForPitch(pitch: number) {
  return Math.round(348 * (pitch / MODULE_PX));
}

export function emptyRail(): Rail {
  return { id: crypto.randomUUID(), items: [] };
}

function overlaps(aSlot: number, aMod: number, bSlot: number, bMod: number) {
  return aSlot < bSlot + bMod && bSlot < aSlot + aMod;
}

export function canPlace(rail: Rail, slot: number, modules: number, capacity: number, ignoreUid?: string) {
  if (slot < 0 || slot + modules > capacity) return false;
  return !rail.items.some((placed) => {
    if (placed.uid === ignoreUid) return false;
    const item = CATALOG_BY_ID[placed.id];
    if (!item) return false;
    return overlaps(slot, modules, placed.slot, sizeOf(item).modules);
  });
}

export function firstFreeSlot(rail: Rail, modules: number, capacity: number, ignoreUid?: string) {
  for (let slot = 0; slot <= capacity - modules; slot += 1) {
    if (canPlace(rail, slot, modules, capacity, ignoreUid)) return slot;
  }
  return -1;
}

export function nearestSlot(rail: Rail, preferred: number, modules: number, capacity: number, ignoreUid?: string) {
  if (canPlace(rail, preferred, modules, capacity, ignoreUid)) return preferred;
  for (let delta = 1; delta < capacity; delta += 1) {
    if (canPlace(rail, preferred - delta, modules, capacity, ignoreUid)) return preferred - delta;
    if (canPlace(rail, preferred + delta, modules, capacity, ignoreUid)) return preferred + delta;
  }
  return -1;
}

export function occupiedModules(rail: Rail) {
  return rail.items.reduce((sum, placed) => {
    const item = CATALOG_BY_ID[placed.id];
    return sum + (item ? sizeOf(item).modules : 0);
  }, 0);
}
