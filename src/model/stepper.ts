import { screens, type Arrow, type Screen, type Term } from "./screens.ts";

const NS = "http://www.w3.org/2000/svg";
const WIDTH = 640;
const HEIGHT = 190;
const BOX_W = 200;
const BOX_H = 68;
const BOX_Y = 56;
const LEFT_X = 50;
const RIGHT_X = WIDTH - LEFT_X - BOX_W;
const ARROW_GAP = 10;

type Attrs = Record<string, string | number>;

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: (SVGElement | string)[]): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  for (const child of children) node.append(child);
  return node;
}

function html<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

type Side = "from" | "to";

function term(side: Side, value: Term, open: Side | null, onOpen: (side: Side) => void): SVGGElement {
  const x = side === "from" ? LEFT_X : RIGHT_X;
  const group = svg("g", { class: `term term-${value.kind}${open === side ? " open" : ""}`, role: "button", tabindex: 0, "aria-expanded": String(open === side) });
  group.append(svg("rect", { x, y: BOX_Y, width: BOX_W, height: BOX_H, rx: 10 }));
  const nameY = value.note ? BOX_Y + BOX_H / 2 - 8 : BOX_Y + BOX_H / 2;
  group.append(svg("text", { class: "name", x: x + BOX_W / 2, y: nameY, "text-anchor": "middle", "dominant-baseline": "central" }, value.name));
  if (value.note) {
    group.append(svg("text", { class: "note", x: x + BOX_W / 2, y: BOX_Y + BOX_H / 2 + 14, "text-anchor": "middle", "dominant-baseline": "central" }, value.note));
  }
  group.addEventListener("click", () => onOpen(side));
  group.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(side);
    }
  });
  return group;
}

function arrow(value: Arrow, index: number, count: number): SVGGElement {
  const x1 = LEFT_X + BOX_W + ARROW_GAP;
  const x2 = RIGHT_X - ARROW_GAP;
  const y = count === 1 ? BOX_Y + BOX_H / 2 : BOX_Y + BOX_H / 2 + (index === 0 ? -13 : 13);
  const [start, end] = value.back ? [x2, x1] : [x1, x2];
  const labelY = index === 0 ? y - 12 : y + 18;
  return svg(
    "g",
    { class: "arrow" },
    svg("line", { x1: start, y1: y, x2: end, y2: y, "marker-end": "url(#model-arrow)" }),
    svg("text", { class: "label", x: (x1 + x2) / 2, y: labelY, "text-anchor": "middle" }, value.label),
  );
}

function screen(value: Screen, open: Side | null, onOpen: (side: Side) => void): SVGSVGElement {
  const root = svg("svg", { class: "screen", viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: "img", "aria-label": value.caption });
  const marker = svg(
    "marker",
    { id: "model-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" },
    svg("path", { d: "M1 1L9 5L1 9", fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }),
  );
  root.append(svg("defs", {}, marker));
  value.arrows.forEach((item, index) => root.append(arrow(item, index, value.arrows.length)));
  root.append(term("from", value.from, open, onOpen), term("to", value.to, open, onOpen));
  return root;
}

// The hash holds a screen number, so it cannot collide with the headings' ids.
function indexFromHash(): number {
  const index = Number(location.hash.slice(1)) - 1;
  return index >= 0 && index < screens.length ? index : 0;
}

export function mountModel(root: HTMLElement): void {
  let index = indexFromHash();
  let open: Side | null = null;

  const figure = html("div", "figure");
  const caption = html("p", "caption");
  const detail = html("div", "detail");
  const controls = html("div", "controls");
  const prev = html("button", "step", "Previous");
  const next = html("button", "step", "Next");
  const dots = html("ol", "dots");
  controls.append(prev, dots, next);
  root.append(figure, caption, detail, controls);

  const show = (): void => {
    const current = screens[index]!;
    figure.replaceChildren(screen(current, open, toggle));
    caption.textContent = current.caption;
    if (open === null) {
      detail.replaceChildren();
      detail.hidden = true;
    } else {
      const value = current[open];
      detail.replaceChildren(html("h4", undefined, value.name), html("p", undefined, value.detail));
      detail.hidden = false;
    }
    dots.replaceChildren(
      ...screens.map((item, at) => {
        const dot = html("li");
        const button = html("button", at === index ? "dot current" : "dot");
        button.setAttribute("aria-label", item.id);
        button.setAttribute("aria-current", at === index ? "step" : "false");
        button.addEventListener("click", () => go(at));
        dot.append(button);
        return dot;
      }),
    );
  };

  const go = (to: number): void => {
    index = (to + screens.length) % screens.length;
    open = null;
    history.replaceState(null, "", `#${index + 1}`);
    show();
  };

  const toggle = (side: Side): void => {
    open = open === side ? null : side;
    show();
  };

  prev.addEventListener("click", () => go(index - 1));
  next.addEventListener("click", () => go(index + 1));
  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") go(index - 1);
    else if (event.key === "ArrowRight") go(index + 1);
  });
  window.addEventListener("hashchange", () => {
    const at = indexFromHash();
    if (at !== index) go(at);
  });

  show();
}
