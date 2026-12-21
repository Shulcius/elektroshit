import { CATALOG_BY_ID, emptyRail, firstFreeSlot, sizeOf, type PlacedModule, type Rail } from "@/lib/catalog";
import { terminalsOf } from "@/lib/terminals";
import type { PanelContent } from "@/lib/panel-store";
import type { Wire } from "@/lib/wires";

type TemplateItem = {
  key: string;
  id: string;
  label?: string;
};

type TemplateBar = TemplateItem & {
  strip: "phase" | "neutral";
};

type TemplateWire = {
  from: [string, number];
  to: [string, number];
  section: number;
  color: string;
  mark: string;
};

export type ShieldTemplate = {
  id: string;
  name: string;
  note: string;
  capacity: number;
  rails: Array<{ label: string; items: TemplateItem[] }>;
  bars: TemplateBar[];
  barLabel?: string;
  neutralBarLabel?: string;
  wires: TemplateWire[];
};

function groups(prefix: string, labels: string[]): TemplateItem[] {
  return labels.map((label, index) => ({ key: `${prefix}-${index + 1}`, id: "iek-armat-1p", label }));
}

export const SHIELD_TEMPLATES: ShieldTemplate[] = [
  {
    id: "apartment",
    name: "Квартира",
    note: "Однофазный ввод, УЗО и шесть групп",
    capacity: 12,
    rails: [
      {
        label: "Ввод",
        items: [
          { key: "meter", id: "ce301", label: "Счётчик" },
          { key: "input", id: "iek-armat-2p", label: "Ввод" },
          { key: "rcd", id: "rcd-ild-2p", label: "УЗО" },
          { key: "relay", id: "uzm50cm", label: "Напряжение" },
        ],
      },
      {
        label: "Группы",
        items: groups("group", ["Свет", "Розетки кухни", "Розетки комнат", "Стиральная", "Посудомойка", "Духовка"]),
      },
      {
        label: "Шины",
        items: [
          { key: "n-bus", id: "bus-blue", label: "N" },
          { key: "pe-bus", id: "bus-yellow", label: "PE" },
        ],
      },
    ],
    bars: [
      { key: "phase-bar", id: "bar-8", label: "Фаза групп", strip: "phase" },
      { key: "neutral-bar", id: "bar-8", label: "Нулевая групп", strip: "neutral" },
    ],
    barLabel: "Фаза",
    neutralBarLabel: "Нейтраль",
    wires: [
      { from: ["meter", 0], to: ["input", 0], section: 6, color: "brown", mark: "W1" },
      { from: ["meter", 1], to: ["input", 1], section: 6, color: "blue", mark: "W2" },
      { from: ["input", 2], to: ["rcd", 1], section: 6, color: "brown", mark: "W3" },
      { from: ["input", 3], to: ["rcd", 0], section: 6, color: "blue", mark: "W4" },
      { from: ["rcd", 3], to: ["phase-bar", 0], section: 6, color: "brown", mark: "W5" },
      { from: ["rcd", 2], to: ["neutral-bar", 0], section: 6, color: "blue", mark: "W6" },
      { from: ["phase-bar", 1], to: ["group-1", 0], section: 2.5, color: "brown", mark: "W7" },
      { from: ["phase-bar", 2], to: ["group-2", 0], section: 2.5, color: "brown", mark: "W8" },
      { from: ["phase-bar", 3], to: ["group-3", 0], section: 2.5, color: "brown", mark: "W9" },
      { from: ["phase-bar", 4], to: ["group-4", 0], section: 2.5, color: "brown", mark: "W10" },
      { from: ["phase-bar", 5], to: ["group-5", 0], section: 2.5, color: "brown", mark: "W11" },
      { from: ["phase-bar", 6], to: ["group-6", 0], section: 2.5, color: "brown", mark: "W12" },
      { from: ["neutral-bar", 1], to: ["n-bus", 0], section: 6, color: "blue", mark: "W13" },
    ],
  },
  {
    id: "house",
    name: "Дом",
    note: "Трёхфазный ввод, УЗО и группы по L1, L2 и L3",
    capacity: 18,
    rails: [
      {
        label: "Ввод",
        items: [
          { key: "input", id: "schneider-mcb-3p", label: "Ввод" },
          { key: "rcd", id: "schneider-iid", label: "УЗО" },
          { key: "phases", id: "abb-sqz3", label: "Контроль фаз" },
          { key: "relay", id: "uzm51m", label: "Напряжение" },
        ],
      },
      {
        label: "Группы",
        items: [
          ...groups("group", ["Свет", "Розетки", "Котельная", "Улица", "Гараж", "Насос"]),
          { key: "stove", id: "schneider-mcb-3p", label: "Плита" },
        ],
      },
      {
        label: "Шины",
        items: [
          { key: "l-bus", id: "bus-white", label: "L1" },
          { key: "l2-bus", id: "bus-white", label: "L2" },
          { key: "l3-bus", id: "bus-white", label: "L3" },
          { key: "n-bus", id: "bus-blue", label: "N" },
          { key: "pe-bus", id: "bus-yellow", label: "PE" },
        ],
      },
    ],
    bars: [
      { key: "phase-bar", id: "bar-8", label: "L1 групп", strip: "phase" },
      { key: "neutral-bar", id: "bar-8", label: "Нулевая групп", strip: "neutral" },
    ],
    barLabel: "L1",
    neutralBarLabel: "Нейтраль",
    wires: [
      { from: ["input", 3], to: ["rcd", 1], section: 6, color: "brown", mark: "W1" },
      { from: ["input", 4], to: ["rcd", 2], section: 6, color: "black", mark: "W2" },
      { from: ["input", 5], to: ["rcd", 3], section: 6, color: "grey", mark: "W3" },
      { from: ["rcd", 5], to: ["phase-bar", 0], section: 6, color: "brown", mark: "W4" },
      { from: ["rcd", 4], to: ["n-bus", 0], section: 6, color: "blue", mark: "W5" },
      { from: ["phase-bar", 0], to: ["l-bus", 0], section: 6, color: "brown", mark: "W6" },
      { from: ["n-bus", 0], to: ["neutral-bar", 0], section: 6, color: "blue", mark: "W7" },
      { from: ["rcd", 6], to: ["l2-bus", 0], section: 6, color: "black", mark: "W8" },
      { from: ["rcd", 7], to: ["l3-bus", 0], section: 6, color: "grey", mark: "W9" },
      { from: ["phase-bar", 1], to: ["group-1", 0], section: 2.5, color: "brown", mark: "W10" },
      { from: ["l2-bus", 1], to: ["group-2", 0], section: 2.5, color: "black", mark: "W11" },
      { from: ["l3-bus", 1], to: ["group-3", 0], section: 2.5, color: "grey", mark: "W12" },
      { from: ["phase-bar", 2], to: ["group-4", 0], section: 2.5, color: "brown", mark: "W13" },
      { from: ["l2-bus", 2], to: ["group-5", 0], section: 2.5, color: "black", mark: "W14" },
      { from: ["l3-bus", 2], to: ["group-6", 0], section: 2.5, color: "grey", mark: "W15" },
      { from: ["phase-bar", 3], to: ["stove", 0], section: 4, color: "brown", mark: "W16" },
      { from: ["l2-bus", 3], to: ["stove", 1], section: 4, color: "black", mark: "W17" },
      { from: ["l3-bus", 3], to: ["stove", 2], section: 4, color: "grey", mark: "W18" },
      { from: ["l-bus", 4], to: ["relay", 0], section: 1.5, color: "brown", mark: "W19" },
      { from: ["n-bus", 1], to: ["relay", 1], section: 1.5, color: "blue", mark: "W20" },
    ],
  },
  {
    id: "workshop",
    name: "Мастерская",
    note: "Трёхфазный ввод, станки и группы по L1, L2 и L3",
    capacity: 18,
    rails: [
      {
        label: "Ввод",
        items: [
          { key: "input", id: "chint-nxb-3p", label: "Ввод" },
          { key: "rcd", id: "schneider-iid", label: "УЗО" },
          { key: "motor-1", id: "iek-gv2p", label: "Станок" },
          { key: "motor-2", id: "abb-ms132", label: "Компрессор" },
        ],
      },
      {
        label: "Управление",
        items: [
          { key: "contactor", id: "abb-esb25", label: "Контактор станка" },
          { key: "photo", id: "fr9m", label: "Освещение" },
          ...groups("group", ["Свет", "Розетки", "Верстак", "Вытяжка"]),
        ],
      },
      {
        label: "Шины",
        items: [
          { key: "l-bus", id: "bus-white", label: "L1" },
          { key: "l2-bus", id: "bus-white", label: "L2" },
          { key: "l3-bus", id: "bus-white", label: "L3" },
          { key: "n-bus", id: "bus-blue", label: "N" },
          { key: "pe-bus", id: "bus-yellow", label: "PE" },
          { key: "motor-term", id: "term-gray", label: "Станок" },
        ],
      },
    ],
    bars: [
      { key: "phase-bar", id: "bar-8", label: "L1 групп", strip: "phase" },
      { key: "neutral-bar", id: "bar-8", label: "Нулевая групп", strip: "neutral" },
    ],
    barLabel: "L1",
    neutralBarLabel: "Нейтраль",
    wires: [
      { from: ["input", 3], to: ["rcd", 1], section: 6, color: "brown", mark: "W1" },
      { from: ["input", 4], to: ["rcd", 2], section: 6, color: "black", mark: "W2" },
      { from: ["input", 5], to: ["rcd", 3], section: 6, color: "grey", mark: "W3" },
      { from: ["rcd", 5], to: ["phase-bar", 0], section: 4, color: "brown", mark: "W4" },
      { from: ["rcd", 4], to: ["n-bus", 0], section: 6, color: "blue", mark: "W5" },
      { from: ["phase-bar", 0], to: ["l-bus", 0], section: 4, color: "brown", mark: "W6" },
      { from: ["n-bus", 0], to: ["neutral-bar", 0], section: 6, color: "blue", mark: "W7" },
      { from: ["rcd", 6], to: ["l2-bus", 0], section: 4, color: "black", mark: "W8" },
      { from: ["rcd", 7], to: ["l3-bus", 0], section: 4, color: "grey", mark: "W9" },
      { from: ["phase-bar", 1], to: ["group-1", 0], section: 2.5, color: "brown", mark: "W10" },
      { from: ["l2-bus", 1], to: ["group-2", 0], section: 2.5, color: "black", mark: "W11" },
      { from: ["l3-bus", 1], to: ["group-3", 0], section: 2.5, color: "grey", mark: "W12" },
      { from: ["phase-bar", 2], to: ["group-4", 0], section: 2.5, color: "brown", mark: "W13" },
      { from: ["phase-bar", 3], to: ["motor-1", 0], section: 2.5, color: "brown", mark: "W14" },
      { from: ["l2-bus", 2], to: ["motor-1", 1], section: 2.5, color: "black", mark: "W15" },
      { from: ["l3-bus", 2], to: ["motor-1", 2], section: 2.5, color: "grey", mark: "W16" },
      { from: ["phase-bar", 4], to: ["motor-2", 0], section: 2.5, color: "brown", mark: "W17" },
      { from: ["l2-bus", 3], to: ["motor-2", 1], section: 2.5, color: "black", mark: "W18" },
      { from: ["l3-bus", 3], to: ["motor-2", 2], section: 2.5, color: "grey", mark: "W19" },
      { from: ["motor-1", 3], to: ["contactor", 0], section: 2.5, color: "brown", mark: "W20" },
      { from: ["motor-1", 4], to: ["contactor", 1], section: 2.5, color: "black", mark: "W21" },
      { from: ["motor-1", 5], to: ["contactor", 3], section: 2.5, color: "grey", mark: "W22" },
      { from: ["contactor", 5], to: ["motor-term", 0], section: 2.5, color: "brown", mark: "W23" },
      { from: ["contactor", 6], to: ["motor-term", 1], section: 2.5, color: "black", mark: "W24" },
      { from: ["contactor", 7], to: ["motor-term", 2], section: 2.5, color: "grey", mark: "W25" },
    ],
  },
];

