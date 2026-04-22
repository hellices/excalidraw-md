import rough from "roughjs";

interface ExcalidrawElement {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: string;
  strokeWidth: number;
  roughness: number;
  opacity: number;
  roundness: { type: number; value?: number } | null;
  points?: number[][];
  text?: string;
  fontSize?: number;
  fontFamily?: number;
  textAlign?: string;
  verticalAlign?: string;
  containerId?: string | null;
  startBinding?: { elementId: string } | null;
  endBinding?: { elementId: string } | null;
  startArrowhead?: string | null;
  endArrowhead?: string | null;
  isDeleted?: boolean;
}

interface ExcalidrawScene {
  type?: string;
  version?: number;
  elements: ExcalidrawElement[];
  appState?: Record<string, unknown>;
}

function parseScene(raw: string): ExcalidrawScene | null {
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data)) {
      return { elements: data };
    }
    if (data.elements) {
      return data as ExcalidrawScene;
    }
    return null;
  } catch {
    return null;
  }
}

function getFontFamily(family?: number): string {
  switch (family) {
    case 2:
      return "Helvetica, Arial, sans-serif";
    case 3:
      return "'Cascadia Code', 'Fira Code', monospace";
    default:
      return "'Virgil', 'Comic Sans MS', cursive";
  }
}

function computeBounds(elements: ExcalidrawElement[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  for (const el of elements) {
    if (el.isDeleted) continue;

    if (
      (el.type === "line" ||
        el.type === "arrow" ||
        el.type === "freedraw") &&
      el.points
    ) {
      for (const [px, py] of el.points) {
        minX = Math.min(minX, el.x + px);
        minY = Math.min(minY, el.y + py);
        maxX = Math.max(maxX, el.x + px);
        maxY = Math.max(maxY, el.y + py);
      }
    } else {
      minX = Math.min(minX, el.x);
      minY = Math.min(minY, el.y);
      maxX = Math.max(maxX, el.x + (el.width || 0));
      maxY = Math.max(maxY, el.y + (el.height || 0));
    }
  }

  return { minX, minY, maxX, maxY };
}

function mapFillStyle(
  fillStyle: string
): "hachure" | "solid" | "zigzag" | "cross-hatch" | "dots" | "dashed" {
  switch (fillStyle) {
    case "solid":
      return "solid";
    case "cross-hatch":
      return "cross-hatch";
    case "zigzag":
      return "zigzag";
    case "dots":
      return "dots";
    case "dashed":
      return "dashed";
    default:
      return "hachure";
  }
}

function getRoughOptions(el: ExcalidrawElement) {
  const hasFill =
    el.backgroundColor && el.backgroundColor !== "transparent";
  return {
    stroke: el.strokeColor || "#000000",
    fill: hasFill ? el.backgroundColor : undefined,
    fillStyle: mapFillStyle(el.fillStyle),
    strokeWidth: el.strokeWidth || 1,
    roughness: el.roughness ?? 1,
  };
}

function renderElement(
  rc: ReturnType<typeof rough.svg>,
  svg: SVGSVGElement,
  el: ExcalidrawElement,
  offsetX: number,
  offsetY: number
) {
  const x = el.x - offsetX;
  const y = el.y - offsetY;
  const opts = getRoughOptions(el);

  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.setAttribute("opacity", String((el.opacity ?? 100) / 100));

  if (el.angle) {
    const cx = x + (el.width || 0) / 2;
    const cy = y + (el.height || 0) / 2;
    g.setAttribute(
      "transform",
      `rotate(${(el.angle * 180) / Math.PI}, ${cx}, ${cy})`
    );
  }

  switch (el.type) {
    case "rectangle": {
      const node = rc.rectangle(x, y, el.width, el.height, {
        ...opts,
        ...(el.roundness ? { strokeLineDash: undefined } : {}),
      });
      g.appendChild(node);
      break;
    }

    case "ellipse": {
      const cx = x + el.width / 2;
      const cy = y + el.height / 2;
      g.appendChild(rc.ellipse(cx, cy, el.width, el.height, opts));
      break;
    }

    case "diamond": {
      const cx = x + el.width / 2;
      const cy = y + el.height / 2;
      const half_w = el.width / 2;
      const half_h = el.height / 2;
      const points: [number, number][] = [
        [cx, cy - half_h],
        [cx + half_w, cy],
        [cx, cy + half_h],
        [cx - half_w, cy],
      ];
      g.appendChild(rc.polygon(points, opts));
      break;
    }

    case "line":
    case "arrow": {
      if (!el.points || el.points.length < 2) break;
      const absPoints: [number, number][] = el.points.map(([px, py]) => [
        x + px,
        y + py,
      ]);

      if (absPoints.length === 2) {
        g.appendChild(
          rc.line(
            absPoints[0][0],
            absPoints[0][1],
            absPoints[1][0],
            absPoints[1][1],
            opts
          )
        );
      } else {
        g.appendChild(rc.linearPath(absPoints, opts));
      }

      // Draw arrowheads
      if (el.type === "arrow") {
        const drawArrowhead = (
          tip: [number, number],
          from: [number, number]
        ) => {
          const angle = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
          const headLen = Math.max(10, (el.strokeWidth || 1) * 6);
          const headAngle = Math.PI / 6;

          const p1: [number, number] = [
            tip[0] - headLen * Math.cos(angle - headAngle),
            tip[1] - headLen * Math.sin(angle - headAngle),
          ];
          const p2: [number, number] = [
            tip[0] - headLen * Math.cos(angle + headAngle),
            tip[1] - headLen * Math.sin(angle + headAngle),
          ];

          g.appendChild(
            rc.line(tip[0], tip[1], p1[0], p1[1], {
              stroke: opts.stroke,
              strokeWidth: opts.strokeWidth,
              roughness: opts.roughness,
            })
          );
          g.appendChild(
            rc.line(tip[0], tip[1], p2[0], p2[1], {
              stroke: opts.stroke,
              strokeWidth: opts.strokeWidth,
              roughness: opts.roughness,
            })
          );
        };

        if (el.endArrowhead !== "none") {
          const tip = absPoints[absPoints.length - 1];
          const from = absPoints[absPoints.length - 2];
          drawArrowhead(tip, from);
        }

        if (el.startArrowhead && el.startArrowhead !== "none") {
          drawArrowhead(absPoints[0], absPoints[1]);
        }
      }
      break;
    }

    case "freedraw": {
      if (!el.points || el.points.length < 2) break;
      let pathData = `M ${x + el.points[0][0]} ${y + el.points[0][1]}`;
      for (let i = 1; i < el.points.length; i++) {
        pathData += ` L ${x + el.points[i][0]} ${y + el.points[i][1]}`;
      }
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
      );
      path.setAttribute("d", pathData);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", el.strokeColor || "#000000");
      path.setAttribute("stroke-width", String(el.strokeWidth || 1));
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      g.appendChild(path);
      break;
    }

    case "text": {
      const fontSize = el.fontSize || 20;
      const fontFamily = getFontFamily(el.fontFamily);
      const lines = (el.text || "").split("\n");
      const lineHeight = fontSize * 1.25;

      for (let i = 0; i < lines.length; i++) {
        const textEl = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "text"
        );
        textEl.setAttribute("x", String(x));
        textEl.setAttribute("y", String(y + fontSize + i * lineHeight));
        textEl.setAttribute("font-size", String(fontSize));
        textEl.setAttribute("font-family", fontFamily);
        textEl.setAttribute("fill", el.strokeColor || "#000000");
        textEl.setAttribute("dominant-baseline", "auto");

        if (el.textAlign === "center") {
          textEl.setAttribute("x", String(x + (el.width || 0) / 2));
          textEl.setAttribute("text-anchor", "middle");
        } else if (el.textAlign === "right") {
          textEl.setAttribute("x", String(x + (el.width || 0)));
          textEl.setAttribute("text-anchor", "end");
        }

        textEl.textContent = lines[i];
        g.appendChild(textEl);
      }
      break;
    }

    case "image": {
      // Placeholder for images — show a dashed rectangle
      g.appendChild(
        rc.rectangle(x, y, el.width, el.height, {
          stroke: "#aaa",
          strokeWidth: 1,
          roughness: 0,
          strokeLineDash: [5, 5],
        })
      );
      const label = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "text"
      );
      label.setAttribute("x", String(x + el.width / 2));
      label.setAttribute("y", String(y + el.height / 2));
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("dominant-baseline", "middle");
      label.setAttribute("font-size", "14");
      label.setAttribute("fill", "#aaa");
      label.textContent = "[image]";
      g.appendChild(label);
      break;
    }

    case "frame": {
      g.appendChild(
        rc.rectangle(x, y, el.width, el.height, {
          stroke: "#bbb",
          strokeWidth: 1,
          roughness: 0,
          strokeLineDash: [8, 4],
        })
      );
      break;
    }
  }

  svg.appendChild(g);
}

