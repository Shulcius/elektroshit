import { CATALOG_BY_ID, occupiedModules, type PlacedModule, type Rail } from "@/lib/catalog";
import type { Comb } from "@/lib/combs";
import { terminalsOf } from "@/lib/terminals";
import { colorOf, formatMeters, type Wire, type WireEnd } from "@/lib/wires";

export type SpecModuleRow = {
  id: string;
  name: string;
  brand: string;
  quantity: number;
};

export type SpecRailRow = {
  title: string;
  label: string;
  used: number;
  free: number;
};

export type SpecWireRow = {
  id: string;
  mark: string;
  section: number;
  color: string;
  colorName: string;
  from: string;
  to: string;
  meters: number | null;
  reserved: number | null;
  kind: "wire" | "jumper" | "comb";
  railIds: string[];
  labels: string[];
};

export type SpecWireTotal = {
  key: string;
  section: number;
  colorName: string;
  count: number;
  meters: number;
};

function placedItems(rails: Rail[], bars: PlacedModule[]) {
  return [...rails.flatMap((rail) => rail.items), ...bars];
}

export function describeEnd(end: WireEnd, rails: Rail[], bars: PlacedModule[] = []) {
  const placed = placedItems(rails, bars).find((item) => item.uid === end.uid);
  if (!placed) return "Неизвестная клемма";
  const item = CATALOG_BY_ID[placed.id];
  const title = item ? `${item.brand} ${item.name}` : "Модуль";
  const label = placed.label ? ` «${placed.label}»` : "";
  const terminal = terminalsOf(placed.id)[end.index];
  const terminalLabel = terminal?.label ?? `клемма ${end.index + 1}`;
  return `${title}${label}, ${terminalLabel}`;
}

export function buildSpecification(
  rails: Rail[],
  wires: Wire[],
  bars: PlacedModule[] = [],
  lengths: Record<string, number> = {},
  barLabel = "",
  lengthReserve = 0,
  neutralBarLabel = "",
  capacity = 18,
  combs: Comb[] = [],
) {
  const usedOn = (items: PlacedModule[]) => occupiedModules({ id: "row", items });
  const railRows: SpecRailRow[] = rails.map((rail, index) => {
    const used = occupiedModules(rail);
    return {
      title: `Рейка ${index + 1}`,
      label: rail.label?.trim() || "без подписи",
      used,
      free: Math.max(0, capacity - used),
    };
  });
  const phaseUsed = usedOn(bars.filter((item) => item.strip !== "neutral"));
  const neutralUsed = usedOn(bars.filter((item) => item.strip === "neutral"));
  railRows.push({ title: "Фазная полоса", label: barLabel.trim() || "без подписи", used: phaseUsed, free: Math.max(0, capacity - phaseUsed) });
  railRows.push({ title: "Нулевая полоса", label: neutralBarLabel.trim() || "без подписи", used: neutralUsed, free: Math.max(0, capacity - neutralUsed) });
  const modules = new Map<string, SpecModuleRow>();
  for (const placed of placedItems(rails, bars)) {
    const item = CATALOG_BY_ID[placed.id];
    if (!item) continue;
    const current = modules.get(item.id);
    if (current) current.quantity += 1;
    else modules.set(item.id, { id: item.id, name: item.name, brand: item.brand, quantity: 1 });
  }
  const moduleRows = [...modules.values()].sort((a, b) => `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`, "ru"));
  const reserve = Math.min(100, Math.max(0, lengthReserve));
  const withReserve = (meters: number | null) =>
    meters == null ? null : Math.round(meters * (1 + reserve / 100) * 100) / 100;
  const railOf = (uid: string) => {
    const rail = rails.find((entry) => entry.items.some((item) => item.uid === uid));
    if (rail) return rail.id;
    const bar = bars.find((item) => item.uid === uid);
    if (!bar) return "";
    return bar.strip === "neutral" ? "bar-neutral" : "bar-phase";
  };
  const labelOf = (uid: string) => placedItems(rails, bars).find((item) => item.uid === uid)?.label?.trim() ?? "";
  const toRow = (wire: Wire): SpecWireRow => {
    const meters = lengths[wire.id] ?? null;
    return {
      id: wire.id,
      mark: wire.mark?.trim() || "без марки",
      section: wire.section,
      color: wire.color,
      colorName: colorOf(wire.color).name,
      from: describeEnd(wire.from, rails, bars),
      to: describeEnd(wire.to, rails, bars),
      meters,
      reserved: withReserve(meters),
      kind: wire.kind === "jumper" ? "jumper" : "wire",
      railIds: [...new Set([railOf(wire.from.uid), railOf(wire.to.uid)].filter(Boolean))],
      labels: [...new Set([labelOf(wire.from.uid), labelOf(wire.to.uid)].filter(Boolean))],
    };
  };
  const wireRows: SpecWireRow[] = wires.filter((wire) => wire.kind !== "jumper").map(toRow);
  const jumperRows: SpecWireRow[] = wires.filter((wire) => wire.kind === "jumper").map(toRow);
  const combRows: SpecWireRow[] = combs.map((comb) => {
    const meters = lengths[comb.id] ?? null;
    const ends = comb.ends.map((end) => describeEnd(end, rails, bars));
    return {
      id: comb.id,
      mark: comb.mark?.trim() || "без марки",
      section: comb.section,
      color: comb.color,
      colorName: colorOf(comb.color).name,
      from: ends[0] ?? "Гребёнка",
      to: ends[ends.length - 1] ?? "Гребёнка",
      meters,
      reserved: withReserve(meters),
      kind: "comb" as const,
      railIds: [comb.railId],
      labels: [...new Set(comb.ends.map((end) => labelOf(end.uid)).filter(Boolean))],
    };
  });
  const journalRows = [...wireRows, ...jumperRows, ...combRows];
  const totals = new Map<string, SpecWireTotal>();
  for (const row of journalRows) {
    const key = `${row.section}:${row.color}`;
    const current = totals.get(key);
    const meters = row.reserved ?? row.meters ?? 0;
    if (current) {
      current.count += 1;
      current.meters = Math.round((current.meters + meters) * 100) / 100;
    } else {
      totals.set(key, { key, section: row.section, colorName: row.colorName, count: 1, meters });
    }
  }
  const wireTotals = [...totals.values()].sort((a, b) => a.section - b.section || a.colorName.localeCompare(b.colorName, "ru"));
  const totalMeters = Math.round(journalRows.reduce((sum, row) => sum + (row.meters ?? 0), 0) * 100) / 100;
  const totalReserved = Math.round(journalRows.reduce((sum, row) => sum + (row.reserved ?? 0), 0) * 100) / 100;
  return { railRows, moduleRows, wireRows, jumperRows, combRows, journalRows, wireTotals, totalMeters, totalReserved, lengthReserve: reserve };
}

