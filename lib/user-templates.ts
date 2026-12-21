import { sanitizePanel, type PanelContent } from "@/lib/panel-store";

const KEY = "elektroshit-user-templates-v1";
const EVENT = "elektroshit-user-templates";
const EMPTY: UserTemplate[] = [];

export type UserTemplate = {
  id: string;
  name: string;
  content: PanelContent;
};

let cache = { raw: "", list: EMPTY };

function parse(raw: string): UserTemplate[] {
  try {
    const saved = JSON.parse(raw) as unknown;
    if (!Array.isArray(saved)) return EMPTY;
    const list = saved.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const item = entry as { id?: unknown; name?: unknown; content?: unknown };
      if (typeof item.id !== "string" || !item.id || typeof item.name !== "string" || !item.content || typeof item.content !== "object") return [];
      const name = item.name.trim().slice(0, 64);
      if (!name) return [];
      return [{ id: item.id, name, content: sanitizePanel(item.content as Parameters<typeof sanitizePanel>[0]) }];
    });
    return list.length > 0 ? list : EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(list: UserTemplate[]) {
  const raw = JSON.stringify(list);
  localStorage.setItem(KEY, raw);
  cache = { raw, list: list.length > 0 ? list : EMPTY };
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeUserTemplates(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function userTemplatesSnapshot() {
  const raw = localStorage.getItem(KEY) || "[]";
  if (cache.raw !== raw) cache = { raw, list: parse(raw) };
  return cache.list;
}

export function serverUserTemplates() {
  return EMPTY;
}

export function saveUserTemplate(name: string, content: PanelContent) {
  const title = name.trim().slice(0, 64);
  if (!title) return null;
  const list = [...userTemplatesSnapshot()];
  const existing = list.find((item) => item.name === title);
  const next: UserTemplate = {
    id: existing?.id ?? crypto.randomUUID(),
    name: title,
    content: sanitizePanel(content),
  };
  write(existing ? list.map((item) => (item.id === existing.id ? next : item)) : [...list, next]);
  return next;
}

export function deleteUserTemplate(id: string) {
  write(userTemplatesSnapshot().filter((item) => item.id !== id));
}

export function renameUserTemplate(id: string, name: string) {
  const title = name.trim().slice(0, 64);
  if (!title) return false;
  const list = userTemplatesSnapshot();
  if (!list.some((item) => item.id === id)) return false;
  if (list.some((item) => item.id !== id && item.name === title)) return false;
  write(list.map((item) => (item.id === id ? { ...item, name: title } : item)));
  return true;
}

export function freshContent(content: PanelContent): PanelContent {
  const source = sanitizePanel(content);
  const uidMap = new Map<string, string>();
  const railMap = new Map<string, string>();
  const remap = (uid: string) => {
    const next = uidMap.get(uid) ?? crypto.randomUUID();
    uidMap.set(uid, next);
    return next;
  };
  const rails = source.rails.map((rail) => {
    const id = crypto.randomUUID();
    railMap.set(rail.id, id);
    return {
      ...rail,
      id,
      items: rail.items.map((item) => ({ ...item, uid: remap(item.uid) })),
    };
  });
  const bars = source.bars.map((item) => ({ ...item, uid: remap(item.uid) }));
  const wires = source.wires.map((wire) => ({
    ...wire,
    id: crypto.randomUUID(),
    from: { ...wire.from, uid: remap(wire.from.uid) },
    to: { ...wire.to, uid: remap(wire.to.uid) },
  }));
  const combs = source.combs.map((comb) => ({
    ...comb,
    id: crypto.randomUUID(),
    railId: railMap.get(comb.railId) ?? comb.railId,
    ends: comb.ends.map((end) => ({ ...end, uid: remap(end.uid) })),
  }));
  return sanitizePanel({ ...source, rails, bars, wires, combs });
}
