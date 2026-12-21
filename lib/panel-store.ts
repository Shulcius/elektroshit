import { CATALOG_BY_ID, emptyRail, mountOf, ratedModule, sizeOf, type PlacedModule, type Rail } from "@/lib/catalog";
import { sanitizeCombs, type Comb } from "@/lib/combs";
import { terminalsOf } from "@/lib/terminals";
import {
  WIRE_COLORS,
  WIRE_SECTIONS,
  isLegacyBusUid,
  isValidWireEnd,
  nextWireMark,
  type LegacyWireEnd,
  type Wire,
  type WireEnd,
} from "@/lib/wires";

const LEGACY_KEY = "elektroshit-panel-v1";
const PROJECTS_KEY = "elektroshit-projects-v1";
export const MIN_CAPACITY = 5;
export const MAX_CAPACITY = 24;
export const MAX_RAILS = 6;
export const MIN_RAILS = 1;
const HISTORY_LIMIT = 80;
const LABEL_LIMIT = 48;

export function clampCapacity(value: number) {
  if (!Number.isFinite(value)) return 18;
  return Math.min(MAX_CAPACITY, Math.max(MIN_CAPACITY, Math.round(value)));
}

export type PanelContent = {
  capacity: number;
  rails: Rail[];
  wires: Wire[];
  combs: Comb[];
  bars: PlacedModule[];
  barLabel?: string;
  neutralBarLabel?: string;
  objectName?: string;
  address?: string;
  assembledBy?: string;
  lengthReserve?: number;
};

export type PanelHistory = {
  past: PanelContent[];
  future: PanelContent[];
};

export type ProjectInfo = {
  id: string;
  name: string;
};

export type PanelSnapshot = PanelContent & {
  ready: boolean;
  canUndo: boolean;
  canRedo: boolean;
  projectId: string;
  projectName: string;
  projects: ProjectInfo[];
};

type SavedProject = PanelContent & {
  id: string;
  name: string;
  history?: PanelHistory;
};

type ProjectsFile = {
  version: 1;
  currentId: string;
  projects: SavedProject[];
};

type HistoryState = {
  past: PanelContent[];
  future: PanelContent[];
  coalesce: string | null;
};

const SERVER_SNAPSHOT: PanelSnapshot = {
  capacity: 18,
  rails: [],
  wires: [],
  combs: [],
  bars: [],
  ready: false,
  canUndo: false,
  canRedo: false,
  projectId: "",
  projectName: "Щит",
  projects: [],
};

let snapshot: PanelSnapshot = SERVER_SNAPSHOT;
let projects: SavedProject[] = [];
const listeners = new Set<() => void>();
const historyByProject = new Map<string, HistoryState>();

function emit() {
  listeners.forEach((listener) => listener());
}

function cloneContent(content: PanelContent): PanelContent {
  return structuredClone({
    capacity: content.capacity,
    rails: content.rails,
    wires: content.wires,
    combs: content.combs,
    bars: content.bars,
    barLabel: content.barLabel,
    neutralBarLabel: content.neutralBarLabel,
    objectName: content.objectName,
    address: content.address,
    assembledBy: content.assembledBy,
    lengthReserve: content.lengthReserve,
  });
}

function contentOf(source: PanelContent): PanelContent {
  return {
    capacity: source.capacity,
    rails: source.rails,
    wires: source.wires,
    combs: source.combs,
    bars: source.bars,
    barLabel: source.barLabel,
    neutralBarLabel: source.neutralBarLabel,
    objectName: source.objectName,
    address: source.address,
    assembledBy: source.assembledBy,
    lengthReserve: source.lengthReserve,
  };
}

function cleanPassport(value: unknown, trim: boolean) {
  if (typeof value !== "string") return undefined;
  const sliced = value.slice(0, 80);
  const text = trim ? sliced.replace(/\s+/g, " ").trim() : sliced;
  return text.trim() ? text : undefined;
}