function placeRail(items: TemplateItem[], capacity: number, label: string, placed: Map<string, PlacedModule>) {
  const rail = emptyRail();
  rail.label = label;
  for (const item of items) {
    const catalog = CATALOG_BY_ID[item.id];
    if (!catalog) return null;
    const slot = firstFreeSlot(rail, sizeOf(catalog).modules, capacity);
    if (slot < 0) return null;
    const next: PlacedModule = { uid: crypto.randomUUID(), id: item.id, slot, on: false };
    if (item.label) next.label = item.label;
    rail.items.push(next);
    placed.set(item.key, next);
  }
  return rail;
}

function placeBars(items: TemplateBar[], capacity: number, placed: Map<string, PlacedModule>) {
  const strips: Record<"phase" | "neutral", Rail> = {
    phase: { id: "phase", items: [] },
    neutral: { id: "neutral", items: [] },
  };
  const bars: PlacedModule[] = [];
  for (const item of items) {
    const catalog = CATALOG_BY_ID[item.id];
    if (!catalog) return null;
    const strip = strips[item.strip];
    const slot = firstFreeSlot(strip, sizeOf(catalog).modules, capacity);
    if (slot < 0) return null;
    const next: PlacedModule = { uid: crypto.randomUUID(), id: item.id, slot, on: false, strip: item.strip };
    if (item.label) next.label = item.label;
    strip.items.push(next);
    bars.push(next);
    placed.set(item.key, next);
  }
  return bars;
}

