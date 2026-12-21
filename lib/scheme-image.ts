function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Не удалось прочитать чертёж модуля."));
    image.src = src;
  });
}

function stagePoint(stage: DOMRect, rect: DOMRect) {
  return { x: rect.left - stage.left, y: rect.top - stage.top };
}

function drawLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number) {
  ctx.font = "11px Segoe UI, sans-serif";
  const label = text.length > 28 ? `${text.slice(0, 27)}…` : text;
  const textWidth = Math.min(width - 8, ctx.measureText(label).width + 10);
  const left = x + (width - textWidth) / 2;
  ctx.fillStyle = "rgba(18, 28, 22, 0.82)";
  ctx.fillRect(left, y, textWidth, 16);
  ctx.fillStyle = "#f4f7f2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + width / 2, y + 8, width - 10);
}

function drawDevice(ctx: CanvasRenderingContext2D, stage: DOMRect, wrap: HTMLElement, images: Map<string, HTMLImageElement>) {
  const image = wrap.querySelector("img");
  const button = wrap.querySelector(".device");
  if (!(image instanceof HTMLImageElement) || !(button instanceof HTMLElement)) return;
  const rect = button.getBoundingClientRect();
  const point = stagePoint(stage, rect);
  const loaded = images.get(image.currentSrc || image.src);
  if (loaded) ctx.drawImage(loaded, point.x, point.y, rect.width, rect.height);
  const label = button.querySelector(".device-label");
  if (label?.textContent) drawLabel(ctx, label.textContent, point.x, point.y + 6, rect.width);
  const state = button.querySelector(".state");
  if (state instanceof HTMLElement) {
    const stateRect = state.getBoundingClientRect();
    const statePoint = stagePoint(stage, stateRect);
    ctx.fillStyle = button.classList.contains("on") ? "#1f8a4c" : "#6d767b";
    ctx.fillRect(statePoint.x, statePoint.y, stateRect.width, Math.max(3, stateRect.height));
  }
}

function drawWires(ctx: CanvasRenderingContext2D, stage: HTMLElement, selector: string) {
  const paths = stage.querySelectorAll<SVGPathElement>(selector);
  paths.forEach((path) => {
    const d = path.getAttribute("d");
    if (!d) return;
    const stroke = path.getAttribute("stroke") || "#8a4b24";
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Number(path.getAttribute("stroke-width") || 3);
    if (stroke.startsWith("url(")) {
      const pattern = ctx.createPattern(peSwatch(), "repeat");
      ctx.strokeStyle = pattern ?? "#c6a012";
    } else {
      ctx.strokeStyle = stroke;
    }
    ctx.stroke(new Path2D(d));
    ctx.restore();
  });
}

function peSwatch() {
  const canvas = document.createElement("canvas");
  canvas.width = 10;
  canvas.height = 10;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#f0d24a";
  ctx.fillRect(0, 0, 10, 10);
  ctx.fillStyle = "#2f9e44";
  ctx.fillRect(0, 0, 5, 10);
  return canvas;
}

function drawMeta(ctx: CanvasRenderingContext2D, stage: DOMRect, meta: HTMLElement) {
  const rect = meta.getBoundingClientRect();
  const point = stagePoint(stage, rect);
  const title = meta.querySelector("span")?.textContent?.trim() ?? "";
  const label = meta.querySelector("input") instanceof HTMLInputElement ? (meta.querySelector("input") as HTMLInputElement).value.trim() : "";
  ctx.fillStyle = "#314038";
  ctx.font = "13px Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, point.x, point.y + rect.height / 2);
  if (label) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#1d4d38";
    ctx.fillText(label, point.x + rect.width, point.y + rect.height / 2);
  }
}

export async function renderSchemeImage(stage: HTMLElement, title: string) {
  const stageRect = stage.getBoundingClientRect();
  const width = Math.max(1, Math.ceil(stage.scrollWidth));
  const height = Math.max(1, Math.ceil(stage.scrollHeight));
  const scale = 2;
  const titleHeight = 36;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = (height + titleHeight) * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Не удалось подготовить картинку схемы.");
  ctx.scale(scale, scale);
  ctx.fillStyle = "#e7ecef";
  ctx.fillRect(0, 0, width, height + titleHeight);
  ctx.fillStyle = "#1b211c";
  ctx.font = "18px Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 8, titleHeight / 2);

  const sources = [...stage.querySelectorAll("img")].map((image) => image.currentSrc || image.src);
  const images = new Map<string, HTMLImageElement>();
  await Promise.all(
    [...new Set(sources)].map(async (src) => {
      images.set(src, await loadImage(src));
    }),
  );

  ctx.save();
  ctx.translate(0, titleHeight);
  stage.querySelectorAll<HTMLElement>(".rail-row, .bar-row").forEach((row) => {
    const meta = row.querySelector<HTMLElement>(".rail-meta");
    if (meta) drawMeta(ctx, stageRect, meta);
    const track = row.querySelector<HTMLElement>(".rail-track, .bar-track");
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const point = stagePoint(stageRect, rect);
    ctx.fillStyle = track.classList.contains("bar-track") ? "rgba(18, 28, 22, 0.35)" : "rgba(232, 236, 238, 0.55)";
    ctx.fillRect(point.x, point.y, rect.width, rect.height);
    const din = track.querySelector<HTMLElement>(".din");
    if (din) {
      const dinRect = din.getBoundingClientRect();
      const dinPoint = stagePoint(stageRect, dinRect);
      ctx.fillStyle = "#8d979e";
      ctx.fillRect(dinPoint.x, dinPoint.y, dinRect.width, dinRect.height);
    }
  });
  drawWires(ctx, stage, "svg.wires path.wire-line[data-wire]");
  stage.querySelectorAll<HTMLElement>(".device-wrap").forEach((wrap) => drawDevice(ctx, stageRect, wrap, images));
  drawWires(ctx, stage, "svg.jumpers path.wire-line[data-wire]");
  stage.querySelectorAll<HTMLElement>("[data-terminal]").forEach((node) => {
    if (!node.classList.contains("busy") && !node.classList.contains("occupied")) return;
    const rect = node.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const x = rect.left - stageRect.left + rect.width / 2;
    const y = rect.top - stageRect.top + rect.height / 2;
    const radius = Math.max(4, rect.width / 2);
    ctx.beginPath();
    ctx.fillStyle = "#1f6f4a";
    ctx.strokeStyle = "#f4f7f5";
    ctx.lineWidth = 1.5;
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const count = Number(node.dataset.count || "1");
    if (count > 1) {
      ctx.fillStyle = "#f4f7f2";
      ctx.font = "700 8px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(count), x, y);
    }
  });
  stage.querySelectorAll<SVGTextElement>("text.wire-mark").forEach((mark) => {
    const text = mark.textContent?.trim();
    if (!text) return;
    const rect = mark.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const x = rect.left - stageRect.left + rect.width / 2;
    const y = rect.top - stageRect.top + rect.height / 2;
    ctx.font = "700 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#f4f7f2";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#1b211c";
    ctx.fillText(text, x, y);
  });
  ctx.restore();
  return canvas;
}

export async function downloadSchemeImage(stage: HTMLElement, title: string, filename: string) {
  const canvas = await renderSchemeImage(stage, title);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Не удалось сохранить картинку схемы.");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