function clampReserve(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(100, Math.max(0, Math.round(number)));
}

function sanitizeHistory(raw: PanelHistory | undefined): PanelHistory {
  const clean = (entries: PanelContent[] | undefined) =>
    (Array.isArray(entries) ? entries : []).slice(-HISTORY_LIMIT).map((entry) => sanitizePanel(entry, false));
  return { past: clean(raw?.past), future: clean(raw?.future) };
}

function sameContent(a: PanelContent, b: PanelContent) {
  return JSON.stringify(contentOf(a)) === JSON.stringify(contentOf(b));
}

function cleanLabel(value: unknown, trim: boolean) {
  if (typeof value !== "string") return undefined;
  const sliced = value.slice(0, LABEL_LIMIT);
  const text = trim ? sliced.replace(/\s+/g, " ").trim() : sliced;
  return text.trim() ? text : undefined;
}

function sanitizePlaced(item: PlacedModule, capacity: number, trimLabels: boolean, mount: "rail" | "bar"): PlacedModule | null {
  if (!item || !CATALOG_BY_ID[item.id]) return null;
  const catalogItem = CATALOG_BY_ID[item.id];
  if (mountOf(catalogItem) !== mount) return null;
  const slot = Number(item.slot) || 0;
  if (slot < 0 || slot + sizeOf(catalogItem).modules > capacity) return null;
  const next: PlacedModule = {
    uid: item.uid || crypto.randomUUID(),
    id: item.id,
    slot,
    on: Boolean(item.on),
  };
  const label = cleanLabel(item.label, trimLabels);
  if (label) next.label = label;
  if (mount === "bar") next.strip = item.strip === "neutral" ? "neutral" : "phase";
  const amps = Number(item.amps);
  if (ratedModule(catalogItem) && Number.isInteger(amps) && amps >= 1 && amps <= 250) next.amps = amps;
  return next;
}

function migrateEnd(end: LegacyWireEnd | undefined, placedByUid: Map<string, PlacedModule>): WireEnd | null {
  if (!end || typeof end.uid !== "string" || isLegacyBusUid(end.uid)) return null;
  const placed = placedByUid.get(end.uid);
  if (!placed) return null;
  const terminals = terminalsOf(placed.id);
  const index = Number(end.index);
  if (!Number.isInteger(index) || index < 0) return null;
  if (end.side === "top" || end.side === "bottom") {
    const group = terminals
      .map((terminal, terminalIndex) => ({ terminal, terminalIndex }))
      .filter(({ terminal }) => (end.side === "top" ? terminal.y < 0.5 : terminal.y >= 0.5))
      .sort((a, b) => a.terminal.x - b.terminal.x || a.terminal.y - b.terminal.y);
    const picked = group[index] ?? group[group.length - 1];
    if (!picked) return null;
    return { uid: end.uid, index: picked.terminalIndex };
  }
  if (placed.id === "ce301" && index >= terminals.length) {
    if (index === 5) return { uid: end.uid, index: 0 };
    if (index === 4) return { uid: end.uid, index: 1 };
    return null;
  }
  if (index >= terminals.length) return null;
  return { uid: end.uid, index };
}

