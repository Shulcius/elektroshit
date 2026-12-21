import { CATALOG_BY_ID, ratedModule, stripOf, type PlacedModule, type Rail } from "@/lib/catalog";
import { isBondedModule, roleOfTerminal } from "@/lib/circuit";
import type { Comb } from "@/lib/combs";
import { terminalsOf } from "@/lib/terminals";
import type { Wire } from "@/lib/wires";

const PHASE_COLORS = new Set(["brown", "black", "grey"]);

const TERMINAL_LIMIT = 2;

const SECTION_AMPS: Array<[number, number]> = [
  [0.75, 6],
  [1.5, 16],
  [2.5, 25],
  [4, 32],
  [6, 40],
  [10, 50],
  [16, 63],
  [25, 80],
];

export function sectionAmps(section: number) {
  const row = SECTION_AMPS.find(([value]) => value === section) ?? SECTION_AMPS.find(([value]) => value >= section);
  return row?.[1] ?? null;
}

export function ratedAmps(name: string, placed?: { amps?: number }) {
  if (placed?.amps != null && Number.isFinite(placed.amps) && placed.amps > 0) return placed.amps;
  const match = name.match(/(\d+)\s*А/);
  return match ? Number(match[1]) : null;
}

export type SchemeCheck = {
  id: string;
  text: string;
  level: "error" | "note";
};

function titleOf(placed: PlacedModule) {
  const item = CATALOG_BY_ID[placed.id];
  const title = item ? `${item.brand} ${item.name}` : "Модуль";
  const label = placed.label ? ` «${placed.label}»` : "";
  return `${title}${label}`;
}

function push(checks: SchemeCheck[], level: SchemeCheck["level"], id: string, text: string) {
  checks.push({ id, text, level });
}