export function buildShieldTemplate(id: string): PanelContent | null {
  const template = SHIELD_TEMPLATES.find((item) => item.id === id);
  if (!template) return null;
  const placed = new Map<string, PlacedModule>();
  const rails: Rail[] = [];
  for (const rail of template.rails) {
    const next = placeRail(rail.items, template.capacity, rail.label, placed);
    if (!next) return null;
    rails.push(next);
  }
  const bars = placeBars(template.bars, template.capacity, placed);
  if (!bars) return null;
  const wires: Wire[] = [];
  for (const wire of template.wires) {
    const from = placed.get(wire.from[0]);
    const to = placed.get(wire.to[0]);
    if (!from || !to) return null;
    if (wire.from[1] >= terminalsOf(from.id).length || wire.to[1] >= terminalsOf(to.id).length) return null;
    wires.push({
      id: crypto.randomUUID(),
      from: { uid: from.uid, index: wire.from[1] },
      to: { uid: to.uid, index: wire.to[1] },
      section: wire.section,
      color: wire.color,
      mark: wire.mark,
    });
  }
  return {
    capacity: template.capacity,
    rails,
    wires,
    bars,
    combs: [],
    barLabel: template.barLabel,
    neutralBarLabel: template.neutralBarLabel,
    objectName: template.name,
  };
}