export function sanitizePanel(
  raw: {
    capacity?: number;
    rails?: Rail[];
    wires?: Array<Omit<Wire, "from" | "to"> & { from?: LegacyWireEnd; to?: LegacyWireEnd }>;
    combs?: unknown;
    bars?: PlacedModule[];
    barLabel?: string;
    neutralBarLabel?: string;
    objectName?: string;
    address?: string;
    assembledBy?: string;
    lengthReserve?: number;
  } | null,
  trimLabels = true,
  assignMarks = true,
): PanelContent {
  const capacity = clampCapacity(raw?.capacity ?? 18);
  const railsSource = Array.isArray(raw?.rails) && raw.rails.length > 0 ? raw.rails : [emptyRail(), emptyRail(), emptyRail()];
  const rails = railsSource.slice(0, MAX_RAILS).map((rail) => {
    const next: Rail = {
      id: rail.id || crypto.randomUUID(),
      items: (rail.items || [])
        .map((item) => sanitizePlaced(item, capacity, trimLabels, "rail"))
        .filter((item): item is PlacedModule => Boolean(item)),
    };
    const label = cleanLabel(rail.label, trimLabels);
    if (label) next.label = label;
    return next;
  });
  const bars = (Array.isArray(raw?.bars) ? raw.bars : [])
    .map((item) => sanitizePlaced(item, capacity, trimLabels, "bar"))
    .filter((item): item is PlacedModule => Boolean(item));
  const placedByUid = new Map<string, PlacedModule>();
  for (const rail of rails) {
    for (const item of rail.items) placedByUid.set(item.uid, item);
  }
  for (const item of bars) placedByUid.set(item.uid, item);
  const known = new Set(placedByUid.keys());
  const terminalCount = (uid: string) => {
    const placed = placedByUid.get(uid);
    return placed ? terminalsOf(placed.id).length : 0;
  };
  const wires = (raw?.wires || []).flatMap((wire) => {
    const sectionOk = WIRE_SECTIONS.includes(wire.section as (typeof WIRE_SECTIONS)[number]);
    const colorOk = WIRE_COLORS.some((color) => color.id === wire.color);
    const from = migrateEnd(wire.from, placedByUid);
    const to = migrateEnd(wire.to, placedByUid);
    if (!sectionOk || !colorOk || !from || !to) return [];
    if (!isValidWireEnd(from, known, terminalCount) || !isValidWireEnd(to, known, terminalCount)) return [];
    const next: Wire = {
      id: wire.id || crypto.randomUUID(),
      from,
      to,
      section: wire.section,
      color: wire.color,
    };
    const mark = cleanLabel(wire.mark, trimLabels);
    if (mark) next.mark = mark;
    if (wire.kind === "jumper") next.kind = "jumper";
    return [next];
  });
  if (assignMarks) {
    for (const wire of wires) {
      if (!wire.mark) wire.mark = nextWireMark(wires);
    }
  }
  const combs = sanitizeCombs(raw?.combs, rails);
  const barLabel = cleanLabel(raw?.barLabel, trimLabels);
  const neutralBarLabel = cleanLabel(raw?.neutralBarLabel, trimLabels);
  const objectName = cleanPassport(raw?.objectName, trimLabels);
  const address = cleanPassport(raw?.address, trimLabels);
  const assembledBy = cleanPassport(raw?.assembledBy, trimLabels);
  const lengthReserve = clampReserve(raw?.lengthReserve);
  return {
    capacity,
    rails,
    wires,
    combs,
    bars,
    ...(barLabel ? { barLabel } : {}),
    ...(neutralBarLabel ? { neutralBarLabel } : {}),
    ...(objectName ? { objectName } : {}),
    ...(address ? { address } : {}),
    ...(assembledBy ? { assembledBy } : {}),
    ...(lengthReserve ? { lengthReserve } : {}),
  };
}

function defaultContent(): PanelContent {
  return sanitizePanel({ capacity: 18, rails: [emptyRail(), emptyRail(), emptyRail()], wires: [], bars: [] });
}

function readLegacy(): PanelContent | null {
  try {
    const raw = JSON.parse(localStorage.getItem(LEGACY_KEY) || "null") as {
      capacity?: number;
      rails?: Rail[];
      wires?: Wire[];
    } | null;
    if (!raw || !Array.isArray(raw.rails) || raw.rails.length === 0) return null;
    return sanitizePanel(raw);
  } catch {
    return null;
  }
}