export function checkScheme(rails: Rail[], wires: Wire[], bars: PlacedModule[] = [], combs: Comb[] = []) {
  const checks: SchemeCheck[] = [];
  const connected = new Set([
    ...wires.flatMap((wire) => [wire.from.uid, wire.to.uid]),
    ...combs.flatMap((comb) => comb.ends.map((end) => end.uid)),
  ]);
  const placed = [...rails.flatMap((rail) => rail.items), ...bars];

  for (const [railIndex, rail] of rails.entries()) {
    for (const item of rail.items) {
      if (!connected.has(item.uid)) {
        push(checks, "note", `module-${item.uid}`, `Рейка ${railIndex + 1}: ${titleOf(item)} без проводов.`);
      }
      if (!item.label?.trim()) {
        push(checks, "note", `label-${item.uid}`, `Рейка ${railIndex + 1}: ${titleOf(item)} без подписи.`);
      }
    }
  }
  for (const item of bars) {
    if (!connected.has(item.uid)) {
      push(checks, "note", `bar-${item.uid}`, `${stripOf(item) === "neutral" ? "Нулевая полоса" : "Фазная полоса"}: ${titleOf(item)} без проводов.`);
    }
    if (!item.label?.trim()) {
      push(checks, "note", `label-${item.uid}`, `${stripOf(item) === "neutral" ? "Нулевая полоса" : "Фазная полоса"}: ${titleOf(item)} без подписи.`);
    }
  }

  const hasGear = placed.length > 0;
  const hasNeutral = placed.some((item) => terminalsOf(item.id).some((_, index) => roleOfTerminal(item, index) === "neutral"));
  const hasPe = placed.some((item) => terminalsOf(item.id).some((_, index) => roleOfTerminal(item, index) === "pe"));
  if (hasGear && !hasNeutral) {
    push(checks, "error", "neutral", "На щите нет клеммы или шины нейтрали.");
  }
  if (hasGear && !hasPe) {
    push(checks, "error", "pe", "На щите нет клеммы или шины PE.");
  }

  const marks = new Map<string, Array<{ id: string; mark?: string }>>();
  const marked = [
    ...wires.map((wire) => ({ id: wire.id, mark: wire.mark, kind: wire.kind === "jumper" ? "Перемычка" : "Провод" })),
    ...combs.map((comb) => ({ id: comb.id, mark: comb.mark, kind: "Гребёнка" })),
  ];
  for (const wire of marked) {
    const mark = wire.mark?.trim() ?? "";
    if (!mark) {
      push(checks, "error", `mark-empty-${wire.id}`, `${wire.kind} без марки.`);
      continue;
    }
    const key = mark.toLocaleLowerCase("ru");
    const group = marks.get(key) ?? [];
    group.push(wire);
    marks.set(key, group);
  }
  for (const group of marks.values()) {
    if (group.length < 2) continue;
    const mark = group[0]?.mark?.trim() ?? "";
    push(checks, "error", `mark-dup-${mark}`, `Марка «${mark}» стоит на ${group.length} проводниках.`);
  }

  const loads = new Map<string, number>();
  for (const wire of wires) {
    for (const end of [wire.from, wire.to]) {
      const key = `${end.uid}:${end.index}`;
      loads.set(key, (loads.get(key) ?? 0) + 1);
    }
  }
  for (const comb of combs) {
    for (const end of comb.ends) {
      const key = `${end.uid}:${end.index}`;
      loads.set(key, (loads.get(key) ?? 0) + 1);
    }
    if (!PHASE_COLORS.has(comb.color)) {
      push(checks, "error", `comb-color-${comb.id}`, `${comb.mark?.trim() || "Гребёнка"}: гребёнка соединяет фазные вводы, цвет должен быть фазным.`);
    }
  }
  for (const item of placed) {
    const terminals = terminalsOf(item.id);
    terminals.forEach((terminal, index) => {
      const count = loads.get(`${item.uid}:${index}`) ?? 0;
      if (count > TERMINAL_LIMIT) {
        push(checks, "error", `load-${item.uid}-${index}`, `${titleOf(item)}, ${terminal.label}: на клемме ${count} проводника.`);
      }
    });
    if (!connected.has(item.uid)) continue;
    const free = terminals.filter((_, index) => !loads.has(`${item.uid}:${index}`)).length;
    if (free > 0) {
      const kind = isBondedModule(item.id) ? "винтов" : "клемм";
      push(checks, "note", `free-${item.uid}`, `${titleOf(item)}: свободно ${kind} ${free} из ${terminals.length}.`);
    }
    const catalog = CATALOG_BY_ID[item.id];
    if (catalog && ratedModule(catalog) && ratedAmps(catalog.name, item) == null) {
      push(checks, "note", `amps-${item.uid}`, `${titleOf(item)}: ток не задан.`);
    }
  }

  const byUid = new Map(placed.map((item) => [item.uid, item]));
  const sectionNote = (id: string, uid: string, section: number, kind: string) => {
    const item = byUid.get(uid);
    const catalog = item ? CATALOG_BY_ID[item.id] : undefined;
    const amps = sectionAmps(section);
    if (!item || !catalog || !ratedModule(catalog) || amps == null) return;
    const rated = ratedAmps(catalog.name, item);
    if (rated != null && section > 0 && amps < rated) {
      push(
        checks,
        "note",
        id,
        `${titleOf(item)}: сечение ${kind}${section} мм² рассчитано примерно на ${amps} А, на аппарате задано ${rated} А.`,
      );
    }
  };
  for (const wire of wires) {
    for (const end of [wire.from, wire.to]) sectionNote(`section-${wire.id}-${end.uid}-${end.index}`, end.uid, wire.section, "");
  }
  for (const comb of combs) {
    for (const end of comb.ends) sectionNote(`section-${comb.id}-${end.uid}-${end.index}`, end.uid, comb.section, "гребёнки ");
  }

  for (const wire of wires) {
    for (const end of [wire.from, wire.to]) {
      const item = byUid.get(end.uid);
      if (!item) continue;
      const role = roleOfTerminal(item, end.index);
      const terminal = terminalsOf(item.id)[end.index];
      const where = terminal ? `${titleOf(item)}, ${terminal.label}` : titleOf(item);
      if (role === "phase" && !PHASE_COLORS.has(wire.color)) {
        push(checks, "error", `phase-${wire.id}-${end.uid}-${end.index}`, `${where}: к фазному винту подключён провод не фазного цвета.`);
      }
      if (role === "neutral" && wire.color !== "blue") {
        push(checks, "error", `neutral-${wire.id}-${end.uid}-${end.index}`, `${where}: к нейтрали подключён провод не синего цвета.`);
      }
      if (role === "pe" && wire.color !== "pe") {
        push(checks, "error", `pe-color-${wire.id}-${end.uid}-${end.index}`, `${where}: к винту PE подключён провод не жёлто-зелёного цвета.`);
      }
      if (role === "pe" && wire.section < 1.5) {
        push(checks, "error", `pe-section-${wire.id}-${end.uid}-${end.index}`, `Провод PE сечением ${wire.section} мм² меньше 1,5 мм².`);
      }
    }
  }

  return checks;
}
