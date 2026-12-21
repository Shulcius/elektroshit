import { CATALOG_BY_ID, mountOf, roleOfPlaced, type PlacedModule, type Rail, type TerminalRole } from "@/lib/catalog";
import type { Comb } from "@/lib/combs";
import { roleFromLabel, terminalsOf } from "@/lib/terminals";
import type { Wire, WireEnd } from "@/lib/wires";

export type CircuitGraph = {
  placed: Map<string, PlacedModule>;
  links: Map<string, Set<string>>;
  moduleLinks: Map<string, Set<string>>;
  wireNodes: Map<string, [string, string]>;
  combNodes: Map<string, string[]>;
};

export type GroupLine = {
  id: string;
  title: string;
  rated: number | null;
  marks: string[];
  sections: number[];
  path: string[];
};

function placedMap(rails: Rail[], bars: PlacedModule[]) {
  const placed = new Map<string, PlacedModule>();
  for (const item of [...rails.flatMap((rail) => rail.items), ...bars]) placed.set(item.uid, item);
  return placed;
}

export function isBondedModule(id: string) {
  const item = CATALOG_BY_ID[id];
  if (!item) return false;
  return item.category === "terminals" || mountOf(item) === "bar";
}

export function nodeKey(placed: PlacedModule, index: number) {
  return isBondedModule(placed.id) ? placed.uid : `${placed.uid}:${index}`;
}

export function roleOfTerminal(placed: PlacedModule, index: number): TerminalRole {
  const moduleRole = roleOfPlaced(placed);
  if (moduleRole !== "free") return moduleRole;
  const terminal = terminalsOf(placed.id)[index];
  return terminal ? roleFromLabel(terminal.label) : "free";
}

function addLink(links: Map<string, Set<string>>, a: string, b: string) {
  if (a === b) return;
  const left = links.get(a) ?? new Set<string>();
  const right = links.get(b) ?? new Set<string>();
  left.add(b);
  right.add(a);
  links.set(a, left);
  links.set(b, right);
}

function polePairs(id: string) {
  const terminals = terminalsOf(id);
  const pairs: Array<[number, number]> = [];
  const used = new Set<number>();
  const side = (index: number) => (terminals[index].y < 0.5 ? "top" : "bottom");
  const label = (index: number) => terminals[index].label.trim().toLocaleUpperCase("ru");

  const top = terminals.map((_, index) => index).filter((index) => side(index) === "top");
  const bottom = terminals.map((_, index) => index).filter((index) => side(index) === "bottom");
  if (top.length === 1 && bottom.length === 1 && (label(top[0]) === "ВЕРХ" || label(bottom[0]) === "НИЗ" || label(top[0]) === label(bottom[0]))) {
    pairs.push([top[0], bottom[0]]);
    used.add(top[0]);
    used.add(bottom[0]);
  }

  for (const index of terminals.keys()) {
    if (used.has(index)) continue;
    const match = terminals
      .map((_, other) => other)
      .filter((other) => other !== index && !used.has(other) && side(other) !== side(index) && label(other) === label(index));
    if (match.length !== 1) continue;
    pairs.push([index, match[0]]);
    used.add(index);
    used.add(match[0]);
  }

  for (const index of top) {
    if (used.has(index)) continue;
    const number = Number(label(index));
    if (!Number.isInteger(number)) continue;
    const match = bottom.find((other) => !used.has(other) && label(other) === String(number + 1));
    if (match == null) continue;
    pairs.push([index, match]);
    used.add(index);
    used.add(match);
  }

  const a1 = terminals.findIndex((_, index) => label(index) === "A1");
  const a2 = terminals.findIndex((_, index) => label(index) === "A2");
  if (a1 >= 0 && a2 >= 0) pairs.push([a1, a2]);
  return pairs;
}

function endNode(placed: Map<string, PlacedModule>, end: WireEnd) {
  const item = placed.get(end.uid);
  if (!item) return null;
  if (end.index < 0 || end.index >= terminalsOf(item.id).length) return null;
  return nodeKey(item, end.index);
}

export function buildCircuit(rails: Rail[], bars: PlacedModule[], wires: Wire[], combs: Comb[]): CircuitGraph {
  const placed = placedMap(rails, bars);
  const links = new Map<string, Set<string>>();
  const moduleLinks = new Map<string, Set<string>>();
  const wireNodes = new Map<string, [string, string]>();
  const combNodes = new Map<string, string[]>();

  const linkModules = (a: string, b: string) => {
    if (a === b) return;
    addLink(moduleLinks, a, b);
  };

  for (const item of placed.values()) {
    if (isBondedModule(item.id)) continue;
    for (const [left, right] of polePairs(item.id)) {
      addLink(links, `${item.uid}:${left}`, `${item.uid}:${right}`);
    }
  }

  for (const wire of wires) {
    const from = endNode(placed, wire.from);
    const to = endNode(placed, wire.to);
    if (!from || !to) continue;
    wireNodes.set(wire.id, [from, to]);
    addLink(links, from, to);
    linkModules(wire.from.uid, wire.to.uid);
  }
  for (const comb of combs) {
    const nodes = comb.ends.flatMap((end) => {
      const node = endNode(placed, end);
      return node ? [node] : [];
    });
    if (nodes.length < 2) continue;
    combNodes.set(comb.id, nodes);
    for (let index = 1; index < nodes.length; index += 1) {
      addLink(links, nodes[index - 1], nodes[index]);
      linkModules(comb.ends[index - 1].uid, comb.ends[index].uid);
    }
  }
  return { placed, links, moduleLinks, wireNodes, combNodes };
}