function readProjectsFile(): ProjectsFile | null {
  try {
    const raw = JSON.parse(localStorage.getItem(PROJECTS_KEY) || "null") as ProjectsFile | null;
    if (!raw || !Array.isArray(raw.projects) || raw.projects.length === 0) return null;
    const projectsList = raw.projects
      .filter((project) => project && typeof project.id === "string")
      .map((project) => ({
        id: project.id,
        name: typeof project.name === "string" && project.name.trim() ? project.name.trim().slice(0, 64) : "Щит",
        ...sanitizePanel(project),
        history: sanitizeHistory(project.history),
      }));
    if (projectsList.length === 0) return null;
    const currentId = projectsList.some((project) => project.id === raw.currentId) ? raw.currentId : projectsList[0].id;
    return { version: 1, currentId, projects: projectsList };
  } catch {
    return null;
  }
}

function projectInfos(): ProjectInfo[] {
  return projects.map((project) => ({ id: project.id, name: project.name }));
}

function historyOf(projectId: string): HistoryState {
  const existing = historyByProject.get(projectId);
  if (existing) return existing;
  const created = { past: [], future: [], coalesce: null };
  historyByProject.set(projectId, created);
  return created;
}

function applyHistoryFlags(next: PanelSnapshot): PanelSnapshot {
  const history = historyOf(next.projectId);
  return {
    ...next,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    projects: projectInfos(),
  };
}

function currentProject(): SavedProject | undefined {
  return projects.find((project) => project.id === snapshot.projectId);
}

function syncCurrentProject() {
  const project = currentProject();
  if (!project) return;
  project.capacity = snapshot.capacity;
  project.rails = snapshot.rails;
  project.wires = snapshot.wires;
  project.combs = snapshot.combs;
  project.bars = snapshot.bars;
  project.barLabel = snapshot.barLabel;
  project.neutralBarLabel = snapshot.neutralBarLabel;
  project.objectName = snapshot.objectName;
  project.address = snapshot.address;
  project.assembledBy = snapshot.assembledBy;
  project.lengthReserve = snapshot.lengthReserve;
  const history = historyOf(project.id);
  project.history = {
    past: history.past.map((entry) => cloneContent(entry)),
    future: history.future.map((entry) => cloneContent(entry)),
  };
}

function persist() {
  if (!snapshot.ready) return;
  syncCurrentProject();
  const file: ProjectsFile = {
    version: 1,
    currentId: snapshot.projectId,
    projects,
  };
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(file));
}

function loadProject(project: SavedProject) {
  const content = cloneContent(project);
  snapshot = applyHistoryFlags({
    ...content,
    barLabel: content.barLabel,
    neutralBarLabel: content.neutralBarLabel,
    ready: true,
    canUndo: false,
    canRedo: false,
    projectId: project.id,
    projectName: project.name,
    projects: projectInfos(),
  });
}

