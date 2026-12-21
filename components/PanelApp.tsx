"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  CATALOG,
  CATALOG_BY_ID,
  CATEGORIES,
  categoriesOf,
  stripOf,
  MODULE_PX,
  canPlace,
  emptyRail,
  firstFreeSlot,
  isSwitchable,
  moduleSrc,
  mountOf,
  occupiedModules,
  pitchForWidth,
  railHeightForPitch,
  ratedModule,
  sizeOf,
  type CategoryId,
  type ModuleItem,
  type PlacedModule,
  type Rail,
} from "@/lib/catalog";
import { buildCircuit, circuitFrom, groupLines } from "@/lib/circuit";
import {
  getPanelSnapshot,
  getServerPanelSnapshot,
  hydratePanel,
  subscribePanel,
  updatePanel,
  undoPanel,
  redoPanel,
  createProject,
  createProjectFromContent,
  openProject,
  renameProject,
  deleteProject,
  duplicateProject,
  exportProjectFile,
  exportArchive,
  importArchive,
  importProjectFile,
  projectContent,
  clampCapacity,
  MIN_CAPACITY,
  MAX_CAPACITY,
  MIN_RAILS,
  MAX_RAILS,
} from "@/lib/panel-store";
import {
  WIRE_COLORS,
  WIRE_SECTIONS,
  colorOf,
  formatMeters,
  jumperLengthMeters,
  jumperPath,
  nextWireMark,
  routeWire,
  sameEnd,
  strokeWidth,
  terminalId,
  wireLengthMeters,
  wireRoutePoints,
  type Wire,
  type WireEnd,
  type WireSide,
} from "@/lib/wires";
import { areNeighborTerminals, routeSide, terminalsOf } from "@/lib/terminals";
import { SHIELD_TEMPLATES, buildShieldTemplate } from "@/lib/templates";
import { combLengthMeters, combPath, combPoleOf, combPolesFor, nextCombMark, sameCombEnds, type Comb } from "@/lib/combs";
import {
  deleteUserTemplate,
  freshContent,
  renameUserTemplate,
  saveUserTemplate,
  serverUserTemplates,
  subscribeUserTemplates,
  userTemplatesSnapshot,
} from "@/lib/user-templates";
import { Icon } from "@/components/icons";
import { buildSpecification, describeEnd, specificationCsv } from "@/lib/spec";
import { downloadSchemeImage } from "@/lib/scheme-image";
import { checkScheme, ratedAmps, sectionAmps } from "@/lib/checks";

const MODULE_MM = 18;
const WIRE_PICK_PX = 14;
const EMPTY_CATALOG_LIST: string[] = [];
const CATALOG_LIST_EVENT = "elektroshit-catalog-lists";
const catalogListCache = {
  favs: { raw: "", ids: EMPTY_CATALOG_LIST },
  recent: { raw: "", ids: EMPTY_CATALOG_LIST },
};

function parseCatalogIds(raw: string) {
  try {
    const saved = JSON.parse(raw) as unknown;
    if (!Array.isArray(saved)) return EMPTY_CATALOG_LIST;
    return saved.filter((id): id is string => typeof id === "string" && Boolean(CATALOG_BY_ID[id]));
  } catch {
    return EMPTY_CATALOG_LIST;
  }
}

function catalogListSnapshot(key: "elektroshit-favs" | "elektroshit-recent", slot: "favs" | "recent") {
  const raw = localStorage.getItem(key) || "[]";
  const cache = catalogListCache[slot];
  if (cache.raw !== raw) {
    cache.raw = raw;
    cache.ids = parseCatalogIds(raw);
  }
  return cache.ids;
}

function getFavoriteSnapshot() {
  return catalogListSnapshot("elektroshit-favs", "favs");
}

function getRecentSnapshot() {
  return catalogListSnapshot("elektroshit-recent", "recent");
}

function getEmptyCatalogList() {
  return EMPTY_CATALOG_LIST;
}

function subscribeCatalogLists(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CATALOG_LIST_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CATALOG_LIST_EVENT, onChange);
  };
}

function writeCatalogList(key: "elektroshit-favs" | "elektroshit-recent", ids: string[]) {
  localStorage.setItem(key, JSON.stringify(ids));
  window.dispatchEvent(new Event(CATALOG_LIST_EVENT));
}

function moduleCounts(rails: Rail[], bars: PlacedModule[]) {
  const counts = new Map<string, number>();
  for (const item of [...rails.flatMap((rail) => rail.items), ...bars]) {
    counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
  }
  return counts;
}