function csvCell(value: string | number) {
  const text = String(value);
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function specificationCsv(
  spec: ReturnType<typeof buildSpecification>,
  passport: { projectName?: string; objectName?: string; address?: string; assembledBy?: string } = {},
) {
  const lines = [
    "Щит",
    ["Проект", passport.projectName ?? ""].map(csvCell).join(";"),
    ["Объект", passport.objectName ?? ""].map(csvCell).join(";"),
    ["Адрес", passport.address ?? ""].map(csvCell).join(";"),
    ["Собрал", passport.assembledBy ?? ""].map(csvCell).join(";"),
    ["Запас длины, %", String(spec.lengthReserve)].map(csvCell).join(";"),
    "",
    "Рейки",
    ["Место", "Подпись", "Занято", "Свободно"].map(csvCell).join(";"),
    ...spec.railRows.map((row) => [row.title, row.label, row.used, row.free].map(csvCell).join(";")),
    "",
    "Модули",
    ["Модуль", "Бренд", "Кол-во"].map(csvCell).join(";"),
    ...spec.moduleRows.map((row) => [row.name, row.brand, row.quantity].map(csvCell).join(";")),
    "",
    "Провода",
    ["Марка", "Сечение, мм²", "Цвет", "Длина, м", "Откуда", "Куда"].map(csvCell).join(";"),
    ...spec.wireRows.map((row) =>
      [row.mark, row.section, row.colorName, row.meters == null ? "" : row.meters.toFixed(2).replace(".", ","), row.from, row.to].map(csvCell).join(";"),
    ),
    "",
    "Перемычки",
    ["Марка", "Сечение, мм²", "Цвет", "Длина, м", "Откуда", "Куда"].map(csvCell).join(";"),
    ...spec.jumperRows.map((row) =>
      [row.mark, row.section, row.colorName, row.meters == null ? "" : row.meters.toFixed(2).replace(".", ","), row.from, row.to].map(csvCell).join(";"),
    ),
    "",
    "Гребёнки",
    ["Марка", "Сечение, мм²", "Цвет", "Длина, м", "Откуда", "Куда"].map(csvCell).join(";"),
    ...spec.combRows.map((row) =>
      [row.mark, row.section, row.colorName, row.meters == null ? "" : row.meters.toFixed(2).replace(".", ","), row.from, row.to].map(csvCell).join(";"),
    ),
    "",
    "Кабельный журнал",
    ["Марка", "Вид", "Сечение, мм²", "Цвет", "Длина, м", "С запасом, м", "Откуда", "Куда"].map(csvCell).join(";"),
    ...spec.journalRows.map((row) =>
      [
        row.mark,
        row.kind === "jumper" ? "перемычка" : row.kind === "comb" ? "гребёнка" : "провод",
        row.section,
        row.colorName,
        row.meters == null ? "" : row.meters.toFixed(2).replace(".", ","),
        row.reserved == null ? "" : row.reserved.toFixed(2).replace(".", ","),
        row.from,
        row.to,
      ]
        .map(csvCell)
        .join(";"),
    ),
    "",
    "Итого проводов",
    ["Сечение, мм²", "Цвет", "Кол-во", "Длина с запасом, м"].map(csvCell).join(";"),
    ...spec.wireTotals.map((row) => [row.section, row.colorName, row.count, row.meters.toFixed(2).replace(".", ",")].map(csvCell).join(";")),
    ["Всего по схеме", "", "", spec.totalMeters.toFixed(2).replace(".", ",")].map(csvCell).join(";"),
    ["Всего с запасом", "", "", spec.totalReserved.toFixed(2).replace(".", ",")].map(csvCell).join(";"),
  ];
  return `\uFEFF${lines.join("\n")}`;
}

export { formatMeters };