export function subscribePanel(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getPanelSnapshot() {
  return snapshot;
}

export function getServerPanelSnapshot() {
  return SERVER_SNAPSHOT;
}

export function hydratePanel() {
  if (snapshot.ready) return;
  const saved = readProjectsFile();
  if (saved) {
    projects = saved.projects;
  } else {
    const legacy = readLegacy();
    const first: SavedProject = {
      id: crypto.randomUUID(),
      name: "Щит",
      ...(legacy ?? defaultContent()),
    };
    projects = [first];
  }
  for (const project of projects) {
    const history = sanitizeHistory(project.history);
    historyByProject.set(project.id, { past: history.past, future: history.future, coalesce: null });
  }
  const current = projects.find((project) => project.id === (saved?.currentId ?? projects[0].id)) ?? projects[0];
  loadProject(current);
  persist();
  emit();
}

type UpdateOptions = {
  record?: boolean;
  coalesce?: string;
};

export function updatePanel(updater: (current: PanelSnapshot) => PanelSnapshot, options: UpdateOptions = {}) {
  const record = options.record !== false;
  const before = cloneContent(snapshot);
  const updated = updater(snapshot);
  const content = sanitizePanel(
    {
      capacity: updated.capacity,
      rails: updated.rails,
      wires: updated.wires,
      combs: updated.combs,
      bars: updated.bars,
      barLabel: updated.barLabel,
      neutralBarLabel: updated.neutralBarLabel,
      objectName: updated.objectName,
      address: updated.address,
      assembledBy: updated.assembledBy,
      lengthReserve: updated.lengthReserve,
    },
    false,
    false,
  );
  snapshot = applyHistoryFlags({
    ...snapshot,
    ...updated,
    ...content,
    barLabel: content.barLabel,
    neutralBarLabel: content.neutralBarLabel,
    objectName: content.objectName,
    address: content.address,
    assembledBy: content.assembledBy,
    lengthReserve: content.lengthReserve,
    ready: snapshot.ready,
    projectId: snapshot.projectId,
    projectName: snapshot.projectName,
  });
  if (record && snapshot.ready && !sameContent(before, snapshot)) {
    const history = historyOf(snapshot.projectId);
    const coalesce = options.coalesce ?? null;
    if (!(coalesce && history.coalesce === coalesce && history.past.length > 0)) {
      history.past.push(before);
      if (history.past.length > HISTORY_LIMIT) history.past.shift();
    }
    history.future = [];
    history.coalesce = coalesce;
    snapshot = applyHistoryFlags(snapshot);
  }
  persist();
  emit();
}

export function undoPanel() {
  if (!snapshot.ready) return;
  const history = historyOf(snapshot.projectId);
  const previous = history.past.pop();
  if (!previous) return;
  history.future.push(cloneContent(snapshot));
  history.coalesce = null;
  const restored = cloneContent(previous);
  snapshot = applyHistoryFlags({
    ...snapshot,
    ...restored,
    barLabel: restored.barLabel,
    neutralBarLabel: restored.neutralBarLabel,
  });
  persist();
  emit();
}

export function redoPanel() {
  if (!snapshot.ready) return;
  const history = historyOf(snapshot.projectId);
  const next = history.future.pop();
  if (!next) return;
  history.past.push(cloneContent(snapshot));
  history.coalesce = null;
  const restored = cloneContent(next);
  snapshot = applyHistoryFlags({
    ...snapshot,
    ...restored,
    barLabel: restored.barLabel,
    neutralBarLabel: restored.neutralBarLabel,
  });
  persist();
  emit();
}

export function exportProjectFile() {
  if (!snapshot.ready) return null;
  syncCurrentProject();
  const project = currentProject();
  if (!project) return null;
  return {
    format: "elektroshit-project",
    version: 1,
    name: project.name,
    ...cloneContent(project),
  };
}

export function exportArchive() {
  if (!snapshot.ready) return null;
  syncCurrentProject();
  return {
    format: "elektroshit-archive",
    version: 1,
    projects: projects.map((project) => ({
      name: project.name,
      ...cloneContent(project),
    })),
  };
}

export function projectContent(id: string) {
  const project = projects.find((entry) => entry.id === id);
  return project ? cloneContent(project) : null;
}

export function importArchive(raw: unknown) {
  if (!snapshot.ready || !raw || typeof raw !== "object") return false;
  const data = raw as { format?: string; projects?: Array<{ name?: string } & Parameters<typeof sanitizePanel>[0]> };
  if (data.format !== "elektroshit-archive" || !Array.isArray(data.projects) || data.projects.length === 0) return false;
  syncCurrentProject();
  const imported = data.projects
    .filter((project) => Array.isArray(project.rails))
    .map((project) => ({
      id: crypto.randomUUID(),
      name: typeof project.name === "string" && project.name.trim() ? project.name.trim().slice(0, 64) : "Щит из архива",
      ...sanitizePanel(project),
    }));
  if (imported.length === 0) return false;
  projects = [...projects, ...imported];
  loadProject(imported[0]);
  persist();
  emit();
  return true;
}

export function importProjectFile(raw: unknown) {
  if (!snapshot.ready || !raw || typeof raw !== "object") return false;
  const data = raw as { format?: string; name?: string } & Parameters<typeof sanitizePanel>[0];
  if (data.format && data.format !== "elektroshit-project") return false;
  if (!Array.isArray(data.rails)) return false;
  syncCurrentProject();
  const name = typeof data.name === "string" && data.name.trim() ? data.name.trim().slice(0, 64) : "Щит из файла";
  const project: SavedProject = {
    id: crypto.randomUUID(),
    name,
    ...sanitizePanel(data),
  };
  projects = [...projects, project];
  loadProject(project);
  persist();
  emit();
  return true;
}

function uniqueProjectName(base: string) {
  const root = base.trim().slice(0, 64) || "Щит";
  const names = new Set(projects.map((project) => project.name));
  if (!names.has(root)) return root;
  let index = 2;
  while (names.has(`${root} ${index}`.slice(0, 64))) index += 1;
  return `${root} ${index}`.slice(0, 64);
}

export function createProject(name?: string) {
  if (!snapshot.ready) return;
  syncCurrentProject();
  const project: SavedProject = {
    id: crypto.randomUUID(),
    name: uniqueProjectName(name || `Щит ${projects.length + 1}`),
    ...defaultContent(),
  };
  projects = [...projects, project];
  loadProject(project);
  persist();
  emit();
}

export function createProjectFromContent(name: string, content: PanelContent) {
  if (!snapshot.ready) return false;
  syncCurrentProject();
  const project: SavedProject = {
    id: crypto.randomUUID(),
    name: uniqueProjectName(name),
    ...sanitizePanel(content),
  };
  projects = [...projects, project];
  loadProject(project);
  persist();
  emit();
  return true;
}

export function openProject(id: string) {
  if (!snapshot.ready || id === snapshot.projectId) return;
  syncCurrentProject();
  const project = projects.find((entry) => entry.id === id);
  if (!project) return;
  loadProject(project);
  persist();
  emit();
}

export function duplicateProject(id: string) {
  if (!snapshot.ready) return;
  syncCurrentProject();
  const source = projects.find((entry) => entry.id === id);
  if (!source) return;
  const history = historyOf(source.id);
  const copy: SavedProject = {
    id: crypto.randomUUID(),
    name: `${source.name} копия`.slice(0, 64),
    ...cloneContent(source),
    history: {
      past: history.past.map((entry) => cloneContent(entry)),
      future: history.future.map((entry) => cloneContent(entry)),
    },
  };
  projects = [...projects, copy];
  historyByProject.set(copy.id, {
    past: copy.history?.past.map((entry) => cloneContent(entry)) ?? [],
    future: copy.history?.future.map((entry) => cloneContent(entry)) ?? [],
    coalesce: null,
  });
  loadProject(copy);
  persist();
  emit();
}

export function renameProject(id: string, name: string) {
  if (!snapshot.ready) return;
  const project = projects.find((entry) => entry.id === id);
  if (!project) return;
  const next = name.trim().slice(0, 64);
  if (!next) return;
  project.name = next;
  if (snapshot.projectId === id) snapshot = { ...snapshot, projectName: next, projects: projectInfos() };
  else snapshot = { ...snapshot, projects: projectInfos() };
  persist();
  emit();
}

export function deleteProject(id: string) {
  if (!snapshot.ready) return;
  if (projects.length <= 1) {
    const only = projects[0];
    const reset: SavedProject = { id: only.id, name: only.name, ...defaultContent() };
    projects = [reset];
    historyByProject.delete(only.id);
    loadProject(reset);
    persist();
    emit();
    return;
  }
  syncCurrentProject();
  projects = projects.filter((project) => project.id !== id);
  historyByProject.delete(id);
  if (snapshot.projectId === id) loadProject(projects[0]);
  else snapshot = { ...snapshot, projects: projectInfos() };
  persist();
  emit();
}