function CompareNote({
  current,
  other,
}: {
  current: { rails: Rail[]; wires: Wire[]; bars: PlacedModule[]; combs: Comb[] };
  other: { rails: Rail[]; wires: Wire[]; bars: PlacedModule[]; combs?: Comb[] } | null;
}) {
  if (!other) return <p>Этот проект не найден.</p>;
  const left = moduleCounts(current.rails, current.bars);
  const right = moduleCounts(other.rails, other.bars);
  const ids = [...new Set([...left.keys(), ...right.keys()])];
  const lines = ids.flatMap((id) => {
    const delta = (left.get(id) ?? 0) - (right.get(id) ?? 0);
    if (delta === 0) return [];
    const item = CATALOG_BY_ID[id];
    const title = item ? `${item.brand} ${item.name}` : id;
    return [`${title}: ${delta > 0 ? "добавлено" : "снято"} ${Math.abs(delta)}`];
  });
  const wireDelta = current.wires.length - other.wires.length;
  const combCount = other.combs?.length ?? 0;
  const combDelta = current.combs.length - combCount;
  return (
    <ul>
      <li>
        Модулей сейчас {[...left.values()].reduce((sum, value) => sum + value, 0)}, в другом проекте {[...right.values()].reduce((sum, value) => sum + value, 0)}.
      </li>
      <li>
        Проводов сейчас {current.wires.length}, в другом проекте {other.wires.length}
        {wireDelta === 0 ? "." : `, разница ${wireDelta > 0 ? "+" : ""}${wireDelta}.`}
      </li>
      <li>
        Гребёнок сейчас {current.combs.length}, в другом проекте {combCount}
        {combDelta === 0 ? "." : `, разница ${combDelta > 0 ? "+" : ""}${combDelta}.`}
      </li>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

type DragState = {
  kind: "catalog" | "device";
  id: string;
  uid: string | null;
  modules: number;
  boxW: number;
  boxH: number;
  startX: number;
  startY: number;
  moved: boolean;
  pointerId: number;
};

type Point = { x: number; y: number };

function distanceToPath(path: SVGPathElement, x: number, y: number) {
  const length = path.getTotalLength();
  if (!length) return Number.POSITIVE_INFINITY;
  let min = Number.POSITIVE_INFINITY;
  const steps = Math.max(12, Math.ceil(length / 3));
  for (let i = 0; i <= steps; i += 1) {
    const point = path.getPointAtLength((length * i) / steps);
    const dist = Math.hypot(point.x - x, point.y - y);
    if (dist < min) min = dist;
  }
  return min;
}

export function PanelApp() {
  const panel = useSyncExternalStore(subscribePanel, getPanelSnapshot, getServerPanelSnapshot);
  const { capacity, rails, wires, combs, bars, barLabel, neutralBarLabel, objectName, address, assembledBy, lengthReserve, canUndo, canRedo, projectId, projectName, projects } = panel;
  const userTemplates = useSyncExternalStore(subscribeUserTemplates, userTemplatesSnapshot, serverUserTemplates);
  const [filter, setFilter] = useState<CategoryId>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string[]>([]);
  const [jumperMode, setJumperMode] = useState(false);
  const [retarget, setRetarget] = useState<"from" | "to" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const archiveRef = useRef<HTMLInputElement>(null);
  const favorites = useSyncExternalStore(subscribeCatalogLists, getFavoriteSnapshot, getEmptyCatalogList);
  const recent = useSyncExternalStore(subscribeCatalogLists, getRecentSnapshot, getEmptyCatalogList);
  const [compareId, setCompareId] = useState("");
  const [selectedWire, setSelectedWire] = useState<string | null>(null);
  const [mode, setMode] = useState<"modules" | "wires">("modules");
  const [section, setSection] = useState<number>(2.5);
  const [color, setColor] = useState("brown");
  const [pending, setPending] = useState<WireEnd | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [points, setPoints] = useState<Record<string, Point>>({});
  const [ghost, setGhost] = useState<{ item: ModuleItem; x: number; y: number; boxW: number; boxH: number } | null>(null);
  const [preview, setPreview] = useState<{ railId: string; slot: number; ok: boolean; boxW: number; boxH: number } | null>(null);
  const [barPreview, setBarPreview] = useState<{ strip: "phase" | "neutral"; slot: number; ok: boolean; boxW: number; boxH: number } | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const selectedRef = useRef(selected);
  const selectedWireRef = useRef(selectedWire);
  const modeRef = useRef(mode);
  const pendingRef = useRef(pending);
  const toggleRef = useRef<(uid: string) => void>(() => {});
  const removeRef = useRef<() => void>(() => {});
  const undoRef = useRef<() => void>(() => {});
  const copyRef = useRef<() => void>(() => {});
  const redoRef = useRef<() => void>(() => {});
  const rememberRef = useRef<(id: string) => void>(() => {});
  const pickWireRef = useRef<(x: number, y: number) => string | null>(() => null);
  const cabinetRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [pitch, setPitch] = useState(MODULE_PX);
  const [zoom, setZoom] = useState(1);
  const [catalogOpen, setCatalogOpen] = useState(true);
  const [catalogShelf, setCatalogShelf] = useState<"all" | "fav" | "recent">("all");
  const [specOpen, setSpecOpen] = useState(false);
  const [templateId, setTemplateId] = useState(SHIELD_TEMPLATES[0]?.id ?? "");
  const [toolsOpen, setToolsOpen] = useState(false);
  const [panelQuery, setPanelQuery] = useState("");
  const [specRail, setSpecRail] = useState("all");
  const [specCircuit, setSpecCircuit] = useState("");
  const drawPitch = Math.max(18, Math.round(pitch * zoom));
  const [widthEdit, setWidthEdit] = useState<string | null>(null);
  const [rowsEdit, setRowsEdit] = useState<string | null>(null);
  const pitchRef = useRef(pitch);
  const filterRef = useRef<CategoryId>("all");
  const narrowRef = useRef(false);

  useEffect(() => {
    hydratePanel();
  }, []);

  useEffect(() => {
    function syncViewport() {
      const narrow = window.innerWidth < 980;
      setPitch(pitchForWidth(window.innerWidth));
      if (narrow && !narrowRef.current) setCatalogOpen(false);
      if (!narrow) setCatalogOpen(true);
      narrowRef.current = narrow;
    }
    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  useEffect(() => {
    pitchRef.current = drawPitch;
  }, [drawPitch]);

  useEffect(() => {
    function fitPrint() {
      const stage = stageRef.current;
      const cabinet = cabinetRef.current;
      if (!stage || !cabinet) return;
      const scale = Math.min(1, 700 / Math.max(stage.scrollWidth, 1));
      cabinet.style.setProperty("--print-scale", String(scale));
      cabinet.style.setProperty("--print-height", `${Math.ceil(stage.scrollHeight * scale) + 36}px`);
      window.requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    }
    function clearPrint() {
      const cabinet = cabinetRef.current;
      cabinet?.style.removeProperty("--print-scale");
      cabinet?.style.removeProperty("--print-height");
      window.requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    }
    window.addEventListener("beforeprint", fitPrint);
    window.addEventListener("afterprint", clearPrint);
    return () => {
      window.removeEventListener("beforeprint", fitPrint);
      window.removeEventListener("afterprint", clearPrint);
    };
  }, []);

  const noticeLostCombs = (before: number) => {
    const lost = before - getPanelSnapshot().combs.length;
    if (lost === 1) window.alert("Гребёнка снята: автоматы больше не стоят рядом.");
    if (lost > 1) window.alert(`Снято гребёнок: ${lost}. Автоматы больше не стоят рядом.`);
  };

  const setRails = (updater: Rail[] | ((current: Rail[]) => Rail[])) => {
    const before = getPanelSnapshot().combs.length;
    updatePanel((current) => ({
      ...current,
      rails: typeof updater === "function" ? updater(current.rails) : updater,
    }));
    noticeLostCombs(before);
  };
  const setRailsRef = useRef(setRails);
  setRailsRef.current = setRails;

  const setWires = (updater: Wire[] | ((current: Wire[]) => Wire[])) => {
    updatePanel((current) => ({
      ...current,
      wires: typeof updater === "function" ? updater(current.wires) : updater,
    }));
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source =
      catalogShelf === "fav"
        ? favorites.map((id) => CATALOG_BY_ID[id]).filter(Boolean)
        : catalogShelf === "recent"
          ? recent.map((id) => CATALOG_BY_ID[id]).filter(Boolean)
          : CATALOG;
    return source.filter((item) => {
      const byCategory = filter === "all" || categoriesOf(item).includes(filter);
      const text = `${item.name} ${item.brand}`.toLowerCase();
      return byCategory && (!q || text.includes(q));
    });
  }, [filter, query, catalogShelf, favorites, recent]);

  function rememberModule(id: string) {
    const next = [id, ...recent.filter((entry) => entry !== id)].slice(0, 8);
    writeCatalogList("elektroshit-recent", next);
  }

  function toggleFavorite(id: string) {
    const next = favorites.includes(id) ? favorites.filter((entry) => entry !== id) : [...favorites, id];
    writeCatalogList("elektroshit-favs", next);
  }

  const stats = useMemo(() => {
    const count = rails.reduce((sum, rail) => sum + rail.items.length, 0) + bars.length;
    const on = rails.reduce((sum, rail) => sum + rail.items.filter((item) => item.on).length, 0);
    return { count, on, wires: wires.length };
  }, [rails, bars, wires]);

  const sideOf = useCallback((end: WireEnd, sourceRails = rails, sourceBars = bars): WireSide => {
    for (const rail of sourceRails) {
      const placed = rail.items.find((item) => item.uid === end.uid);
      if (placed) return routeSide(placed.id, end.index, "rail");
    }
    const bar = sourceBars.find((item) => item.uid === end.uid);
    if (bar) return routeSide(bar.id, end.index, "bar");
    return "top";
  }, [rails, bars]);

  const wireLengths = useMemo(() => {
    const next: Record<string, number> = {};
    wires.forEach((wire, index) => {
      const from = points[terminalId(wire.from)];
      const to = points[terminalId(wire.to)];
      if (!from || !to) return;
      if (wire.kind === "jumper") {
        next[wire.id] = jumperLengthMeters(from, to, drawPitch, MODULE_MM);
        return;
      }
      next[wire.id] = wireLengthMeters(
        { ...from, side: sideOf(wire.from) },
        { ...to, side: sideOf(wire.to) },
        index,
        drawPitch,
        MODULE_MM,
      );
    });
    for (const comb of combs) {
      const combPoints = comb.ends.map((end) => points[terminalId(end)]).filter((point): point is Point => Boolean(point));
      if (combPoints.length === comb.ends.length) {
        const pole = combPoleOf(comb.ends[0] ? [...rails.flatMap((rail) => rail.items)].find((item) => item.uid === comb.ends[0].uid)?.id ?? "" : "", comb.ends[0]?.index ?? 0);
        next[comb.id] = combLengthMeters(combPoints, drawPitch, MODULE_MM, 12 + pole * 6);
      }
    }
    return next;
  }, [wires, combs, points, drawPitch, sideOf, rails]);

  const spec = useMemo(
    () => buildSpecification(rails, wires, bars, wireLengths, barLabel ?? "", lengthReserve ?? 0, neutralBarLabel ?? "", capacity, combs),
    [rails, wires, bars, wireLengths, barLabel, neutralBarLabel, lengthReserve, capacity, combs],
  );
  const searchText = panelQuery.trim().toLocaleLowerCase("ru");
  const circuitText = specCircuit.trim().toLocaleLowerCase("ru");
  function deviceHaystack(placed: PlacedModule) {
    const item = CATALOG_BY_ID[placed.id];
    return `${item?.brand ?? ""} ${item?.name ?? ""} ${placed.label ?? ""}`.toLocaleLowerCase("ru");
  }
  function deviceMatches(placed: PlacedModule) {
    return !searchText || deviceHaystack(placed).includes(searchText);
  }
  function wireMatches(wire: Wire) {
    if (!searchText) return true;
    if ((wire.mark ?? "").toLocaleLowerCase("ru").includes(searchText)) return true;
    const ends = [wire.from.uid, wire.to.uid];
    return [...rails.flatMap((rail) => rail.items), ...bars].some((item) => ends.includes(item.uid) && deviceMatches(item));
  }
  const searchHits = searchText
    ? [...rails.flatMap((rail) => rail.items), ...bars].filter(deviceMatches).length +
      wires.filter((wire) => (wire.mark ?? "").toLocaleLowerCase("ru").includes(searchText)).length +
      combs.filter((comb) => (comb.mark ?? "").toLocaleLowerCase("ru").includes(searchText)).length
    : 0;
  function rowOnRail(row: { railIds: string[] }) {
    return specRail === "all" || row.railIds.includes(specRail);
  }
  function rowOnCircuit(row: { mark: string; from: string; to: string; labels: string[] }) {
    if (!circuitText) return true;
    return `${row.mark} ${row.from} ${row.to} ${row.labels.join(" ")}`.toLocaleLowerCase("ru").includes(circuitText);
  }
  const visibleWireRows = spec.wireRows.filter((row) => rowOnRail(row) && rowOnCircuit(row));
  const visibleJumperRows = spec.jumperRows.filter((row) => rowOnRail(row) && rowOnCircuit(row));
  const visibleCombRows = spec.combRows.filter((row) => rowOnRail(row) && rowOnCircuit(row));
  const visibleJournalRows = spec.journalRows.filter((row) => rowOnRail(row) && rowOnCircuit(row));
  function moduleVisible(placed: PlacedModule, railId: string) {
    if (specRail !== "all" && specRail !== railId) return false;
    if (!circuitText) return true;
    return deviceHaystack(placed).includes(circuitText);
  }
  const checks = useMemo(() => checkScheme(rails, wires, bars, combs), [rails, wires, bars, combs]);
  const circuitRows = useMemo(
    () =>
      groupLines(rails, bars, wires, combs, (item) => {
        const catalog = CATALOG_BY_ID[item.id];
        return catalog ? ratedAmps(catalog.name, item) : null;
      }),
    [rails, bars, wires, combs],
  );
  const checkErrors = checks.filter((check) => check.level === "error");
  const checkNotes = checks.filter((check) => check.level === "note");
  const sectionHints = useMemo(() => {
    return wires.flatMap((wire) => {
      const ends = [wire.from, wire.to];
      return ends.flatMap((end) => {
        const placed = [...rails.flatMap((rail) => rail.items), ...bars].find((item) => item.uid === end.uid);
        const catalog = placed ? CATALOG_BY_ID[placed.id] : undefined;
        if (!placed || !catalog || !ratedModule(catalog)) return [];
        const amps = sectionAmps(wire.section);
        const rated = ratedAmps(catalog.name, placed);
        return [{
          id: `${wire.id}-${end.uid}-${end.index}`,
          text: `${wire.mark?.trim() || "без марки"}: ${wire.section} мм² примерно на ${amps ?? "—"} А${rated != null ? `, аппарат ${rated} А` : ", ток аппарата не задан"}.`,
        }];
      });
    }).concat(combs.flatMap((comb) => comb.ends.flatMap((end) => {
      const placed = [...rails.flatMap((rail) => rail.items), ...bars].find((item) => item.uid === end.uid);
      const catalog = placed ? CATALOG_BY_ID[placed.id] : undefined;
      if (!placed || !catalog || !ratedModule(catalog)) return [];
      const amps = sectionAmps(comb.section);
      const rated = ratedAmps(catalog.name, placed);
      return [{
        id: `${comb.id}-${end.uid}-${end.index}`,
        text: `${comb.mark?.trim() || "без марки"}: ${comb.section} мм² примерно на ${amps ?? "—"} А${rated != null ? `, аппарат ${rated} А` : ", ток аппарата не задан"}.`,
      }];
    })));
  }, [wires, combs, rails, bars]);

  const selectedFound = (() => {
    if (!selected) return null;
    for (const rail of rails) {
      const item = rail.items.find((entry) => entry.uid === selected);
      if (item) return { rail, item, onBar: false };
    }
    const bar = bars.find((entry) => entry.uid === selected);
    if (bar) return { rail: null, item: bar, onBar: true };
    return null;
  })();

  const selectedWireData = wires.find((wire) => wire.id === selectedWire) ?? null;
  const selectedCombData = combs.find((comb) => comb.id === selectedWire) ?? null;
  const activeSelected = selectedFound ? selected : null;
  const groupSelected = new Set(selectedGroup.length > 0 ? selectedGroup : selected ? [selected] : []);
  const activeWire = selectedWireData || selectedCombData ? selectedWire : null;
  const terminalLoads = useMemo(() => {
    const next = new Map<string, number>();
    for (const wire of wires) {
      for (const end of [wire.from, wire.to]) {
        const id = terminalId(end);
        next.set(id, (next.get(id) ?? 0) + 1);
      }
    }
    for (const comb of combs) {
      for (const end of comb.ends) {
        const id = terminalId(end);
        next.set(id, (next.get(id) ?? 0) + 1);
      }
    }
    return next;
  }, [wires, combs]);
  const circuitActive = !selectedWireData && !selectedCombData && groupSelected.size > 0;
  const liveCircuit = useMemo(() => {
    if (!circuitActive) return null;
    const uids = selectedGroup.length > 0 ? selectedGroup : selected ? [selected] : [];
    return circuitFrom(buildCircuit(rails, bars, wires, combs), uids);
  }, [circuitActive, selected, selectedGroup, rails, bars, wires, combs]);
  function wireClass(wire: Wire) {
    const onCircuit = Boolean(liveCircuit?.wires.has(wire.id));
    const found = Boolean(searchText) && wireMatches(wire);
    const missed = Boolean(searchText) && !wireMatches(wire);
    return [
      "wire",
      activeWire === wire.id ? "selected" : "",
      onCircuit || found ? "circuit" : "",
      (circuitActive && !onCircuit) || missed ? "dim" : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  function setPassport(field: "objectName" | "address" | "assembledBy", value: string) {
    updatePanel(
      (current) => ({
        ...current,
        [field]: value.slice(0, 80),
      }),
      { coalesce: `passport:${field}` },
    );
  }

  useEffect(() => {
    selectedRef.current = activeSelected;
    selectedWireRef.current = activeWire;
    modeRef.current = mode;
    filterRef.current = filter;
    pendingRef.current = pending;
    toggleRef.current = toggle;
    removeRef.current = removeSelected;
    undoRef.current = undoEdit;
    redoRef.current = redoEdit;
    rememberRef.current = rememberModule;
    copyRef.current = copySelected;
    pickWireRef.current = pickWireAt;
  });

  useLayoutEffect(() => {
    const cabinet = cabinetRef.current;
    if (!cabinet) return;

    function measure() {
      const root = stageRef.current;
      const scroller = cabinetRef.current;
      if (!root || !scroller) return;
      const base = root.getBoundingClientRect();
      const scale = root.offsetWidth ? base.width / root.offsetWidth : 1;
      const next: Record<string, Point> = {};
      let collapsed = false;
      root.querySelectorAll<HTMLElement>("[data-terminal]").forEach((node) => {
        const rect = node.getBoundingClientRect();
        const id = node.dataset.terminal;
        if (!id) return;
        if (rect.width === 0 && rect.height === 0) {
          collapsed = true;
          return;
        }
        next[id] = {
          x: (rect.left + rect.width / 2 - base.left) / scale,
          y: (rect.top + rect.height / 2 - base.top) / scale,
        };
      });
      if (collapsed) return;
      setPoints(next);
      setStageSize({ width: root.scrollWidth, height: root.scrollHeight });
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(cabinet);
    cabinet.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      cabinet.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [rails, wires, bars, mode, capacity, drawPitch, zoom]);

  function findPlaced(uid: string, source = getPanelSnapshot().rails) {
    for (const rail of source) {
      const item = rail.items.find((entry) => entry.uid === uid);
      if (item) return { rail, item };
    }
    return null;
  }

  function undoEdit() {
    undoPanel();
    setPending(null);
  }

  function redoEdit() {
    redoPanel();
    setPending(null);
  }

  function pickWireAt(clientX: number, clientY: number) {
    const svgs = [...(stageRef.current?.querySelectorAll("svg.wires, svg.jumpers") ?? [])].filter(
      (node): node is SVGSVGElement => node instanceof SVGSVGElement,
    );
    if (svgs.length === 0) return null;
    let bestId: string | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const svg of svgs) {
      const ctm = svg.getScreenCTM();
      if (!ctm) continue;
      const cursorPoint = svg.createSVGPoint();
      cursorPoint.x = clientX;
      cursorPoint.y = clientY;
      const local = cursorPoint.matrixTransform(ctm.inverse());
      svg.querySelectorAll<SVGPathElement>("path.wire-line[data-wire]").forEach((path) => {
        const id = path.dataset.wire;
        if (!id) return;
        const dist = distanceToPath(path, local.x, local.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = id;
        }
      });
    }
    return bestId && bestDist <= WIRE_PICK_PX ? bestId : null;
  }

  function selectWire(id: string) {
    setSelectedWire(id);
    setSelected(null);
    setPending(null);
    setRetarget(null);
    const snapshot = getPanelSnapshot();
    const wire = snapshot.wires.find((entry) => entry.id === id);
    const comb = snapshot.combs.find((entry) => entry.id === id);
    if (wire) {
      setSection(wire.section);
      setColor(wire.color);
    } else if (comb) {
      setSection(comb.section);
      setColor(comb.color);
    }
  }

  function barRail(items: PlacedModule[]): Rail {
    return { id: "bars", items };
  }

  function placeOnFirstRail(id: string) {
    const item = CATALOG_BY_ID[id];
    if (!item) return;
    rememberModule(id);
    const modules = sizeOf(item, drawPitch).modules;
    if (mountOf(item) === "bar") {
      const snapshot = getPanelSnapshot();
      const strip: "phase" | "neutral" = filter === "neutral-buses" ? "neutral" : "phase";
      const slot = firstFreeSlot(barRail(snapshot.bars.filter((entry) => stripOf(entry) === strip)), modules, snapshot.capacity);
      if (slot < 0) {
        window.alert(strip === "neutral" ? "На нулевой полосе нет свободного места. Увеличьте ширину щита." : "На фазной полосе нет свободного места. Увеличьте ширину щита.");
        return;
      }
      const placed = { uid: crypto.randomUUID(), id, slot, on: false, strip };
      updatePanel((current) => ({ ...current, bars: [...current.bars, placed] }));
      setSelected(placed.uid);
      setSelectedWire(null);
      return;
    }
    setRails((current) => {
      const next = current.map((rail) => ({ ...rail, items: [...rail.items] }));
      for (const rail of next) {
        const slot = firstFreeSlot(rail, modules, getPanelSnapshot().capacity);
        if (slot >= 0) {
          const placed = { uid: crypto.randomUUID(), id, slot, on: false };
          rail.items.push(placed);
          setSelected(placed.uid);
          setSelectedWire(null);
          return next;
        }
      }
      window.alert("На рейках нет свободного места. Добавьте рейку или увеличьте число модулей.");
      return current;
    });
  }

  function toggle(uid: string) {
    setSelected(uid);
    setSelectedWire(null);
    const found = findPlaced(uid);
    const item = found ? CATALOG_BY_ID[found.item.id] : undefined;
    if (!item || !isSwitchable(item)) return;
    setRails((current) =>
      current.map((rail) => ({
        ...rail,
        items: rail.items.map((entry) => (entry.uid === uid ? { ...entry, on: !entry.on } : entry)),
      })),
    );
  }

  function setRailLabel(railId: string, label: string) {
    updatePanel(
      (current) => ({
        ...current,
        rails: current.rails.map((rail) => {
          if (rail.id !== railId) return rail;
          const next = { ...rail };
          const text = label.slice(0, 48);
          if (text.trim()) next.label = text;
          else delete next.label;
          return next;
        }),
      }),
      { coalesce: `rail-label:${railId}` },
    );
  }

  function setBarStripLabel(strip: "phase" | "neutral", label: string) {
    updatePanel(
      (current) => ({
        ...current,
        ...(strip === "neutral" ? { neutralBarLabel: label.slice(0, 48) } : { barLabel: label.slice(0, 48) }),
      }),
      { coalesce: `bar-label:${strip}` },
    );
  }

  function selectOnly(uid: string) {
    setSelected(uid);
    setSelectedGroup([uid]);
    setSelectedWire(null);
  }

  function toggleGroupMember(uid: string) {
    const snapshot = getPanelSnapshot();
    const rail = snapshot.rails.find((entry) => entry.items.some((item) => item.uid === uid));
    if (!rail) {
      selectOnly(uid);
      return;
    }
    setSelectedWire(null);
    setSelected(uid);
    setSelectedGroup((current) => {
      const sameRail = current.every((id) => rail.items.some((item) => item.uid === id));
      const base = sameRail ? current : [];
      return base.includes(uid) ? base.filter((id) => id !== uid) : [...base, uid];
    });
  }

  function copyRow(group: string[]) {
    const snapshot = getPanelSnapshot();
    const rail = snapshot.rails.find((entry) => group.every((uid) => entry.items.some((item) => item.uid === uid)));
    if (!rail) {
      window.alert("Для копии ряда выберите модули одной рейки.");
      return;
    }
    const picked = rail.items
      .filter((item) => group.includes(item.uid))
      .slice()
      .sort((a, b) => a.slot - b.slot);
    const start = picked[0]?.slot ?? 0;
    const end = picked.reduce((max, item) => {
      const catalog = CATALOG_BY_ID[item.id];
      return Math.max(max, item.slot + (catalog ? sizeOf(catalog).modules : 1));
    }, start);
    const between = rail.items.filter((item) => item.slot >= start && item.slot < end);
    if (between.some((item) => !group.includes(item.uid))) {
      window.alert("Для копии ряда выберите соседние модули одной рейки.");
      return;
    }
    const span = end - start;
    let target = -1;
    for (let slot = end; slot <= snapshot.capacity - span; slot += 1) {
      const free = picked.every((item) => {
        const catalog = CATALOG_BY_ID[item.id];
        return catalog ? canPlace(rail, slot + (item.slot - start), sizeOf(catalog).modules, snapshot.capacity) : false;
      });
      if (free) {
        target = slot;
        break;
      }
    }
    if (target < 0) {
      for (let slot = 0; slot <= snapshot.capacity - span; slot += 1) {
        const free = picked.every((item) => {
          const catalog = CATALOG_BY_ID[item.id];
          return catalog ? canPlace(rail, slot + (item.slot - start), sizeOf(catalog).modules, snapshot.capacity) : false;
        });
        if (free) {
          target = slot;
          break;
        }
      }
    }
    if (target < 0) {
      window.alert("На этой рейке нет свободного места для копии ряда.");
      return;
    }
    const copies = picked.map((item) => {
      const copy: PlacedModule = {
        uid: crypto.randomUUID(),
        id: item.id,
        slot: target + (item.slot - start),
        on: item.on,
      };
      if (item.label) copy.label = item.label;
      if (item.amps) copy.amps = item.amps;
      return copy;
    });
    updatePanel((current) => ({
      ...current,
      rails: current.rails.map((entry) => (entry.id === rail.id ? { ...entry, items: [...entry.items, ...copies] } : entry)),
    }));
    setSelected(copies[0]?.uid ?? null);
    setSelectedGroup(copies.map((item) => item.uid));
    setSelectedWire(null);
  }

  function copySelected() {
    const group = selectedGroup.length > 1 ? selectedGroup : selectedRef.current ? [selectedRef.current] : [];
    if (group.length > 1 && !selectedWireRef.current) {
      copyRow(group);
      return;
    }
    const uid = selectedRef.current;
    if (!uid || selectedWireRef.current) return;
    const snapshot = getPanelSnapshot();
    const bar = snapshot.bars.find((item) => item.uid === uid);
    if (bar) {
      const item = CATALOG_BY_ID[bar.id];
      if (!item) return;
      const strip = stripOf(bar);
      const slot = firstFreeSlot(barRail(snapshot.bars.filter((entry) => stripOf(entry) === strip)), sizeOf(item).modules, snapshot.capacity);
      if (slot < 0) {
        window.alert(strip === "neutral" ? "На нулевой полосе нет свободного места для копии." : "На фазной полосе нет свободного места для копии.");
        return;
      }
      const copy: PlacedModule = { uid: crypto.randomUUID(), id: bar.id, slot, on: bar.on, strip };
      if (bar.label) copy.label = bar.label;
      if (bar.amps) copy.amps = bar.amps;
      updatePanel((current) => ({ ...current, bars: [...current.bars, copy] }));
      setSelected(copy.uid);
      setSelectedWire(null);
      return;
    }
    const found = findPlaced(uid, snapshot.rails);
    const item = found ? CATALOG_BY_ID[found.item.id] : undefined;
    if (!found || !item) return;
    const slot = firstFreeSlot(found.rail, sizeOf(item).modules, snapshot.capacity);
    if (slot < 0) {
      window.alert("На этой рейке нет свободного места для копии.");
      return;
    }
    const copy: PlacedModule = { uid: crypto.randomUUID(), id: found.item.id, slot, on: found.item.on };
    if (found.item.label) copy.label = found.item.label;
    if (found.item.amps) copy.amps = found.item.amps;
    updatePanel((current) => ({
      ...current,
      rails: current.rails.map((rail) => (rail.id === found.rail.id ? { ...rail, items: [...rail.items, copy] } : rail)),
    }));
    setSelected(copy.uid);
    setSelectedWire(null);
  }

  function placeComb() {
    const group = selectedGroup.length > 1 ? selectedGroup : [];
    const rail = rails.find((entry) => group.every((uid) => entry.items.some((item) => item.uid === uid)));
    const poles = rail ? combPolesFor(rail, group) : null;
    if (!rail || !poles) {
      window.alert("Гребёнка ставится на соседние автоматы одной рейки с одинаковым числом фаз.");
      return;
    }
    const phaseColors = ["brown", "black", "grey"];
    const created: Comb[] = [];
    let marks = combs;
    for (const [pole, ends] of poles.entries()) {
      if (combs.some((comb) => sameCombEnds(comb.ends, ends)) || created.some((comb) => sameCombEnds(comb.ends, ends))) continue;
      const comb: Comb = {
        id: crypto.randomUUID(),
        railId: rail.id,
        ends,
        section,
        color: poles.length > 1 ? phaseColors[pole] ?? color : color,
        mark: nextCombMark(marks),
      };
      created.push(comb);
      marks = [...marks, comb];
    }
    if (created.length === 0) {
      window.alert("На этих автоматах гребёнка уже стоит.");
      return;
    }
    updatePanel((current) => ({ ...current, combs: [...current.combs, ...created] }));
    selectWire(created[created.length - 1].id);
  }

  function setModuleAmps(uid: string, value: string) {
    const amps = Number(value);
    updatePanel(
      (current) => ({
        ...current,
        rails: current.rails.map((rail) => ({
          ...rail,
          items: rail.items.map((item) => {
            if (item.uid !== uid) return item;
            const next = { ...item };
            if (Number.isInteger(amps) && amps >= 1 && amps <= 250) next.amps = amps;
            else delete next.amps;
            return next;
          }),
        })),
      }),
      { coalesce: `amps:${uid}` },
    );
  }

  function setModuleLabel(uid: string, label: string) {
    updatePanel(
      (current) => ({
        ...current,
        rails: current.rails.map((rail) => ({
          ...rail,
          items: rail.items.map((item) => {
            if (item.uid !== uid) return item;
            const next = { ...item };
            const text = label.slice(0, 48);
            if (text.trim()) next.label = text;
            else delete next.label;
            return next;
          }),
        })),
        bars: current.bars.map((item) => {
          if (item.uid !== uid) return item;
          const next = { ...item };
          const text = label.slice(0, 48);
          if (text.trim()) next.label = text;
          else delete next.label;
          return next;
        }),
      }),
      { coalesce: `label:${uid}` },
    );
  }

  function removeSelected() {
    const wireId = selectedWireRef.current;
    if (wireId) {
      const snapshot = getPanelSnapshot();
      if (snapshot.combs.some((comb) => comb.id === wireId)) {
        updatePanel((current) => ({ ...current, combs: current.combs.filter((comb) => comb.id !== wireId) }));
      } else {
        setWires((current) => current.filter((wire) => wire.id !== wireId));
      }
      setSelectedWire(null);
      return;
    }
    const group = selectedGroup.length > 1 ? selectedGroup : selectedRef.current ? [selectedRef.current] : [];
    if (group.length === 0) return;
    const ids = new Set(group);
    const before = getPanelSnapshot().combs.length;
    updatePanel((current) => ({
      ...current,
      rails: current.rails.map((rail) => ({ ...rail, items: rail.items.filter((item) => !ids.has(item.uid)) })),
      bars: current.bars.filter((item) => !ids.has(item.uid)),
      wires: current.wires.filter((wire) => !ids.has(wire.from.uid) && !ids.has(wire.to.uid)),
    }));
    noticeLostCombs(before);
    setSelected(null);
    setSelectedGroup([]);
  }

  function startRetarget(side: "from" | "to") {
    const wire = getPanelSnapshot().wires.find((entry) => entry.id === selectedWireRef.current);
    if (!wire) return;
    setMode("wires");
    setJumperMode(wire.kind === "jumper");
    setPending(null);
    setSelected(null);
    setSelectedGroup([]);
    setRetarget(side);
  }

  function moveWireEnd(wireId: string, side: "from" | "to", end: WireEnd) {
    const wire = getPanelSnapshot().wires.find((entry) => entry.id === wireId);
    if (!wire) return;
    const other = side === "from" ? wire.to : wire.from;
    if (sameEnd(other, end)) {
      window.alert("Концы провода должны стоять на разных клеммах.");
      return;
    }
    if (wire.kind === "jumper") {
      if (other.uid !== end.uid) {
        window.alert("Перемычка остаётся между соседними клеммами одного аппарата.");
        return;
      }
      const moduleId =
        findPlaced(end.uid)?.item.id ?? getPanelSnapshot().bars.find((item) => item.uid === end.uid)?.id;
      if (!moduleId || !areNeighborTerminals(moduleId, other.index, end.index)) {
        window.alert("Для перемычки нужны соседние клеммы одного аппарата.");
        return;
      }
    }
    setWires((current) => current.map((entry) => (entry.id === wireId ? { ...entry, [side]: end } : entry)));
    setRetarget(null);
    setSelectedWire(wireId);
  }

  function chooseTerminal(end: WireEnd) {
    if (retarget && selectedWireRef.current) {
      moveWireEnd(selectedWireRef.current, retarget, end);
      return;
    }
    setSelectedWire(null);
    const start = pendingRef.current;
    if (!start) {
      setPending(end);
      return;
    }
    if (sameEnd(start, end)) {
      setPending(null);
      return;
    }
    if (jumperMode) {
      if (start.uid !== end.uid) {
        window.alert("Перемычка ставится между соседними клеммами одного аппарата.");
        return;
      }
      const moduleId =
        findPlaced(start.uid)?.item.id ?? getPanelSnapshot().bars.find((item) => item.uid === start.uid)?.id;
      if (!moduleId || !areNeighborTerminals(moduleId, start.index, end.index)) {
        window.alert("Для перемычки нужны соседние клеммы одного аппарата.");
        return;
      }
    }
    const wire: Wire = {
      id: crypto.randomUUID(),
      from: start,
      to: end,
      section,
      color,
      mark: nextWireMark(getPanelSnapshot().wires),
      kind: jumperMode ? "jumper" : "wire",
    };
    setWires((current) => [...current, wire]);
    setPending(null);
    setSelectedWire(wire.id);
  }

  function applyWireStyle(nextSection: number, nextColor: string) {
    setSection(nextSection);
    setColor(nextColor);
    const wireId = selectedWireRef.current;
    if (!wireId) return;
    setWires((current) => current.map((wire) => (wire.id === wireId ? { ...wire, section: nextSection, color: nextColor } : wire)));
  }

  function railFromPoint(x: number, y: number) {
    const tracks = document.querySelectorAll<HTMLElement>(".rail-track[data-rail]");
    let found: { rail: Rail; distance: number } | null = null;
    for (const track of tracks) {
      const rect = track.getBoundingClientRect();
      const padX = 10;
      const padY = 16;
      if (x < rect.left - padX || x > rect.right + padX || y < rect.top - padY || y > rect.bottom + padY) continue;
      const rail = getPanelSnapshot().rails.find((entry) => entry.id === track.dataset.rail);
      if (!rail) continue;
      const distance = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
      if (!found || distance < found.distance) found = { rail, distance };
    }
    return found?.rail ?? null;
  }

  function slotFromPoint(railId: string, x: number, modules: number) {
    const track = document.querySelector(`.rail-track[data-rail="${railId}"]`);
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const raw = Math.round((x - rect.left) / pitchRef.current - modules / 2);
    return Math.max(0, Math.min(getPanelSnapshot().capacity - modules, raw));
  }

  function barFromPoint(x: number, y: number) {
    const tracks = [...document.querySelectorAll<HTMLElement>(".bar-track")];
    for (const track of tracks) {
      const rect = track.getBoundingClientRect();
      if (x >= rect.left - 10 && x <= rect.right + 10 && y >= rect.top - 16 && y <= rect.bottom + 16) {
        return track.dataset.strip === "neutral" ? "neutral" : "phase";
      }
    }
    return null;
  }

  function slotFromBar(strip: "phase" | "neutral", x: number, modules: number) {
    const track = document.querySelector(`.bar-track[data-strip="${strip}"]`);
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const raw = Math.round((x - rect.left) / pitchRef.current - modules / 2);
    return Math.max(0, Math.min(getPanelSnapshot().capacity - modules, raw));
  }

  function catalogBarStrip(drop: "phase" | "neutral") {
    if (filterRef.current === "neutral-buses") return "neutral";
    if (filterRef.current === "phase-buses") return "phase";
    return drop;
  }

  function beginDrag(event: React.PointerEvent, next: DragState, item: ModuleItem) {
    if (event.button !== 0 || modeRef.current === "wires") return;
    dragRef.current = next;
    setGhost({ item, x: event.clientX, y: event.clientY, boxW: next.boxW, boxH: next.boxH });
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Захват указателя недоступен, перетаскивание продолжается через window.
    }
  }

  useEffect(() => {
    function onMove(event: PointerEvent) {
      if (modeRef.current === "wires" && pendingRef.current && cabinetRef.current) {
        const root = stageRef.current;
        if (!root) return;
        const base = root.getBoundingClientRect();
        setCursor({
          x: event.clientX - base.left,
          y: event.clientY - base.top,
        });
      }
      const drag = dragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      const dist = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (dist > 5) drag.moved = true;
      const item = CATALOG_BY_ID[drag.id];
      if (item) setGhost({ item, x: event.clientX, y: event.clientY, boxW: drag.boxW, boxH: drag.boxH });
      if (!drag.moved) return;
      const dragged = CATALOG_BY_ID[drag.id];
      if (dragged && mountOf(dragged) === "bar") {
        const over = barFromPoint(event.clientX, event.clientY);
        if (!over) {
          setPreview(null);
          setBarPreview(null);
          return;
        }
        const strip = drag.kind === "catalog" ? catalogBarStrip(over) : over;
        const slot = slotFromBar(over, event.clientX, drag.modules);
        const snapshot = getPanelSnapshot();
        const stripBars = snapshot.bars.filter((entry) => stripOf(entry) === over);
        setPreview(null);
        setBarPreview({
          strip: over,
          slot,
          ok: strip === over && canPlace(barRail(stripBars), slot, drag.modules, snapshot.capacity, drag.uid ?? undefined),
          boxW: drag.boxW,
          boxH: drag.boxH,
        });
        return;
      }
      setBarPreview(null);
      const rail = railFromPoint(event.clientX, event.clientY);
      if (!rail) {
        setPreview(null);
        return;
      }
      const slot = slotFromPoint(rail.id, event.clientX, drag.modules);
      setPreview({
        railId: rail.id,
        slot,
        ok: canPlace(rail, slot, drag.modules, getPanelSnapshot().capacity, drag.uid ?? undefined),
        boxW: drag.boxW,
        boxH: drag.boxH,
      });
    }

    function onUp(event: PointerEvent) {
      const drag = dragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      dragRef.current = null;
      setGhost(null);
      setPreview(null);
      setBarPreview(null);

      if (!drag.moved) {
        if (drag.kind === "device" && drag.uid) toggleRef.current(drag.uid);
        return;
      }

      const dragged = CATALOG_BY_ID[drag.id];
      if (dragged && mountOf(dragged) === "bar") {
        const over = barFromPoint(event.clientX, event.clientY);
        if (!over) return;
        const strip = drag.kind === "catalog" ? catalogBarStrip(over) : over;
        if (strip !== over) return;
        const slot = slotFromBar(over, event.clientX, drag.modules);
        const snapshot = getPanelSnapshot();
        const stripBars = snapshot.bars.filter((entry) => stripOf(entry) === over);
        if (!canPlace(barRail(stripBars), slot, drag.modules, snapshot.capacity, drag.uid ?? undefined)) return;
        if (drag.kind === "catalog") {
          const placed: PlacedModule = { uid: crypto.randomUUID(), id: drag.id, slot, on: false, strip };
          updatePanel((current) => ({ ...current, bars: [...current.bars, placed] }));
          rememberRef.current(drag.id);
          setSelected(placed.uid);
          return;
        }
        if (!drag.uid) return;
        updatePanel((current) => ({
          ...current,
          bars: current.bars.map((item) => (item.uid === drag.uid ? { ...item, slot, strip } : item)),
        }));
        setSelected(drag.uid);
        return;
      }

      const rail = railFromPoint(event.clientX, event.clientY);
      if (!rail) return;
      const slot = slotFromPoint(rail.id, event.clientX, drag.modules);
      if (!canPlace(rail, slot, drag.modules, getPanelSnapshot().capacity, drag.uid ?? undefined)) return;

      if (drag.kind === "catalog") {
        const placed: PlacedModule = { uid: crypto.randomUUID(), id: drag.id, slot, on: false };
        setRailsRef.current((current) => current.map((entry) => (entry.id === rail.id ? { ...entry, items: [...entry.items, placed] } : entry)));
        rememberRef.current(drag.id);
        setSelected(placed.uid);
        return;
      }

      if (!drag.uid) return;
      setRailsRef.current((current) => {
        const found = findPlaced(drag.uid!, current);
        if (!found) return current;
        const moved = { ...found.item, slot };
        return current.map((entry) => {
          const without = entry.items.filter((item) => item.uid !== drag.uid);
          if (entry.id === rail.id) return { ...entry, items: [...without, moved] };
          return { ...entry, items: without };
        });
      });
      setSelected(drag.uid);
    }

    function onCancel() {
      dragRef.current = null;
      setGhost(null);
      setPreview(null);
      setBarPreview(null);
    }

    function onKey(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement && target.matches("input, textarea, select")) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === "z") {
        event.preventDefault();
        if (event.shiftKey) redoRef.current();
        else undoRef.current();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && key === "y") {
        event.preventDefault();
        redoRef.current();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && key === "d") {
        event.preventDefault();
        copyRef.current();
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") removeRef.current();
      if (event.key === " " && selectedRef.current && modeRef.current === "modules") {
        event.preventDefault();
        toggleRef.current(selectedRef.current);
      }
      if (event.key === "Escape") {
        setPending(null);
        setRetarget(null);
        setSelected(null);
        setSelectedWire(null);
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function changeCapacity(next: number) {
    if (!Number.isFinite(next) || next < MIN_CAPACITY || next > MAX_CAPACITY) {
      window.alert(`Ширина рейки задаётся от ${MIN_CAPACITY} до ${MAX_CAPACITY} модулей.`);
      return;
    }
    const width = clampCapacity(next);
    const fits = rails.every((rail) =>
      rail.items.every((placed) => {
        const item = CATALOG_BY_ID[placed.id];
        return item ? placed.slot + sizeOf(item).modules <= width : true;
      }),
    ) && bars.every((placed) => {
      const item = CATALOG_BY_ID[placed.id];
      return item ? placed.slot + sizeOf(item).modules <= width : true;
    });
    if (!fits) {
      window.alert("Сначала сдвиньте модули: при такой ширине они не помещаются на рейке.");
      return;
    }
    updatePanel((current) => ({
      ...current,
      capacity: width,
    }));
  }

  function changeRows(next: number) {
    if (!Number.isFinite(next) || next < MIN_RAILS || next > MAX_RAILS) {
      window.alert(`В щите от ${MIN_RAILS} до ${MAX_RAILS} реек.`);
      return;
    }
    const rows = Math.round(next);
    if (rows === rails.length) return;
    if (rows < rails.length) {
      const removed = rails.slice(rows);
      const occupied = removed.some((rail) => rail.items.length > 0);
      if (occupied && !window.confirm("На лишних рейках есть модули. Убрать эти рейки вместе с модулями?")) {
        return;
      }
      const removedIds = removed.flatMap((rail) => rail.items.map((item) => item.uid));
      const before = getPanelSnapshot().combs.length;
      updatePanel((current) => ({
        ...current,
        rails: current.rails.slice(0, rows),
        wires: current.wires.filter((wire) => !removedIds.includes(wire.from.uid) && !removedIds.includes(wire.to.uid)),
      }));
      noticeLostCombs(before);
      return;
    }
    updatePanel((current) => ({
      ...current,
      rails: [...current.rails, ...Array.from({ length: rows - current.rails.length }, () => emptyRail())],
    }));
  }

  function loadSample() {
    const nextRails = [emptyRail(), emptyRail(), emptyRail()];
    const plan = [
      ["ce301", "schneider-mcb-3p", "schneider-iid", "iek-armat-1p", "iek-armat-1p", "uzm50cm"],
      ["wifi-mcb-2p", "abb-esb25", "abb-tl1", "fr9m", "tr330"],
      ["relay-3ph-63a", "tomzn", "abb-odps"],
    ];
    plan.forEach((ids, railIndex) => {
      ids.forEach((id) => {
        const item = CATALOG_BY_ID[id];
        if (!item) return;
        const slot = firstFreeSlot(nextRails[railIndex], sizeOf(item, drawPitch).modules, 18);
        if (slot >= 0) nextRails[railIndex].items.push({ uid: crypto.randomUUID(), id, slot, on: false });
      });
    });
    const meter = nextRails[0].items[0];
    const breaker = nextRails[0].items[1];
    const nextWires: Wire[] = [];
    if (meter && breaker) {
      nextWires.push({
        id: crypto.randomUUID(),
        from: { uid: meter.uid, index: 0 },
        to: { uid: breaker.uid, index: 0 },
        section: 6,
        color: "brown",
        mark: "W1",
      });
      nextWires.push({
        id: crypto.randomUUID(),
        from: { uid: meter.uid, index: 1 },
        to: { uid: breaker.uid, index: 2 },
        section: 6,
        color: "blue",
        mark: "W2",
      });
    }
    for (const id of ["bus-blue", "term-pe"]) {
      const item = CATALOG_BY_ID[id];
      if (!item) continue;
      const slot = firstFreeSlot(nextRails[2], sizeOf(item, drawPitch).modules, 18);
      if (slot >= 0) nextRails[2].items.push({ uid: crypto.randomUUID(), id, slot, on: false });
    }
    updatePanel((current) => ({
      ...current,
      capacity: 18,
      rails: nextRails,
      wires: nextWires,
      combs: [],
      bars: [],
      barLabel: undefined,
      neutralBarLabel: undefined,
    }));
    setSelected(null);
    setSelectedGroup([]);
    setSelectedWire(null);
    setPending(null);
    setRetarget(null);
  }

  function onStageClick(event: React.MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target.closest(".device, .terminal, .rail-meta, button, input, select, textarea")) return;
    const id = pickWireRef.current(event.clientX, event.clientY);
    if (!id) return;
    selectWire(id);
  }

  function renderTerminals(placed: PlacedModule) {
    return terminalsOf(placed.id).map((terminal, terminalIndex) => {
      const end: WireEnd = { uid: placed.uid, index: terminalIndex };
      const active = pending ? sameEnd(pending, end) : false;
      const load = terminalLoads.get(terminalId(end)) ?? 0;
      const style = { left: `${terminal.x * 100}%`, top: `${terminal.y * 100}%` };
      const title = load > 0 ? `${terminal.label} · проводов: ${load}` : `${terminal.label} · свободно`;
      if (mode === "wires") {
        return (
          <button
            key={terminalId(end)}
            type="button"
            className={`terminal ${active ? "active" : ""} ${load > 0 ? "busy" : ""}`}
            data-terminal={terminalId(end)}
            data-count={load || undefined}
            style={style}
            title={title}
            onClick={() => chooseTerminal(end)}
          />
        );
      }
      return (
        <span
          key={terminalId(end)}
          className={`terminal-anchor ${load > 0 ? "occupied" : ""}`}
          data-terminal={terminalId(end)}
          data-count={load || undefined}
          style={style}
          title={title}
        />
      );
    });
  }

  const pendingPoint = pending ? points[terminalId(pending)] : null;
  const pendingSide = pending ? sideOf(pending) : "top";
  const previewPath =
    pending && pendingPoint && cursor
      ? routeWire({ ...pendingPoint, side: pendingSide }, { ...cursor, side: pendingSide === "top" ? "bottom" : "top" }, 0, drawPitch)
      : null;

  return (
    <div className={`app ${toolsOpen ? "phone-tools-open" : ""}`} style={{ ["--module" as string]: `${drawPitch}px` }}>
      <header className="top">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <h1>Электрощит</h1>
        </div>
        <div className="project-bar">
            <label className="project-field">
              <select
                aria-label="Проект"
                value={projectId}
                onChange={(event) => {
                  openProject(event.target.value);
                  setSelected(null);
                  setSelectedGroup([]);
                  setSelectedWire(null);
                  setPending(null);
                  setRetarget(null);
                }}
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="icon-btn"
              aria-label="Новый"
              title="Новый"
              onClick={() => {
                createProject();
                setSelected(null);
                setSelectedWire(null);
                setPending(null);
              }}
            >
              <Icon name="plus" />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Копия"
              title="Копия"
              onClick={() => {
                duplicateProject(projectId);
                setSelected(null);
                setSelectedGroup([]);
                setSelectedWire(null);
                setPending(null);
                setRetarget(null);
              }}
            >
              <Icon name="copy" />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Переименовать"
              title="Переименовать"
              onClick={() => {
                const next = window.prompt("Название проекта", projectName);
                if (next == null) return;
                renameProject(projectId, next);
              }}
            >
              <Icon name="pencil" />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              aria-label="Удалить"
              title="Удалить"
              onClick={() => {
                const last = projects.length <= 1;
                const message = last
                  ? "Это единственный проект. Очистить его содержимое?"
                  : `Удалить проект «${projectName}»?`;
                if (!window.confirm(message)) return;
                deleteProject(projectId);
                setSelected(null);
                setSelectedGroup([]);
                setSelectedWire(null);
                setPending(null);
                setRetarget(null);
              }}
            >
              <Icon name="trash" />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Сохранить файл"
              title="Сохранить файл"
              onClick={() => {
                const file = exportProjectFile();
                if (!file) return;
                const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `${projectName || "щит"}.elektroshit.json`;
                link.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Icon name="save" />
            </button>
            <button type="button" className="icon-btn" aria-label="Открыть файл" title="Открыть файл" onClick={() => fileRef.current?.click()}>
              <Icon name="folder" />
            </button>
            <label>
              <select aria-label="Шаблон" value={templateId} onChange={(event) => setTemplateId(event.target.value)}>
                {SHIELD_TEMPLATES.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
                {userTemplates.map((template) => (
                  <option key={template.id} value={`user:${template.id}`}>
                    {template.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="icon-btn"
              aria-label="Сохранить шаблон"
              title="Сохранить шаблон"
              onClick={() => {
                const next = window.prompt("Название шаблона", projectName);
                if (next == null) return;
                const title = next.trim().slice(0, 64);
                if (!title) return;
                const exists = userTemplates.some((item) => item.name === title);
                if (exists && !window.confirm(`Заменить шаблон «${title}»?`)) return;
                const saved = saveUserTemplate(title, {
                  capacity,
                  rails,
                  wires,
                  combs,
                  bars,
                  barLabel,
                  neutralBarLabel,
                  objectName,
                  address,
                  assembledBy,
                  lengthReserve,
                });
                if (saved) setTemplateId(`user:${saved.id}`);
              }}
            >
              <Icon name="template" />
            </button>
            {templateId.startsWith("user:") ? (
              <button
                type="button"
                className="icon-btn"
                aria-label="Переименовать шаблон"
                title="Переименовать шаблон"
                onClick={() => {
                  const id = templateId.slice(5);
                  const template = userTemplates.find((item) => item.id === id);
                  if (!template) return;
                  const next = window.prompt("Название шаблона", template.name);
                  if (next == null) return;
                  if (!renameUserTemplate(id, next)) window.alert("Такое имя шаблона уже занято или пустое.");
                }}
              >
                <Icon name="pencil" />
              </button>
            ) : null}
            {templateId.startsWith("user:") ? (
              <button
                type="button"
                className="icon-btn danger"
                aria-label="Удалить шаблон"
                title="Удалить шаблон"
                onClick={() => {
                  const id = templateId.slice(5);
                  const template = userTemplates.find((item) => item.id === id);
                  if (!template || !window.confirm(`Удалить шаблон «${template.name}»?`)) return;
                  deleteUserTemplate(id);
                  setTemplateId(SHIELD_TEMPLATES[0]?.id ?? "");
                }}
              >
                <Icon name="trash" />
              </button>
            ) : null}
            <button
              type="button"
              className="icon-btn"
              aria-label="Собрать шаблон"
              title="Собрать шаблон"
              onClick={() => {
                const custom = templateId.startsWith("user:") ? userTemplates.find((item) => item.id === templateId.slice(5)) : null;
                const builtIn = SHIELD_TEMPLATES.find((item) => item.id === templateId);
                const content = custom ? freshContent(custom.content) : builtIn ? buildShieldTemplate(builtIn.id) : null;
                const name = custom?.name ?? builtIn?.name;
                if (!name || !content || !createProjectFromContent(name, content)) {
                  window.alert("Шаблон не собрался. Текущий щит не изменён.");
                  return;
                }
                setSelected(null);
                setSelectedGroup([]);
                setSelectedWire(null);
                setPending(null);
                setRetarget(null);
              }}
            >
              <Icon name="layout" />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Архив"
              title="Архив"
              onClick={() => {
                const archive = exportArchive();
                if (!archive) return;
                const blob = new Blob([JSON.stringify(archive, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = "щиты.elektroshit-archive.json";
                link.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Icon name="archive" />
            </button>
            <button type="button" className="icon-btn" aria-label="Открыть архив" title="Открыть архив" onClick={() => archiveRef.current?.click()}>
              <Icon name="archiveOpen" />
            </button>
            <input
              ref={archiveRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                void file.text().then((text) => {
                  try {
                    const ok = importArchive(JSON.parse(text));
                    if (!ok) window.alert("Этот файл не похож на архив щитов.");
                    else {
                      setSelected(null);
                      setSelectedGroup([]);
                      setSelectedWire(null);
                      setPending(null);
                    }
                  } catch {
                    window.alert("Не удалось прочитать архив щитов.");
                  }
                });
              }}
            />
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                void file.text().then((text) => {
                  try {
                    const ok = importProjectFile(JSON.parse(text));
                    if (!ok) window.alert("Этот файл не похож на проект щита.");
                    else {
                      setSelected(null);
                      setSelectedGroup([]);
                      setSelectedWire(null);
                      setPending(null);
                    }
                  } catch {
                    window.alert("Не удалось прочитать файл проекта.");
                  }
                });
              }}
            />
        </div>
        <div className="toolbar">
          <div className="tool-row tool-row-work">
          <div className="mode-switch" role="group" aria-label="Режим">
            <button type="button" className={`icon-btn ${mode === "modules" ? "active" : ""}`} aria-label="Модули" title="Модули" onClick={() => { setMode("modules"); setJumperMode(false); setPending(null); setRetarget(null); }}>
              <Icon name="grid" />
            </button>
            <button type="button" className={`icon-btn ${mode === "wires" && !jumperMode ? "active" : ""}`} aria-label="Провода" title="Провода" onClick={() => { setMode("wires"); setJumperMode(false); setRetarget(null); setSelected(null); setSelectedGroup([]); }}>
              <Icon name="wire" />
            </button>
            <button
              type="button"
              className={`icon-btn ${jumperMode ? "active" : ""}`}
              aria-label="Перемычка"
              title="Перемычка"
              onClick={() => {
                setMode("wires");
                setJumperMode((value) => !value);
                setPending(null);
                setRetarget(null);
                setSelected(null);
                setSelectedGroup([]);
              }}
            >
              <Icon name="jumper" />
            </button>
          </div>
          <label>
            <select aria-label="Сечение" value={section} onChange={(event) => applyWireStyle(Number(event.target.value), color)}>
              {WIRE_SECTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} мм²
                </option>
              ))}
            </select>
          </label>
          <div className="swatches" role="group" aria-label="Цвет проводника">
            {WIRE_COLORS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`swatch ${color === item.id ? "active" : ""} ${item.stripe ? "pe" : ""}`}
                title={item.name}
                aria-label={item.name}
                style={{ background: item.stripe ? `repeating-linear-gradient(135deg, ${item.stroke} 0 6px, ${item.stripe} 6px 12px)` : item.stroke }}
                onClick={() => applyWireStyle(section, item.id)}
              />
            ))}
          </div>
          <div className="panel-size" title="Ширина и рейки">
            <input
              aria-label="Ширина, мод."
              title="Ширина, мод."
              type="number"
              min={MIN_CAPACITY}
              max={MAX_CAPACITY}
              value={widthEdit ?? String(capacity)}
              onFocus={() => setWidthEdit(String(capacity))}
              onChange={(event) => setWidthEdit(event.target.value)}
              onBlur={() => {
                if (widthEdit != null) changeCapacity(Number(widthEdit));
                setWidthEdit(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
            />
            <span aria-hidden="true">×</span>
            <input
              aria-label="Рейки"
              title="Рейки"
              type="number"
              min={MIN_RAILS}
              max={MAX_RAILS}
              value={rowsEdit ?? String(rails.length || 3)}
              onFocus={() => setRowsEdit(String(rails.length || 3))}
              onChange={(event) => setRowsEdit(event.target.value)}
              onBlur={() => {
                if (rowsEdit != null) changeRows(Number(rowsEdit));
                setRowsEdit(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
            />
          </div>
          <button type="button" className="icon-btn" aria-label="Отменить" title="Отменить" disabled={!canUndo} onClick={undoEdit}>
            <Icon name="undo" />
          </button>
          <button type="button" className="icon-btn" aria-label="Повторить" title="Повторить" disabled={!canRedo} onClick={redoEdit}>
            <Icon name="redo" />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Добавить рейку"
            title="Добавить рейку"
            onClick={() => {
              if (rails.length >= MAX_RAILS) {
                window.alert(`В щите не больше ${MAX_RAILS} реек.`);
                return;
              }
              changeRows(rails.length + 1);
            }}
          >
            <Icon name="rail" />
          </button>
          <button type="button" className="icon-btn catalog-toggle" aria-label={catalogOpen ? "Скрыть каталог" : "Каталог"} title={catalogOpen ? "Скрыть каталог" : "Каталог"} onClick={() => setCatalogOpen((open) => !open)}>
            <Icon name="catalog" />
          </button>
          <button type="button" className="icon-btn tools-toggle" aria-label={toolsOpen ? "Скрыть инструменты" : "Инструменты"} title={toolsOpen ? "Скрыть инструменты" : "Инструменты"} onClick={() => setToolsOpen((open) => !open)}>
            <Icon name="sliders" />
          </button>
          <button type="button" className="icon-btn" aria-label={specOpen ? "Скрыть спецификацию" : "Спецификация"} title={specOpen ? "Скрыть спецификацию" : "Спецификация"} onClick={() => setSpecOpen((open) => !open)}>
            <Icon name="list" />
          </button>
          </div>
          <div className="tool-row tool-row-view">
          <label className="panel-search">
            <input
              type="search"
              aria-label="Поиск по щиту"
              value={panelQuery}
              placeholder="Поиск"
              onChange={(event) => setPanelQuery(event.target.value)}
            />
          </label>
          {searchText ? <p className="search-hits">Найдено: {searchHits}</p> : null}
          <div className="zoom-bar">
            <button type="button" className="icon-btn" aria-label="Мельче" title="Мельче" onClick={() => setZoom((value) => Math.max(0.6, Math.round((value - 0.1) * 10) / 10))}>
              <Icon name="zoomOut" />
            </button>
            <button type="button" className="icon-btn zoom-value" aria-label="Масштаб 100%" title="Масштаб 100%" onClick={() => setZoom(1)}>
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" className="icon-btn" aria-label="Крупнее" title="Крупнее" onClick={() => setZoom((value) => Math.min(1.6, Math.round((value + 0.1) * 10) / 10))}>
              <Icon name="zoomIn" />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Вписать"
              title="Вписать"
              onClick={() => {
                const cabinet = cabinetRef.current;
                if (!cabinet) return;
                const host = cabinet.parentElement;
                const available = (host?.clientWidth ?? cabinet.clientWidth) - 36;
                const next = available / Math.max(capacity * pitch, 1);
                setZoom(Math.min(1.6, Math.max(0.6, Math.round(next * 10) / 10)));
              }}
            >
              <Icon name="fit" />
            </button>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Картинка"
            title="Картинка"
            onClick={() => {
              const stage = stageRef.current;
              if (!stage) return;
              void downloadSchemeImage(stage, `Электрощит · ${projectName}`, `${projectName || "щит"}-схема.png`).catch(() => {
                window.alert("Не удалось сохранить картинку схемы.");
              });
            }}
          >
            <Icon name="image" />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Выгрузить"
            title="Выгрузить"
            onClick={() => {
              const blob = new Blob([specificationCsv(spec, { projectName, objectName, address, assembledBy })], { type: "text/csv;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `${projectName || "щит"}-спецификация.csv`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Icon name="download" />
          </button>
          <button type="button" className="icon-btn" aria-label="Печать" title="Печать" onClick={() => window.print()}>
            <Icon name="printer" />
          </button>
          <button type="button" className="icon-btn" aria-label="Пример" title="Пример" onClick={loadSample}>
            <Icon name="spark" />
          </button>
          <button
            type="button"
            className="icon-btn danger"
            aria-label="Очистить"
            title="Очистить"
            onClick={() => {
              if (!window.confirm("Снять все модули со щита?")) return;
              updatePanel((current) => ({
                ...current,
                rails: current.rails.map((rail) => ({ ...rail, items: [] })),
                wires: [],
                combs: [],
                bars: [],
              }));
              setSelected(null);
              setSelectedWire(null);
              setPending(null);
            }}
          >
            <Icon name="eraser" />
          </button>
          </div>
        </div>
      </header>

      <main className={`layout ${catalogOpen ? "" : "catalog-collapsed"}`}>
        <aside className="catalog">
          <div className="catalog-head">
            <label className="search-field">
              <Icon name="search" />
              <input
                type="search"
                aria-label="Поиск модуля или бренда"
                placeholder="Поиск"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
              />
            </label>
            <div className="filters">
              <button type="button" className={`icon-btn ${catalogShelf === "all" ? "active" : ""}`} aria-label="Весь каталог" title="Весь каталог" onClick={() => setCatalogShelf("all")}>
                <Icon name="catalog" />
              </button>
              <button type="button" className={`icon-btn ${catalogShelf === "fav" ? "active" : ""}`} aria-label="Избранное" title="Избранное" onClick={() => setCatalogShelf("fav")}>
                <Icon name="star" />
              </button>
              <button type="button" className={`icon-btn ${catalogShelf === "recent" ? "active" : ""}`} aria-label="Недавние" title="Недавние" onClick={() => setCatalogShelf("recent")}>
                <Icon name="clock" />
              </button>
              <select
                aria-label="Раздел каталога"
                value={filter}
                onChange={(event) => setFilter(event.target.value as CategoryId)}
              >
                {CATEGORIES.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="catalog-list">
            {visible.length === 0 ? <p>Ничего не найдено.</p> : null}
            {visible.map((item) => (
              <article
                key={item.id}
                className="card"
                onPointerDown={(event) => {
                  if ((event.target as HTMLElement).closest("button")) return;
                  const size = sizeOf(item, drawPitch);
                  beginDrag(
                    event,
                    {
                      kind: "catalog",
                      id: item.id,
                      uid: null,
                      modules: size.modules,
                      boxW: size.boxW,
                      boxH: size.boxH,
                      startX: event.clientX,
                      startY: event.clientY,
                      moved: false,
                      pointerId: event.pointerId,
                    },
                    item,
                  );
                }}
              >
                <Image src={moduleSrc(item)} alt={`${item.brand} ${item.name}`} width={item.w} height={item.h} draggable={false} loading="eager" />
                <div>
                  <h3>{item.name}</h3>
                  <p>
                    {item.brand} · {mountOf(item) === "bar" ? "полоса шин" : `${sizeOf(item).modules} мод.`}
                  </p>
                  <div className="card-actions">
                    <button type="button" className="icon-btn" aria-label="На щит" title="На щит" onClick={() => placeOnFirstRail(item.id)}>
                      <Icon name="plus" />
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${favorites.includes(item.id) ? "active" : ""}`}
                      aria-label={favorites.includes(item.id) ? "В избранном" : "В избранное"}
                      title={favorites.includes(item.id) ? "В избранном" : "В избранное"}
                      aria-pressed={favorites.includes(item.id)}
                      onClick={() => toggleFavorite(item.id)}
                    >
                      <Icon name="star" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </aside>

        <section className="workspace">
          <div className="workspace-bar">
            <p className="stats" title={`Поле ${capacity} × ${rails.length}, модулей ${stats.count}, включено ${stats.on}, проводов ${stats.wires}`}>
              {capacity}×{rails.length} · {stats.count} · {stats.wires}
            </p>
          </div>
          <div className="print-title">
            <p>Электрощит · {projectName}</p>
            {objectName ? <p>Объект: {objectName}</p> : null}
            {address ? <p>Адрес: {address}</p> : null}
            {assembledBy ? <p>Собрал: {assembledBy}</p> : null}
          </div>
          <div className="cabinet" ref={cabinetRef}>
            <div className="cabinet-stage" ref={stageRef} onClick={onStageClick}>
            <svg className="wires" width={stageSize.width || "100%"} height={stageSize.height || "100%"} aria-hidden={wires.length === 0 && !previewPath}>
              <defs>
                <pattern id="wire-pe" patternUnits="userSpaceOnUse" width="10" height="10">
                  <rect width="10" height="10" fill="#f0d24a" />
                  <rect width="5" height="10" fill="#2f9e44" />
                </pattern>
              </defs>
              {wires.map((wire, index) => {
                if (wire.kind === "jumper") return null;
                const from = points[terminalId(wire.from)];
                const to = points[terminalId(wire.to)];
                if (!from || !to) return null;
                const path = routeWire({ ...from, side: sideOf(wire.from) }, { ...to, side: sideOf(wire.to) }, index, drawPitch);
                const paint = colorOf(wire.color);
                const width = strokeWidth(wire.section);
                const stroke = paint.stripe ? "url(#wire-pe)" : paint.stroke;
                return (
                  <g key={wire.id} className={wireClass(wire)}>
                    <path d={path} className="wire-hit" data-wire={wire.id} />
                    <path d={path} className="wire-line" data-wire={wire.id} stroke={stroke} strokeWidth={width} />
                    {activeWire === wire.id ? <path d={path} className="wire-line halo" strokeWidth={width + 4} /> : null}
                  </g>
                );
              })}
              {previewPath && !jumperMode ? (
                <path
                  d={previewPath}
                  className="wire-line preview-wire"
                  stroke={colorOf(color).stripe ? "url(#wire-pe)" : colorOf(color).stroke}
                  strokeWidth={strokeWidth(section)}
                />
              ) : null}
            </svg>
            {rails.map((rail, index) => {
              const used = occupiedModules(rail);
              const railPreview = preview?.railId === rail.id ? preview : null;
              return (
                <div className="rail-row" key={rail.id} style={{ width: capacity * drawPitch }}>
                  <div className="rail-meta">
                    <span title={`Рейка ${index + 1} · занято ${used} из ${capacity}`}>
                      {index + 1} · {used}/{capacity}
                    </span>
                    <input
                      className="rail-label"
                      type="text"
                      maxLength={48}
                      value={rail.label ?? ""}
                      placeholder="Подпись"
                      aria-label={`Подпись рейки ${index + 1}`}
                      onChange={(event) => setRailLabel(rail.id, event.target.value)}
                    />
                    {rails.length > 1 ? (
                      <button
                        type="button"
                        aria-label="Убрать рейку"
                        title="Убрать рейку"
                        onClick={() => {
                          if (rail.items.length && !window.confirm("На рейке есть модули. Убрать рейку вместе с ними?")) return;
                          const before = getPanelSnapshot().combs.length;
                          updatePanel((current) => ({
                            ...current,
                            rails: current.rails.filter((entry) => entry.id !== rail.id),
                            wires: current.wires.filter(
                              (wire) =>
                                !rail.items.some((item) => item.uid === wire.from.uid || item.uid === wire.to.uid),
                            ),
                          }));
                          noticeLostCombs(before);
                          setSelected((current) => (rail.items.some((item) => item.uid === current) ? null : current));
                        }}
                      >
                        <Icon name="trash" />
                      </button>
                    ) : null}
                  </div>
                  <div
                    className={`rail-track ${railPreview ? (railPreview.ok ? "drop-ok" : "drop-bad") : ""}`}
                    data-rail={rail.id}
                    style={{ width: capacity * drawPitch, height: railHeightForPitch(drawPitch) }}
                  >
                    <div className="din" />
                    {rail.items.length === 0 ? <div className="empty-note">Свободно</div> : null}
                    {rail.items.map((placed) => {
                      const item = CATALOG_BY_ID[placed.id];
                      if (!item) return null;
                      const size = sizeOf(item, drawPitch);
                      return (
                        <div
                          key={placed.uid}
                          className="device-wrap"
                          style={{ left: placed.slot * drawPitch, width: size.boxW, height: size.boxH }}
                        >
                          <button
                            type="button"
                            className={`device ${placed.on ? "on" : "off"} ${groupSelected.has(placed.uid) ? "selected" : ""} ${circuitActive && liveCircuit?.modules.has(placed.uid) ? "circuit" : ""} ${circuitActive && !liveCircuit?.modules.has(placed.uid) ? "miss" : ""} ${searchText ? (deviceMatches(placed) ? "found" : "miss") : ""}`}
                            title={`${item.brand} ${item.name}${placed.label ? ` · ${placed.label}` : ""}`}
                            onPointerDown={(event) => {
                              if (mode === "wires") return;
                              event.preventDefault();
                              if (event.shiftKey) {
                                toggleGroupMember(placed.uid);
                                return;
                              }
                              selectOnly(placed.uid);
                              beginDrag(
                                event,
                                {
                                  kind: "device",
                                  id: item.id,
                                  uid: placed.uid,
                                  modules: size.modules,
                                  boxW: size.boxW,
                                  boxH: size.boxH,
                                  startX: event.clientX,
                                  startY: event.clientY,
                                  moved: false,
                                  pointerId: event.pointerId,
                                },
                                item,
                              );
                            }}
                            onClick={() => {
                              if (mode === "wires") {
                                selectOnly(placed.uid);
                              }
                            }}
                          >
                            <Image src={moduleSrc(item)} alt={`${item.brand} ${item.name}`} width={item.w} height={item.h} draggable={false} loading="eager" />
                            {isSwitchable(item) ? <span className="state">{placed.on ? "ВКЛ" : "ВЫКЛ"}</span> : null}
                            {placed.label ? <span className="device-label">{placed.label}</span> : null}
                          </button>
                          {renderTerminals(placed)}
                        </div>
                      );
                    })}
                    {railPreview ? (
                      <div
                        className={`preview ${railPreview.ok ? "" : "bad"}`}
                        style={{ left: railPreview.slot * drawPitch, width: railPreview.boxW, height: railPreview.boxH }}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
            {(["phase", "neutral"] as const).map((strip) => {
              const stripBars = bars.filter((placed) => stripOf(placed) === strip);
              const title = strip === "neutral" ? "Нулевая полоса" : "Фазная полоса";
              return (
                <div className="bar-row" style={{ width: capacity * drawPitch }} key={strip}>
                  <div className="rail-meta">
                    <span title={title}>{strip === "neutral" ? "N" : "L"}</span>
                    <input
                      className="rail-label"
                      type="text"
                      maxLength={48}
                      value={(strip === "neutral" ? neutralBarLabel : barLabel) ?? ""}
                      placeholder="Подпись"
                      aria-label={`Подпись: ${title}`}
                      onChange={(event) => setBarStripLabel(strip, event.target.value)}
                    />
                  </div>
                  <div
                    className={`bar-track ${barPreview?.strip === strip ? (barPreview.ok ? "drop-ok" : "drop-bad") : ""}`}
                    data-strip={strip}
                    style={{ width: capacity * drawPitch }}
                  >
                    {stripBars.length === 0 ? <div className="empty-note">Свободно</div> : null}
                    {stripBars.map((placed) => {
                      const item = CATALOG_BY_ID[placed.id];
                      if (!item) return null;
                      const size = sizeOf(item, drawPitch);
                      return (
                        <div
                          key={placed.uid}
                          className="device-wrap bar-wrap"
                          style={{ left: placed.slot * drawPitch, width: size.boxW, height: size.boxH }}
                        >
                          <button
                            type="button"
                            className={`device ${groupSelected.has(placed.uid) ? "selected" : ""} ${circuitActive && liveCircuit?.modules.has(placed.uid) ? "circuit" : ""} ${circuitActive && !liveCircuit?.modules.has(placed.uid) ? "miss" : ""} ${searchText ? (deviceMatches(placed) ? "found" : "miss") : ""}`}
                            title={`${item.brand} ${item.name}${placed.label ? ` · ${placed.label}` : ""}`}
                            onPointerDown={(event) => {
                              if (mode === "wires") return;
                              event.preventDefault();
                              selectOnly(placed.uid);
                              beginDrag(
                                event,
                                {
                                  kind: "device",
                                  id: item.id,
                                  uid: placed.uid,
                                  modules: size.modules,
                                  boxW: size.boxW,
                                  boxH: size.boxH,
                                  startX: event.clientX,
                                  startY: event.clientY,
                                  moved: false,
                                  pointerId: event.pointerId,
                                },
                                item,
                              );
                            }}
                          >
                            <Image src={moduleSrc(item)} alt={`${item.brand} ${item.name}`} width={item.w} height={item.h} draggable={false} loading="eager" />
                            {placed.label ? <span className="device-label">{placed.label}</span> : null}
                          </button>
                          {renderTerminals(placed)}
                        </div>
                      );
                    })}
                    {barPreview?.strip === strip ? (
                      <div
                        className={`preview ${barPreview.ok ? "" : "bad"}`}
                        style={{ left: barPreview.slot * drawPitch, width: barPreview.boxW, height: barPreview.boxH }}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
            <svg className="jumpers" width={stageSize.width || "100%"} height={stageSize.height || "100%"} aria-hidden={wires.length === 0}>
              {wires.map((wire, index) => {
                const from = points[terminalId(wire.from)];
                const to = points[terminalId(wire.to)];
                if (!from || !to || !wire.mark) return null;
                if (wire.kind === "jumper") {
                  return (
                    <text key={`${wire.id}-mark`} className={circuitActive && !liveCircuit?.wires.has(wire.id) ? "wire-mark dim" : "wire-mark"} x={(from.x + to.x) / 2} y={(from.y + to.y) / 2 - 6} textAnchor="middle">
                      {wire.mark}
                    </text>
                  );
                }
                const route = wireRoutePoints({ ...from, side: sideOf(wire.from) }, { ...to, side: sideOf(wire.to) }, index, drawPitch);
                const markAt = route[Math.floor(route.length / 2)];
                if (!markAt) return null;
                return (
                  <text key={`${wire.id}-mark`} className={circuitActive && !liveCircuit?.wires.has(wire.id) ? "wire-mark dim" : "wire-mark"} x={markAt.x} y={markAt.y - 6} textAnchor="middle">
                    {wire.mark}
                  </text>
                );
              })}
              {jumperMode && pendingPoint && cursor ? (
                <path
                  d={jumperPath(pendingPoint, cursor)}
                  className="wire-line preview-wire"
                  stroke={colorOf(color).stripe ? "#c6a012" : colorOf(color).stroke}
                  strokeWidth={strokeWidth(section)}
                />
              ) : null}
              {wires.map((wire) => {
                if (wire.kind !== "jumper") return null;
                const from = points[terminalId(wire.from)];
                const to = points[terminalId(wire.to)];
                if (!from || !to) return null;
                const path = jumperPath(from, to);
                const paint = colorOf(wire.color);
                const stroke = paint.stripe ? "#c6a012" : paint.stroke;
                return (
                  <g key={wire.id} className={wireClass(wire)}>
                    <path d={path} className="wire-hit" data-wire={wire.id} />
                    <path d={path} className="wire-line jumper-line" data-wire={wire.id} stroke={stroke} strokeWidth={strokeWidth(wire.section)} />
                    {activeWire === wire.id ? <path d={path} className="wire-line halo" strokeWidth={strokeWidth(wire.section) + 4} /> : null}
                  </g>
                );
              })}
              {combs.map((comb) => {
                const combPoints = comb.ends.map((end) => points[terminalId(end)]);
                if (combPoints.some((point) => !point)) return null;
                const pole = combPoleOf(
                  [...rails.flatMap((rail) => rail.items)].find((item) => item.uid === comb.ends[0]?.uid)?.id ?? "",
                  comb.ends[0]?.index ?? 0,
                );
                const lift = 12 + pole * 6;
                const path = combPath(combPoints as Point[], lift);
                const paint = colorOf(comb.color);
                const stroke = paint.stripe ? "#c6a012" : paint.stroke;
                const onCircuit = Boolean(liveCircuit?.combs.has(comb.id));
                const found = Boolean(searchText) && ((comb.mark ?? "").toLocaleLowerCase("ru").includes(searchText) || comb.ends.some((end) => {
                  const placed = [...rails.flatMap((rail) => rail.items), ...bars].find((item) => item.uid === end.uid);
                  return placed ? deviceMatches(placed) : false;
                }));
                const missed = Boolean(searchText) && !found;
                const className = ["wire", activeWire === comb.id ? "selected" : "", onCircuit || found ? "circuit" : "", (circuitActive && !onCircuit) || missed ? "dim" : ""].filter(Boolean).join(" ");
                return (
                  <g key={comb.id} className={className}>
                    <path d={path} className="wire-hit" data-wire={comb.id} />
                    <path d={path} className="wire-line comb-line" data-wire={comb.id} stroke={stroke} strokeWidth={strokeWidth(comb.section)} />
                    {activeWire === comb.id ? <path d={path} className="wire-line halo" strokeWidth={strokeWidth(comb.section) + 4} /> : null}
                    {comb.mark ? (
                      <text className={circuitActive && !onCircuit ? "wire-mark dim" : "wire-mark"} x={combPoints[0]!.x} y={Math.min(...combPoints.map((point) => point!.y)) - lift - 6} textAnchor="middle">
                        {comb.mark}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
            </div>
          </div>

          {selectedWireData ? (
            <div className="inspector">
              <strong>
                <Icon name={selectedWireData.kind === "jumper" ? "jumper" : "wire"} />
                {selectedWireData.kind === "jumper" ? "Перемычка" : "Провод"}
              </strong>
              <span>
                {describeEnd(selectedWireData.from, rails, bars)} → {describeEnd(selectedWireData.to, rails, bars)}
              </span>
              <button type="button" className={`icon-btn ${retarget === "from" ? "active" : ""}`} aria-label="Перенести начало" title="Перенести начало" onClick={() => startRetarget("from")}>
                <Icon name="move" />
              </button>
              <button type="button" className={`icon-btn ${retarget === "to" ? "active" : ""}`} aria-label="Перенести конец" title="Перенести конец" onClick={() => startRetarget("to")}>
                <Icon name="move" />
              </button>
              <label className="label-field">
                Марка
                <input
                  type="text"
                  maxLength={32}
                  value={selectedWireData.mark ?? ""}
                  placeholder="W1 или назначение"
                  onChange={(event) => {
                    const mark = event.target.value.slice(0, 32);
                    updatePanel(
                      (current) => ({
                        ...current,
                        wires: current.wires.map((wire) => {
                          if (wire.id !== selectedWireData.id) return wire;
                          const next = { ...wire };
                          if (mark.trim()) next.mark = mark;
                          else delete next.mark;
                          return next;
                        }),
                      }),
                      { coalesce: `wire-mark:${selectedWireData.id}` },
                    );
                  }}
                />
              </label>
              <label>
                Сечение
                <select
                  value={selectedWireData.section}
                  onChange={(event) => applyWireStyle(Number(event.target.value), selectedWireData.color)}
                >
                  {WIRE_SECTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value} мм²
                    </option>
                  ))}
                </select>
              </label>
              <div className="swatches" role="group" aria-label="Цвет выбранного провода">
                {WIRE_COLORS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`swatch ${selectedWireData.color === item.id ? "active" : ""} ${item.stripe ? "pe" : ""}`}
                    title={item.name}
                    aria-label={item.name}
                    style={{ background: item.stripe ? `repeating-linear-gradient(135deg, ${item.stroke} 0 6px, ${item.stripe} 6px 12px)` : item.stroke }}
                    onClick={() => applyWireStyle(selectedWireData.section, item.id)}
                  />
                ))}
              </div>
              <span className="spacer" />
              <button
                type="button"
                className="icon-btn danger"
                aria-label="Удалить провод"
                title="Удалить провод"
                onClick={() => {
                  setWires((current) => current.filter((wire) => wire.id !== selectedWireData.id));
                  setSelectedWire(null);
                }}
              >
                <Icon name="trash" />
              </button>
            </div>
          ) : null}

          {selectedCombData ? (
            <div className="inspector">
              <strong>
                <Icon name="comb" />
                Гребёнка
              </strong>
              <span>
                {selectedCombData.ends.length} автомата
              </span>
              <label className="label-field">
                Марка
                <input
                  type="text"
                  maxLength={32}
                  value={selectedCombData.mark ?? ""}
                  placeholder="C1"
                  onChange={(event) => {
                    const mark = event.target.value.slice(0, 32);
                    updatePanel(
                      (current) => ({
                        ...current,
                        combs: current.combs.map((comb) => {
                          if (comb.id !== selectedCombData.id) return comb;
                          const next = { ...comb };
                          if (mark.trim()) next.mark = mark;
                          else delete next.mark;
                          return next;
                        }),
                      }),
                      { coalesce: `comb-mark:${selectedCombData.id}` },
                    );
                  }}
                />
              </label>
              <label>
                Сечение
                <select
                  value={selectedCombData.section}
                  onChange={(event) => {
                    const nextSection = Number(event.target.value);
                    updatePanel((current) => ({
                      ...current,
                      combs: current.combs.map((comb) => (comb.id === selectedCombData.id ? { ...comb, section: nextSection } : comb)),
                    }));
                    setSection(nextSection);
                  }}
                >
                  {WIRE_SECTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value} мм²
                    </option>
                  ))}
                </select>
              </label>
              <div className="swatches" role="group" aria-label="Цвет выбранной гребёнки">
                {WIRE_COLORS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`swatch ${selectedCombData.color === item.id ? "active" : ""} ${item.stripe ? "pe" : ""}`}
                    title={item.name}
                    aria-label={item.name}
                    style={{ background: item.stripe ? `repeating-linear-gradient(135deg, ${item.stroke} 0 6px, ${item.stripe} 6px 12px)` : item.stroke }}
                    onClick={() => {
                      updatePanel((current) => ({
                        ...current,
                        combs: current.combs.map((comb) => (comb.id === selectedCombData.id ? { ...comb, color: item.id } : comb)),
                      }));
                      setColor(item.id);
                    }}
                  />
                ))}
              </div>
              <span className="spacer" />
              <button
                type="button"
                className="icon-btn danger"
                aria-label="Удалить гребёнку"
                title="Удалить гребёнку"
                onClick={() => {
                  updatePanel((current) => ({ ...current, combs: current.combs.filter((comb) => comb.id !== selectedCombData.id) }));
                  setSelectedWire(null);
                }}
              >
                <Icon name="trash" />
              </button>
            </div>
          ) : null}

          {selectedFound && !selectedWireData && !selectedCombData ? (
            <div className="inspector">
              <strong>
                {CATALOG_BY_ID[selectedFound.item.id]?.brand} {CATALOG_BY_ID[selectedFound.item.id]?.name}
              </strong>
              <span>
                {selectedFound.onBar
                  ? selectedFound.item.strip === "neutral"
                    ? "Нулевая полоса"
                    : "Фазная полоса"
                  : `${selectedFound.item.on ? "Включён" : "Выключен"} · ${sizeOf(CATALOG_BY_ID[selectedFound.item.id]).modules} мод.`}
                {selectedGroup.length > 1 ? ` · в ряду ${selectedGroup.length}` : ""}
              </span>
              <label className="label-field">
                Подпись
                <input
                  type="text"
                  maxLength={48}
                  value={selectedFound.item.label ?? ""}
                  placeholder="Цепь или название"
                  onChange={(event) => setModuleLabel(selectedFound.item.uid, event.target.value)}
                />
              </label>
              {CATALOG_BY_ID[selectedFound.item.id] && ratedModule(CATALOG_BY_ID[selectedFound.item.id]) ? (
                <label className="label-field">
                  Ток, А
                  <input
                    type="number"
                    min={1}
                    max={250}
                    value={selectedFound.item.amps ?? ""}
                    placeholder="А"
                    aria-label="Ток автомата"
                    onChange={(event) => setModuleAmps(selectedFound.item.uid, event.target.value)}
                  />
                </label>
              ) : null}
              {selectedGroup.length > 1 ? (
                <button type="button" className="icon-btn" aria-label="Гребёнка" title="Гребёнка" onClick={placeComb}>
                  <Icon name="comb" />
                </button>
              ) : null}
              <span className="spacer" />
              <button type="button" className="icon-btn" aria-label={selectedGroup.length > 1 ? "Копировать ряд" : "Копировать"} title={selectedGroup.length > 1 ? "Копировать ряд" : "Копировать"} onClick={copySelected}>
                <Icon name="copy" />
              </button>
              {CATALOG_BY_ID[selectedFound.item.id] && isSwitchable(CATALOG_BY_ID[selectedFound.item.id]) ? (
                <button type="button" className="icon-btn" aria-label={selectedFound.item.on ? "Выключить" : "Включить"} title={selectedFound.item.on ? "Выключить" : "Включить"} onClick={() => toggle(selectedFound.item.uid)}>
                  <Icon name="power" />
                </button>
              ) : null}
              <button type="button" className="icon-btn danger" aria-label={selectedGroup.length > 1 ? "Снять ряд" : selectedFound.onBar ? "Снять с полосы" : "Снять с рейки"} title={selectedGroup.length > 1 ? "Снять ряд" : selectedFound.onBar ? "Снять с полосы" : "Снять с рейки"} onClick={removeSelected}>
                <Icon name="trash" />
              </button>
            </div>
          ) : null}

          <section className={`spec-panel ${specOpen ? "" : "closed"}`}>
            <h2>
              <Icon name="list" />
              Спецификация
            </h2>
            <div className="passport-fields">
              <label>
                Объект
                <input type="text" maxLength={80} value={objectName ?? ""} onChange={(event) => setPassport("objectName", event.target.value)} />
              </label>
              <label>
                Адрес
                <input type="text" maxLength={80} value={address ?? ""} onChange={(event) => setPassport("address", event.target.value)} />
              </label>
              <label>
                Собрал
                <input type="text" maxLength={80} value={assembledBy ?? ""} onChange={(event) => setPassport("assembledBy", event.target.value)} />
              </label>
              <label>
                Запас длины, %
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={lengthReserve ?? 0}
                  onChange={(event) =>
                    updatePanel((current) => ({ ...current, lengthReserve: Number(event.target.value) }), { coalesce: "length-reserve" })
                  }
                />
              </label>
            </div>
            <div className="spec-filters">
              <label>
                Рейка
                <select value={specRail} onChange={(event) => setSpecRail(event.target.value)}>
                  <option value="all">Все рейки</option>
                  {rails.map((rail, index) => (
                    <option key={rail.id} value={rail.id}>
                      Рейка {index + 1}
                    </option>
                  ))}
                  <option value="bar-phase">Фазная полоса</option>
                  <option value="bar-neutral">Нулевая полоса</option>
                </select>
              </label>
              <label>
                Цепь
                <input type="search" value={specCircuit} placeholder="Марка или подпись" onChange={(event) => setSpecCircuit(event.target.value)} />
              </label>
            </div>
            <h3>Рейки</h3>
            <table>
              <thead>
                <tr>
                  <th>Место</th>
                  <th>Подпись</th>
                  <th>Занято</th>
                  <th>Свободно</th>
                </tr>
              </thead>
              <tbody>
                {spec.railRows.map((row) => (
                  <tr key={row.title}>
                    <td>{row.title}</td>
                    <td>{row.label}</td>
                    <td>{row.used}</td>
                    <td>{row.free}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h3>Модули</h3>
            {spec.moduleRows.length === 0 ? (
              <p>На щите пока нет модулей.</p>
            ) : specRail === "all" && !circuitText ? (
              <table>
                <thead>
                  <tr>
                    <th>Модуль</th>
                    <th>Бренд</th>
                    <th>Кол-во</th>
                  </tr>
                </thead>
                <tbody>
                  {spec.moduleRows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.name}</td>
                      <td>{row.brand}</td>
                      <td>{row.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Модуль</th>
                    <th>Подпись</th>
                    <th>Место</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...rails.flatMap((rail, index) => rail.items.filter((item) => moduleVisible(item, rail.id)).map((item) => ({ item, place: `Рейка ${index + 1}` }))),
                    ...bars.filter((item) => moduleVisible(item, stripOf(item) === "neutral" ? "bar-neutral" : "bar-phase")).map((item) => ({ item, place: stripOf(item) === "neutral" ? "Нулевая полоса" : "Фазная полоса" })),
                  ].map(({ item, place }) => {
                    const catalog = CATALOG_BY_ID[item.id];
                    return (
                      <tr key={item.uid}>
                        <td>{catalog ? `${catalog.brand} ${catalog.name}` : "Модуль"}</td>
                        <td>{item.label || "—"}</td>
                        <td>{place}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            <h3>Провода</h3>
            <p className="spec-note">Длина примерная, по схеме: 18 мм на модуль и 0,1 м на подключение. Запас длины: {spec.lengthReserve}%.</p>
            {visibleWireRows.length === 0 && visibleJumperRows.length === 0 ? (
              <p>Провода ещё не проведены.</p>
            ) : (
              <>
                {visibleWireRows.length === 0 ? <p>Провода ещё не проведены.</p> : (
                  <table>
                    <thead>
                      <tr>
                        <th>Марка</th>
                        <th>Сечение</th>
                        <th>Цвет</th>
                        <th>Длина</th>
                        <th>С запасом</th>
                        <th>Откуда</th>
                        <th>Куда</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleWireRows.map((row) => (
                        <tr key={row.id}>
                          <td>{row.mark}</td>
                          <td>{row.section} мм²</td>
                          <td>{row.colorName}</td>
                          <td>{row.meters == null ? "—" : formatMeters(row.meters)}</td>
                          <td>{row.reserved == null ? "—" : formatMeters(row.reserved)}</td>
                          <td>{row.from}</td>
                          <td>{row.to}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <h3>Перемычки</h3>
                <p className="spec-note">Длина перемычки: расстояние между клеммами и 0,05 м на подключение.</p>
                {visibleJumperRows.length === 0 ? (
                  <p>Перемычки ещё не поставлены.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Марка</th>
                        <th>Сечение</th>
                        <th>Цвет</th>
                        <th>Длина</th>
                        <th>С запасом</th>
                        <th>Откуда</th>
                        <th>Куда</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleJumperRows.map((row) => (
                        <tr key={row.id}>
                          <td>{row.mark}</td>
                          <td>{row.section} мм²</td>
                          <td>{row.colorName}</td>
                          <td>{row.meters == null ? "—" : formatMeters(row.meters)}</td>
                          <td>{row.reserved == null ? "—" : formatMeters(row.reserved)}</td>
                          <td>{row.from}</td>
                          <td>{row.to}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <h3>Гребёнки</h3>
                <p className="spec-note">Длина гребёнки: пролёт по автоматам, зубья к клеммам и запас на подключение.</p>
                {visibleCombRows.length === 0 ? (
                  <p>Гребёнки ещё не поставлены.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Марка</th>
                        <th>Сечение</th>
                        <th>Цвет</th>
                        <th>Длина</th>
                        <th>С запасом</th>
                        <th>Откуда</th>
                        <th>Куда</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleCombRows.map((row) => (
                        <tr key={row.id}>
                          <td>{row.mark}</td>
                          <td>{row.section} мм²</td>
                          <td>{row.colorName}</td>
                          <td>{row.meters == null ? "—" : formatMeters(row.meters)}</td>
                          <td>{row.reserved == null ? "—" : formatMeters(row.reserved)}</td>
                          <td>{row.from}</td>
                          <td>{row.to}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <h3>Кабельный журнал</h3>
                {visibleJournalRows.length === 0 ? (
                  <p>В журнале пока нет записей.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Марка</th>
                        <th>Вид</th>
                        <th>Сечение</th>
                        <th>Цвет</th>
                        <th>Длина</th>
                        <th>С запасом</th>
                        <th>Откуда</th>
                        <th>Куда</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleJournalRows.map((row) => (
                        <tr key={row.id}>
                          <td>{row.mark}</td>
                          <td>{row.kind === "jumper" ? "Перемычка" : row.kind === "comb" ? "Гребёнка" : "Провод"}</td>
                          <td>{row.section} мм²</td>
                          <td>{row.colorName}</td>
                          <td>{row.meters == null ? "—" : formatMeters(row.meters)}</td>
                          <td>{row.reserved == null ? "—" : formatMeters(row.reserved)}</td>
                          <td>{row.from}</td>
                          <td>{row.to}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <h3>Итого проводов</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Сечение</th>
                      <th>Цвет</th>
                      <th>Кол-во</th>
                      <th>Длина с запасом</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spec.wireTotals.map((row) => (
                      <tr key={row.key}>
                        <td>{row.section} мм²</td>
                        <td>{row.colorName}</td>
                        <td>{row.count}</td>
                        <td>{formatMeters(row.meters)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={3}>Всего по схеме</td>
                      <td>{formatMeters(spec.totalMeters)}</td>
                    </tr>
                    <tr>
                      <td colSpan={3}>Всего с запасом</td>
                      <td>{formatMeters(spec.totalReserved)}</td>
                    </tr>
                  </tbody>
                </table>
              </>
            )}
          </section>

          <section className="print-pack">
            <h2>Печатный комплект</h2>
            <p>Проект: {projectName}</p>
            {objectName ? <p>Объект: {objectName}</p> : null}
            {address ? <p>Адрес: {address}</p> : null}
            {assembledBy ? <p>Собрал: {assembledBy}</p> : null}
            <p>Запас длины: {spec.lengthReserve}%. По схеме {formatMeters(spec.totalMeters)}, с запасом {formatMeters(spec.totalReserved)}.</p>
            <h3>Кабельный журнал</h3>
            {spec.journalRows.length === 0 ? (
              <p>В журнале пока нет записей.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Марка</th>
                    <th>Вид</th>
                    <th>Сечение</th>
                    <th>Цвет</th>
                    <th>Длина</th>
                    <th>С запасом</th>
                    <th>Откуда</th>
                    <th>Куда</th>
                  </tr>
                </thead>
                <tbody>
                  {spec.journalRows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.mark}</td>
                      <td>{row.kind === "jumper" ? "Перемычка" : row.kind === "comb" ? "Гребёнка" : "Провод"}</td>
                      <td>{row.section} мм²</td>
                      <td>{row.colorName}</td>
                      <td>{row.meters == null ? "—" : formatMeters(row.meters)}</td>
                      <td>{row.reserved == null ? "—" : formatMeters(row.reserved)}</td>
                      <td>{row.from}</td>
                      <td>{row.to}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <h3>Ошибки проверки</h3>
            {checkErrors.length === 0 ? (
              <p>Ошибок нет.</p>
            ) : (
              <ul>
                {checkErrors.map((check) => (
                  <li key={check.id} className="error">{check.text}</li>
                ))}
              </ul>
            )}
            <h3>Заметки проверки</h3>
            {checkNotes.length === 0 ? (
              <p>Заметок нет.</p>
            ) : (
              <ul>
                {checkNotes.map((check) => (
                  <li key={check.id} className="note">{check.text}</li>
                ))}
              </ul>
            )}
          </section>

          <section className={`check-panel scheme-panel ${specOpen ? "" : "closed"}`}>
            <h2>
              <Icon name="copy" />
              Сравнение проектов
            </h2>
            <label className="panel-search">
              <select aria-label="Сравнить с" value={compareId} onChange={(event) => setCompareId(event.target.value)}>
                <option value="">Сравнить с</option>
                {projects.filter((project) => project.id !== projectId).map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
            {compareId ? <CompareNote current={{ rails, wires, bars, combs }} other={projectContent(compareId)} /> : null}
          </section>

          <section className={`check-panel scheme-panel ${specOpen ? "" : "closed"}`}>
            <h2>
              <Icon name="wire" />
              Цепи и однолинейная схема
            </h2>
            <h3>Сводка групп</h3>
            {circuitRows.length === 0 ? (
              <p>Автоматов и УЗО с подписью или проводами пока нет.</p>
            ) : (
              <ul>
                {circuitRows.map((row) => (
                  <li key={row.id}>
                    {row.title}: {row.marks.length > 0 ? row.marks.join(", ") : "без проводов"}
                    {row.sections.length > 0 ? ` · ${row.sections.join(", ")} мм²` : ""}
                    {row.rated != null ? ` · ${row.rated} А` : ""}
                    {row.path.length > 1 ? ` · ${row.path.join(" → ")}` : ""}
                  </li>
                ))}
              </ul>
            )}
            <h3>Подсказка по сечению</h3>
            {sectionHints.length === 0 ? (
              <p>К автоматам провода ещё не подключены.</p>
            ) : (
              <ul>
                {sectionHints.map((hint) => (
                  <li key={hint.id}>{hint.text}</li>
                ))}
              </ul>
            )}
            <h3>Однолинейная схема</h3>
            <div className="single-line">
              {circuitRows.length === 0 ? (
                <p>Цепей пока нет.</p>
              ) : (
                <ul>
                  {circuitRows.map((row) => (
                    <li key={row.id}>
                      {row.path.length > 0 ? row.path.join(" → ") : row.title}
                      {row.rated != null ? ` · ${row.rated} А` : ""}
                      {row.marks.length > 0 ? ` · ${row.marks.join(", ")}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className={`check-panel ${specOpen ? "" : "closed"}`}>
            <h2>
              <Icon name="list" />
              Проверка схемы
            </h2>
            <h3>Ошибки</h3>
            {checkErrors.length === 0 ? (
              <p>Ошибок нет.</p>
            ) : (
              <ul>
                {checkErrors.map((check) => (
                  <li key={check.id} className="error">{check.text}</li>
                ))}
              </ul>
            )}
            <h3>Заметки</h3>
            {checkNotes.length === 0 ? (
              <p>Заметок нет.</p>
            ) : (
              <ul>
                {checkNotes.map((check) => (
                  <li key={check.id} className="note">{check.text}</li>
                ))}
              </ul>
            )}
          </section>
        </section>
      </main>

      {ghost ? (
        <div className="ghost" style={{ left: ghost.x - ghost.boxW / 2, top: ghost.y - ghost.boxH / 2, width: ghost.boxW, height: ghost.boxH }}>
          <Image src={moduleSrc(ghost.item)} alt="" width={ghost.item.w} height={ghost.item.h} draggable={false} />
        </div>
      ) : null}
    </div>
  );
}