function renderScene(container: HTMLElement, scene: ExcalidrawScene) {
  const elements = scene.elements.filter((el) => !el.isDeleted);
  if (elements.length === 0) {
    container.textContent = "Empty Excalidraw scene";
    return;
  }

  const bounds = computeBounds(elements);
  const padding = 40;
  const width = bounds.maxX - bounds.minX + padding * 2;
  const height = bounds.maxY - bounds.minY + padding * 2;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", String(Math.min(width, 800)));
  svg.setAttribute(
    "height",
    String(Math.min(height, (800 / width) * height))
  );
  svg.style.maxWidth = "100%";

  // Background
  const appState = scene.appState as Record<string, unknown> | undefined;
  const viewBg = appState?.viewBackgroundColor as string | undefined;
  if (viewBg && viewBg !== "transparent") {
    const bg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "rect"
    );
    bg.setAttribute("width", String(width));
    bg.setAttribute("height", String(height));
    bg.setAttribute("fill", viewBg);
    svg.appendChild(bg);
  }

  const rc = rough.svg(svg);
  const offsetX = bounds.minX - padding;
  const offsetY = bounds.minY - padding;

  // Sort by z-order: elements earlier in array are behind
  for (const el of elements) {
    renderElement(rc, svg, el, offsetX, offsetY);
  }

  container.innerHTML = "";
  container.appendChild(svg);
}

function renderAllContainers() {
  const containers = document.querySelectorAll<HTMLElement>(
    ".excalidraw-container[data-excalidraw]"
  );

  for (const container of containers) {
    if (container.dataset.rendered === "true") continue;

    const encoded = container.dataset.excalidraw;
    if (!encoded) continue;

    try {
      const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
      const json = new TextDecoder("utf-8").decode(bytes);
      const scene = parseScene(json);
      if (scene) {
        renderScene(container, scene);
        container.dataset.rendered = "true";
      } else {
        container.innerHTML =
          '<div class="excalidraw-error">Invalid Excalidraw data</div>';
      }
    } catch (e) {
      container.innerHTML = `<div class="excalidraw-error">Error rendering: ${e instanceof Error ? e.message : String(e)}</div>`;
    }
  }
}

// Render on load and on markdown preview update
renderAllContainers();

const observer = new MutationObserver(() => {
  renderAllContainers();
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});
