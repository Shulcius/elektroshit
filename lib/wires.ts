export type WireSide = "top" | "bottom";

export type WireEnd = {
  uid: string;
  index: number;
};

export type LegacyWireEnd = WireEnd & {
  side?: WireSide;
};

export type WireKind = "wire" | "jumper";

export type Wire = {
  id: string;
  from: WireEnd;
  to: WireEnd;
  section: number;
  color: string;
  mark?: string;
  kind?: WireKind;
};

export type WireColor = {
  id: string;
  name: string;
  stroke: string;
  stripe?: string;
};

export const WIRE_SECTIONS = [0.75, 1.5, 2.5, 4, 6, 10, 16, 25] as const;

export const WIRE_COLORS: WireColor[] = [
  { id: "brown", name: "Фаза, коричневый", stroke: "#8a4b24" },
  { id: "black", name: "Фаза, чёрный", stroke: "#1c1c1c" },
  { id: "grey", name: "Фаза, серый", stroke: "#6d7278" },
  { id: "blue", name: "Нейтраль, синий", stroke: "#1f5fbf" },
  { id: "pe", name: "PE, жёлто-зелёный", stroke: "#f0d24a", stripe: "#2f9e44" },
  { id: "red", name: "Красный", stroke: "#c4332a" },
  { id: "white", name: "Белый", stroke: "#f4f1ea" },
];

export function isLegacyBusUid(uid: string | undefined) {
  return uid === "bus-n" || uid === "bus-pe";
}

export function terminalId(end: WireEnd) {
  return `${end.uid}:${end.index}`;
}

export function sameEnd(a: WireEnd, b: WireEnd) {
  return a.uid === b.uid && a.index === b.index;
}

export function wireTouches(wire: Wire, uid: string) {
  return wire.from.uid === uid || wire.to.uid === uid;
}

export function isValidWireEnd(end: WireEnd | undefined, moduleUids: Set<string>, terminalCount: (uid: string) => number) {
  if (!end || typeof end.uid !== "string" || !Number.isInteger(end.index) || end.index < 0) return false;
  if (!moduleUids.has(end.uid)) return false;
  return end.index < terminalCount(end.uid);
}

export function strokeWidth(section: number) {
  if (section <= 0.75) return 2.5;
  if (section <= 1.5) return 3.5;
  if (section <= 2.5) return 4.5;
  if (section <= 4) return 5.5;
  if (section <= 6) return 7;
  if (section <= 10) return 9;
  if (section <= 16) return 11;
  return 13;
}

export function colorOf(id: string) {
  return WIRE_COLORS.find((color) => color.id === id) ?? WIRE_COLORS[0];
}

const ROUTE_PITCH = 46;

function gutterY(point: { y: number; side: WireSide }, lane: number, pitch: number) {
  const scale = Math.max(pitch, 1) / ROUTE_PITCH;
  const shift = (lane % 4) * 5 * scale;
  const gap = 22 * scale;
  return point.side === "top" ? point.y - gap - shift : point.y + gap + shift;
}

export function wireRoutePoints(
  from: { x: number; y: number; side: WireSide },
  to: { x: number; y: number; side: WireSide },
  lane: number,
  pitch = ROUTE_PITCH,
) {
  const fromGutter = gutterY(from, lane, pitch);
  const toGutter = gutterY(to, lane, pitch);
  if (from.side === to.side) {
    const y = from.side === "top" ? Math.min(fromGutter, toGutter) : Math.max(fromGutter, toGutter);
    return [
      { x: from.x, y: from.y },
      { x: from.x, y },
      { x: to.x, y },
      { x: to.x, y: to.y },
    ];
  }
  const midX = (from.x + to.x) / 2 + ((lane % 3) - 1) * 8 * (Math.max(pitch, 1) / ROUTE_PITCH);
  return [
    { x: from.x, y: from.y },
    { x: from.x, y: fromGutter },
    { x: midX, y: fromGutter },
    { x: midX, y: toGutter },
    { x: to.x, y: toGutter },
    { x: to.x, y: to.y },
  ];
}

export function routeWire(
  from: { x: number; y: number; side: WireSide },
  to: { x: number; y: number; side: WireSide },
  lane: number,
  pitch = ROUTE_PITCH,
) {
  return wireRoutePoints(from, to, lane, pitch)
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
}

export function wireLengthMeters(
  from: { x: number; y: number; side: WireSide },
  to: { x: number; y: number; side: WireSide },
  lane: number,
  pitch: number,
  moduleMm = 18,
) {
  const points = wireRoutePoints(from, to, lane, pitch);
  let px = 0;
  for (let index = 1; index < points.length; index += 1) {
    px += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
  }
  const routeMeters = (px * moduleMm) / Math.max(pitch, 1) / 1000;
  return Math.round((routeMeters + 0.1) * 100) / 100;
}

export function formatMeters(value: number) {
  return `${value.toFixed(2).replace(".", ",")} м`;
}

export function nextWireMark(wires: Array<{ mark?: string }>) {
  let max = 0;
  for (const wire of wires) {
    const match = /^W(\d+)$/.exec(wire.mark ?? "");
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `W${max + 1}`;
}

export function jumperLengthMeters(
  from: { x: number; y: number },
  to: { x: number; y: number },
  pitch: number,
  moduleMm = 18,
) {
  const px = Math.hypot(to.x - from.x, to.y - from.y);
  const routeMeters = (px * moduleMm) / Math.max(pitch, 1) / 1000;
  return Math.round((routeMeters + 0.05) * 100) / 100;
}

export function jumperPath(from: { x: number; y: number }, to: { x: number; y: number }) {
  return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
}
