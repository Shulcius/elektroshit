import type { ReactNode } from "react";

export type IconName =
  | "plus"
  | "copy"
  | "pencil"
  | "trash"
  | "save"
  | "folder"
  | "layout"
  | "archive"
  | "archiveOpen"
  | "grid"
  | "wire"
  | "jumper"
  | "undo"
  | "redo"
  | "rail"
  | "catalog"
  | "sliders"
  | "list"
  | "search"
  | "zoomOut"
  | "zoomIn"
  | "fit"
  | "image"
  | "download"
  | "printer"
  | "spark"
  | "eraser"
  | "star"
  | "power"
  | "move"
  | "clock"
  | "comb"
  | "template";

const paths: Record<IconName, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  copy: (
    <>
      <rect x="8" y="8" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </>
  ),
  pencil: <path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4" />,
  trash: (
    <>
      <path d="M5 7h14M10 7V5h4v2M8 7v12h8V7" />
    </>
  ),
  save: (
    <>
      <path d="M5 5h11l3 3v11H5z" />
      <path d="M8 5v5h7V5M8 19v-6h8v6" />
    </>
  ),
  folder: <path d="M4 7h6l2 2h8v10H4z" />,
  layout: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 9h16M9 9v11" />
    </>
  ),
  archive: (
    <>
      <path d="M4 7h16v3H4zM6 10v9h12v-9" />
      <path d="M10 14h4" />
    </>
  ),
  archiveOpen: (
    <>
      <path d="M4 8h16l-1.5 11h-13z" />
      <path d="M8 8V6h8v2" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <rect x="14" y="14" width="6" height="6" rx="1" />
    </>
  ),
  wire: <path d="M4 16c4 0 4-8 8-8s4 8 8 8" />,
  jumper: (
    <>
      <path d="M5 12h14" />
      <circle cx="5" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </>
  ),
  undo: <path d="M8 8H4v4M4 12a8 8 0 1 0 2.3-5.6" />,
  redo: <path d="M16 8h4v4M20 12a8 8 0 1 1-2.3-5.6" />,
  rail: (
    <>
      <path d="M4 8h16M4 16h16" />
      <path d="M8 8v8M16 8v8" />
    </>
  ),
  catalog: (
    <>
      <path d="M5 5h6v14H5zM13 5h6v14h-6z" />
    </>
  ),
  sliders: (
    <>
      <path d="M5 7h14M5 12h14M5 17h14" />
      <circle cx="9" cy="7" r="1.6" />
      <circle cx="15" cy="12" r="1.6" />
      <circle cx="11" cy="17" r="1.6" />
    </>
  ),
  list: (
    <>
      <path d="M9 7h11M9 12h11M9 17h11" />
      <path d="M5 7h.01M5 12h.01M5 17h.01" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M16 16l4 4" />
    </>
  ),
  zoomOut: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M8 11h6M16 16l4 4" />
    </>
  ),
  zoomIn: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M11 8v6M8 11h6M16 16l4 4" />
    </>
  ),
  fit: <path d="M5 9V5h4M15 5h4v4M19 15v4h-4M9 19H5v-4" />,
  image: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M8 15l3-3 2 2 3-4 3 5" />
      <circle cx="9" cy="9" r="1.2" />
    </>
  ),
  download: (
    <>
      <path d="M12 5v10M8 11l4 4 4-4" />
      <path d="M5 19h14" />
    </>
  ),
  printer: (
    <>
      <path d="M7 8V4h10v4" />
      <rect x="5" y="8" width="14" height="8" rx="1.5" />
      <path d="M7 16h10v4H7z" />
    </>
  ),
  spark: <path d="M12 3l1.6 5.2L19 10l-5.4 1.8L12 17l-1.6-5.2L5 10l5.4-1.8z" />,
  eraser: <path d="M4 15l7-7 6 6-4 4H8zM13 18h7" />,
  star: <path d="M12 4l2.2 4.6 5 .7-3.6 3.5.9 5L12 15.8 7.5 17.8l.9-5L4.8 9.3l5-.7z" />,
  power: (
    <>
      <path d="M12 4v8" />
      <path d="M7.2 7.2a6.5 6.5 0 1 0 9.6 0" />
    </>
  ),
  move: <path d="M12 4v16M4 12h16M8 8l4-4 4 4M8 16l4 4 4-4M8 8L4 12l4 4M16 8l4 4-4 4" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v5l3 2" />
    </>
  ),
  comb: (
    <>
      <path d="M4 8h16" />
      <path d="M7 8v10M12 8v10M17 8v10" />
    </>
  ),
  template: (
    <>
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </>
  ),
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}