function walk(start: string[], links: Map<string, Set<string>>) {
  const seen = new Set<string>();
  const queue = [...start];
  while (queue.length > 0) {
    const node = queue.shift();
    if (!node || seen.has(node)) continue;
    seen.add(node);
    for (const next of links.get(node) ?? []) {
      if (!seen.has(next)) queue.push(next);
    }
  }
  return seen;
}

export function circuitFrom(graph: CircuitGraph, uids: string[]) {
  const starts: string[] = [];
  for (const uid of uids) {
    const item = graph.placed.get(uid);
    if (!item) continue;
    const count = terminalsOf(item.id).length;
    if (isBondedModule(item.id)) starts.push(item.uid);
    else for (let index = 0; index < count; index += 1) starts.push(`${item.uid}:${index}`);
  }
  const nodes = walk(starts, graph.links);
  const modules = new Set<string>();
  for (const item of graph.placed.values()) {
    const count = Math.max(terminalsOf(item.id).length, 1);
    const keys = isBondedModule(item.id) ? [item.uid] : Array.from({ length: count }, (_, index) => `${item.uid}:${index}`);
    if (keys.some((key) => nodes.has(key)) || uids.includes(item.uid)) modules.add(item.uid);
  }
  const wires = new Set<string>();
  for (const [id, ends] of graph.wireNodes) {
    if (nodes.has(ends[0]) || nodes.has(ends[1])) wires.add(id);
  }
  const combs = new Set<string>();
  for (const [id, ends] of graph.combNodes) {
    if (ends.some((node) => nodes.has(node))) combs.add(id);
  }
  return { modules, wires, combs };
}

export function moduleTitle(placed: PlacedModule) {
  const item = CATALOG_BY_ID[placed.id];
  const title = item ? `${item.brand} ${item.name}` : "Модуль";
  return placed.label?.trim() ? `${title} «${placed.label.trim()}»` : title;
}

function isSupply(placed: PlacedModule) {
  if (placed.id === "ce301") return true;
  const label = (placed.label ?? "").toLocaleLowerCase("ru");
  return label.includes("ввод") || label.includes("счётчик") || label.includes("счетчик");
}

function distances(graph: CircuitGraph, from: string) {
  const dist = new Map<string, number>([[from, 0]]);
  const queue = [from];
  while (queue.length > 0) {
    const node = queue.shift();
    if (!node) break;
    const nextDist = (dist.get(node) ?? 0) + 1;
    for (const next of graph.moduleLinks.get(node) ?? []) {
      if (dist.has(next)) continue;
      dist.set(next, nextDist);
      queue.push(next);
    }
  }
  return dist;
}

function supplyPath(graph: CircuitGraph, uid: string) {
  const fromStart = distances(graph, uid);
  const supplies = [...graph.placed.values()].filter((item) => isSupply(item) && fromStart.has(item.uid));
  const meter = supplies.find((item) => item.id === "ce301");
  const supply = meter ?? supplies.sort((a, b) => (fromStart.get(b.uid) ?? 0) - (fromStart.get(a.uid) ?? 0))[0];
  if (supply) {
    const fromSupply = distances(graph, supply.uid);
    const span = fromStart.get(supply.uid) ?? 0;
    const ids = [...fromStart.keys()]
      .filter((id) => (fromStart.get(id) ?? 0) + (fromSupply.get(id) ?? Number.POSITIVE_INFINITY) === span)
      .sort((a, b) => (fromStart.get(a) ?? 0) - (fromStart.get(b) ?? 0) || moduleTitle(graph.placed.get(a)!).localeCompare(moduleTitle(graph.placed.get(b)!), "ru"));
    return ids.flatMap((id) => {
      const item = graph.placed.get(id);
      return item ? [moduleTitle(item)] : [];
    });
  }
  const near = [uid, ...(graph.moduleLinks.get(uid) ?? [])];
  return near.flatMap((id) => {
    const item = graph.placed.get(id);
    return item ? [moduleTitle(item)] : [];
  });
}

export function groupLines(rails: Rail[], bars: PlacedModule[], wires: Wire[], combs: Comb[], rated: (placed: PlacedModule) => number | null): GroupLine[] {
  const graph = buildCircuit(rails, bars, wires, combs);
  const lines: GroupLine[] = [];
  for (const item of graph.placed.values()) {
    const catalog = CATALOG_BY_ID[item.id];
    if (!catalog) continue;
    if (catalog.category !== "breakers" && catalog.category !== "rcd") continue;
    const linked = wires.filter((wire) => wire.from.uid === item.uid || wire.to.uid === item.uid);
    const linkedCombs = combs.filter((comb) => comb.ends.some((end) => end.uid === item.uid));
    if (!item.label && linked.length === 0 && linkedCombs.length === 0) continue;
    lines.push({
      id: item.uid,
      title: moduleTitle(item),
      rated: rated(item),
      marks: [
        ...linked.map((wire) => wire.mark?.trim() || "без марки"),
        ...linkedCombs.map((comb) => comb.mark?.trim() || "без марки"),
      ],
      sections: [...new Set([...linked.map((wire) => wire.section), ...linkedCombs.map((comb) => comb.section)])],
      path: supplyPath(graph, item.uid),
    });
  }
  return lines;
}
