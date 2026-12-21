import { CATALOG_BY_ID, sizeOf, type Rail } from "@/lib/catalog";
import { terminalsOf } from "@/lib/terminals";
import { WIRE_COLORS, WIRE_SECTIONS, type WireEnd } from "@/lib/wires";

export type Comb = {
  id: string;
  railId: string;
  ends: WireEnd[];
  section: number;
  color: string;
  mark?: string;
};

export function combPoleTerminals(id: string) {
  return terminalsOf(id)
    .map((terminal, index) => ({ terminal, index }))
    .filter(({ terminal }) => terminal.y < 0.5 && terminal.label.trim().toLocaleUpperCase("ru") !== "N")
    .sort((a, b) => a.terminal.x - b.terminal.x || a.index - b.index)
    .map(({ index }) => index);
}

export function combTerminalIndex(id: string) {
  return combPoleTerminals(id)[0] ?? null;
}

function neighboringBreakers(rail: Rail, uids: string[]) {
  if (uids.length < 2) return null;
  const picked = rail.items.filter((item) => uids.includes(item.uid)).sort((a, b) => a.slot - b.slot);
  if (picked.length !== uids.length) return null;
  for (let index = 0; index < picked.length; index += 1) {
    const item = picked[index];
    const catalog = CATALOG_BY_ID[item.id];
    if (!catalog || catalog.category !== "breakers") return null;
    if (combPoleTerminals(item.id).length === 0) return null;
    if (index > 0) {
      const previous = picked[index - 1];
      const previousCatalog = CATALOG_BY_ID[previous.id];
      if (!previousCatalog) return null;
      if (item.slot !== previous.slot + sizeOf(previousCatalog).modules) return null;
    }
  }
  return picked;
}

export function combPolesFor(rail: Rail, uids: string[]) {
  const picked = neighboringBreakers(rail, uids);
  if (!picked) return null;
  const poleCount = combPoleTerminals(picked[0].id).length;
  if (picked.some((item) => combPoleTerminals(item.id).length !== poleCount)) return null;
  return Array.from({ length: poleCount }, (_, pole) =>
    picked.map((item) => ({ uid: item.uid, index: combPoleTerminals(item.id)[pole] })),
  );
}

export function combEndsFor(rail: Rail, uids: string[]) {
  return combPolesFor(rail, uids)?.[0] ?? null;
}

export function combPoleOf(id: string, index: number) {
  const pole = combPoleTerminals(id).indexOf(index);
  return pole < 0 ? 0 : pole;
}

function storedEndsValid(rail: Rail, ends: WireEnd[]) {
  const uids = ends.map((end) => end.uid);
  if (new Set(uids).size !== uids.length) return false;
  const picked = neighboringBreakers(rail, uids);
  if (!picked || picked.length !== ends.length) return false;
  const ordered = picked.map((item) => ends.find((end) => end.uid === item.uid));
  if (ordered.some((end) => !end)) return false;
  const poles = ordered.map((end, index) => combPoleTerminals(picked[index].id).indexOf(end!.index));
  return poles.every((pole) => pole >= 0 && pole === poles[0]);
}

export function sameCombEnds(a: WireEnd[], b: WireEnd[]) {
  if (a.length !== b.length) return false;
  return a.every((end, index) => end.uid === b[index]?.uid && end.index === b[index]?.index);
}

function cleanMark(value: unknown) {
  if (typeof value !== "string") return undefined;
  const text = value.slice(0, 48).replace(/\s+/g, " ").trim();
  return text || undefined;
}

export function sanitizeCombs(raw: unknown, rails: Rail[]) {
  const source = Array.isArray(raw) ? raw : [];
  const combs: Comb[] = [];
  for (const entry of source) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Partial<Comb>;
    const sectionOk = WIRE_SECTIONS.includes(item.section as (typeof WIRE_SECTIONS)[number]);
    const colorOk = WIRE_COLORS.some((color) => color.id === item.color);
    if (!sectionOk || !colorOk || !Array.isArray(item.ends)) continue;
    const stored = item.ends.flatMap((end) =>
      end && typeof end.uid === "string" && Number.isInteger(end.index) ? [{ uid: end.uid, index: end.index }] : [],
    );
    const uids = stored.map((end) => end.uid);
    const rail = rails.find((entryRail) => uids.every((uid) => entryRail.items.some((placed) => placed.uid === uid)));
    if (!rail || !storedEndsValid(rail, stored)) continue;
    const ends = rail.items
      .filter((placed) => uids.includes(placed.uid))
      .sort((a, b) => a.slot - b.slot)
      .map((placed) => stored.find((end) => end.uid === placed.uid)!);
    if (combs.some((comb) => sameCombEnds(comb.ends, ends))) continue;
    const next: Comb = {
      id: typeof item.id === "string" && item.id ? item.id : crypto.randomUUID(),
      railId: rail.id,
      ends,
      section: item.section as number,
      color: item.color as string,
    };
    const mark = cleanMark(item.mark);
    if (mark) next.mark = mark;
    combs.push(next);
  }
  return combs;
}

export function nextCombMark(items: Array<{ mark?: string }>) {
  let max = 0;
  for (const item of items) {
    const match = /^C(\d+)$/.exec(item.mark ?? "");
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `C${max + 1}`;
}

export function combPath(points: Array<{ x: number; y: number }>, lift = 12) {
  if (points.length === 0) return "";
  const y = Math.min(...points.map((point) => point.y)) - lift;
  const parts = [`M ${points[0].x} ${y}`];
  for (const point of points) {
    const tooth = Math.max(y, point.y - 8);
    parts.push(`L ${point.x} ${y}`, `L ${point.x} ${tooth}`, `L ${point.x} ${y}`);
  }
  parts.push(`L ${points[points.length - 1].x} ${y}`);
  return parts.join(" ");
}

export function combLengthMeters(points: Array<{ x: number; y: number }>, pitch: number, moduleMm = 18, lift = 12) {
  if (points.length < 2) return 0;
  let px = Math.abs(points[points.length - 1].x - points[0].x);
  const barY = Math.min(...points.map((point) => point.y)) - lift;
  for (const point of points) px += Math.abs(point.y - barY);
  const routeMeters = (px * moduleMm) / Math.max(pitch, 1) / 1000;
  return Math.round((routeMeters + 0.04 * points.length) * 100) / 100;
}
