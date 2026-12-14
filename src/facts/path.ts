import type { Copy } from "./copy.ts";
import { button, html, svg } from "../shared/dom.ts";
import {
  type BlobId,
  blobOf,
  blobs,
  closureOf,
  contactsView,
  currentView,
  type Facts,
  factsOf,
  type Individual,
  individuals,
  isObject,
  nameOfRow,
  type Row,
  sameRows,
  signedView,
  story,
  trustedNowView,
  trustedWhenItCameView,
  type View,
} from "./universe.ts";

export const stepIds = ["blob", "name", "links", "objects", "facts", "view", "unseen", "said", "history"] as const;

export type StepId = (typeof stepIds)[number];

const at = (id: StepId): number => stepIds.indexOf(id);

const WIDTH = 800;
const HEIGHT = 430;

// why: the lowest row holds what an individual writes itself, which the picture leaves out until the step about it.
const heightAt = (step: number): number => (step >= at("said") ? HEIGHT : 332);

type Point = { readonly x: number; readonly y: number };

const places: Readonly<Record<BlobId, Point>> = {
  profileSchema: { x: 100, y: 46 },
  keySchema: { x: 330, y: 46 },
  messageSchema: { x: 560, y: 46 },
  contactSchema: { x: 300, y: 385 },
  v1: { x: 100, y: 160 },
  keyA: { x: 330, y: 160 },
  lunch: { x: 560, y: 160 },
  photo: { x: 720, y: 160 },
  v2: { x: 170, y: 280 },
  keyB: { x: 400, y: 280 },
  onMyWay: { x: 630, y: 280 },
  contact: { x: 100, y: 385 },
};

// Links from the lower row to a schema bow to the right, clear of the blob above.
const bends: Partial<Record<BlobId, number>> = { v2: 45, keyB: 45, onMyWay: 45 };

const shownAt = (id: BlobId, step: number): boolean =>
  (id !== "contact" && id !== "contactSchema") || step >= at("said");

type Shape = { readonly kind: "circle"; readonly r: number } | { readonly kind: "rect"; readonly w: number; readonly h: number };

function shapeOf(id: BlobId, step: number): Shape {
  if (step < at("objects") || !isObject(id)) return { kind: "circle", r: step < at("objects") ? 14 : 17 };
  return blobOf(id).schema === id ? { kind: "rect", w: 84, h: 28 } : { kind: "rect", w: 88, h: 36 };
}

/** Where the line from a shape's centre toward `toward` leaves the shape. */
function edgeOf(center: Point, shape: Shape, toward: Point): Point {
  const dx = toward.x - center.x;
  const dy = toward.y - center.y;
  const length = Math.hypot(dx, dy) || 1;
  if (shape.kind === "circle") return { x: center.x + (dx / length) * shape.r, y: center.y + (dy / length) * shape.r };
  const scale = Math.min(shape.w / 2 / Math.abs(dx || 1e-9), shape.h / 2 / Math.abs(dy || 1e-9));
  return { x: center.x + dx * scale, y: center.y + dy * scale };
}

// A field of blobs that no one in the story holds, standing for the rest of the universe.
const universeDots: readonly (Point & { readonly r: number; readonly o: number })[] = (() => {
  const dots: (Point & { r: number; o: number })[] = [];
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  while (dots.length < 150) {
    const x = 8 + next() * (WIDTH - 16);
    const y = 8 + next() * (HEIGHT - 16);
    const r = 1.2 + next() * 1.6;
    const o = 0.18 + next() * 0.3;
    const clear =
      Object.values(places).every((place) => Math.abs(place.x - x) > 56 || Math.abs(place.y - y) > 32) && !(x > 540 && y < 30);
    if (clear) dots.push({ x, y, r, o });
  }
  return dots;
})();

type State = {
  step: number;
  selected: BlobId | null;
  individual: Individual;
};

const factsByIndividual: Readonly<Record<Individual, Facts>> = {
  alice: factsOf(story.alice),
  bob: factsOf(story.bob),
};

/** The blobs a step lights up for the individual shown, by the view that step is about. */
function markedAt(step: number, facts: Facts): BlobId[] {
  const about = (view: View) => view.rowsOf(facts).flatMap((row) => row.about);
  if (step === at("view")) return about(signedView);
  if (step === at("unseen")) return [...about(currentView), ...about(trustedNowView)];
  if (step === at("said")) return about(contactsView);
  if (step === at("history")) return about(trustedWhenItCameView);
  return [];
}

function picture(state: State, copy: Copy, onSelect: (id: BlobId) => void): SVGSVGElement {
  const { step, selected, individual } = state;
  const facts = factsByIndividual[individual];
  const showsFacts = step >= at("facts");
  const lit = selected !== null && step >= at("links") ? closureOf(selected) : null;
  const marked = markedAt(step, facts);
  const height = heightAt(step);
  const root = svg("svg", {
    class: "universe",
    viewBox: `0 0 ${WIDTH} ${height}`,
    role: "img",
    "aria-label": copy.steps[stepIds[step]!].caption,
  });
  root.append(
    svg(
      "defs",
      {},
      svg(
        "marker",
        { id: "facts-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" },
        svg("path", { d: "M1 1L9 5L1 9", fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }),
      ),
    ),
  );

  if (step >= at("name")) {
    const field = svg("g", { class: "field" });
    for (const dot of universeDots.filter(({ y }) => y < height - 8))
      field.append(svg("circle", { cx: dot.x, cy: dot.y, r: dot.r, opacity: dot.o }));
    root.append(field);
    root.append(
      svg("text", { class: "field-label", x: WIDTH - 10, y: 20, "text-anchor": "end" }, copy.path.universe),
    );
  }

  const shown = blobs.filter(({ id }) => shownAt(id, step));
  const isDim = (id: BlobId) => (lit !== null && !lit.includes(id)) || (showsFacts && !facts.has(id));

  if (step >= at("links")) {
    const edges = svg("g", { class: "edges" });
    for (const { id, links, schema } of shown) {
      const targets: { to: BlobId; toSchema: boolean }[] = links.map((to) => ({ to, toSchema: false }));
      if (step >= at("objects") && schema !== undefined && schema !== id) targets.push({ to: schema, toSchema: true });
      for (const { to, toSchema } of targets) {
        if (!shownAt(to, step)) continue;
        const from = places[id];
        const target = places[to];
        const bend = toSchema ? (bends[id] ?? 0) : 0;
        const control = { x: (from.x + target.x) / 2 + bend, y: (from.y + target.y) / 2 };
        const start = edgeOf(from, shapeOf(id, step), bend ? control : target);
        const end = edgeOf(target, shapeOf(to, step), bend ? control : from);
        const d = bend
          ? `M${start.x} ${start.y} Q${control.x} ${control.y} ${end.x} ${end.y}`
          : `M${start.x} ${start.y} L${end.x} ${end.y}`;
        const isLit = lit !== null && lit.includes(id) && lit.includes(to);
        const classes = ["edge", toSchema ? "to-schema" : "", isLit ? "lit" : "", isDim(id) || isDim(to) ? "dim" : ""];
        edges.append(svg("path", { class: classes.filter(Boolean).join(" "), d, "marker-end": "url(#facts-arrow)" }));
      }
    }
    root.append(edges);
  }

  const nodes = svg("g", { class: "nodes" });
  for (const blob of shown) {
    const { id } = blob;
    const place = places[id];
    const shape = shapeOf(id, step);
    const fact = facts.get(id);
    const classes = [
      "node",
      step >= at("objects") ? (blob.schema === id ? "schema" : isObject(id) ? "object" : "bytes") : "blob",
      selected === id ? "selected" : "",
      lit?.includes(id) ? "lit" : "",
      isDim(id) ? "dim" : "",
      showsFacts && fact !== undefined ? "held" : "",
      step >= at("said") && fact?.own ? "own" : "",
      marked.includes(id) ? "marked" : "",
    ];
    const group = svg("g", {
      class: classes.filter(Boolean).join(" "),
      role: "button",
      tabindex: 0,
      "aria-label": step >= at("objects") ? copy.blobs[id].label : step >= at("name") ? copy.path.blobNamed(blob.name) : copy.path.aBlob,
    });
    if (shape.kind === "circle") group.append(svg("circle", { cx: place.x, cy: place.y, r: shape.r }));
    else group.append(svg("rect", { x: place.x - shape.w / 2, y: place.y - shape.h / 2, width: shape.w, height: shape.h, rx: 8 }));
    if (step >= at("objects")) {
      const inside = isObject(id) ? copy.blobs[id].short : "";
      if (inside) group.append(svg("text", { class: "short", x: place.x, y: place.y, "text-anchor": "middle", "dominant-baseline": "central" }, inside));
    }
    if (step >= at("name")) {
      const offset = shape.kind === "circle" ? shape.r + 14 : shape.h / 2 + 14;
      // why: a link to a schema comes in from below, so its name stands above it.
      const y = step >= at("objects") && blob.schema === id ? place.y - offset + 4 : place.y + offset;
      const caption = step >= at("objects") && !isObject(id) ? `${blob.name}… ${copy.blobs[id].short}` : `${blob.name}…`;
      group.append(svg("text", { class: "hash", x: place.x, y, "text-anchor": "middle" }, caption));
    }
    if (step === at("history") && fact !== undefined) {
      const corner = shape.kind === "circle" ? { x: place.x - shape.r, y: place.y - shape.r } : { x: place.x - shape.w / 2, y: place.y - shape.h / 2 };
      group.append(
        svg(
          "g",
          { class: "arrival" },
          svg("circle", { class: "badge", cx: corner.x, cy: corner.y, r: 9 }),
          svg("text", { x: corner.x, y: corner.y, "text-anchor": "middle", "dominant-baseline": "central" }, String(fact.arrival)),
        ),
      );
    }
    group.addEventListener("click", () => onSelect(id));
    group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect(id);
      }
    });
    nodes.append(group);
  }
  root.append(nodes);
  return root;
}

function aboutSelected(id: BlobId, step: number, copy: Copy): HTMLElement {
  const blob = blobOf(id);
  const text = copy.blobs[id];
  const bytes = () => html("code", undefined, `${blob.bytes} …`);
  const body = html("div", "about");
  if (step < at("name")) {
    body.append(html("p", undefined, ...copy.path.bytesBegin(bytes())));
    return body;
  }
  body.append(html("h4", undefined, step >= at("objects") ? text.label : copy.path.blobNamed(blob.name)));
  const sentences: (string | Node)[][] = [];
  if (step < at("objects")) sentences.push(copy.path.bytesAndName(bytes(), blob.name));
  else if (blob.schema === id) sentences.push([text.fields ?? ""], [copy.path.namesItself]);
  else if (blob.schema !== undefined) sentences.push([text.fields ?? ""], [copy.path.namesSchema(copy.blobs[blob.schema].short)]);
  else sentences.push([copy.path.plainBytes]);
  if (step >= at("links")) sentences.push([copy.path.closure(closureOf(id).length - 1)]);
  body.append(html("p", undefined, ...sentences.flatMap((sentence, index) => (index === 0 ? sentence : [copy.gap, ...sentence]))));
  return body;
}

function rowList(rows: readonly Row[], named: boolean, copy: Copy): HTMLElement {
  if (rows.length === 0) return html("p", "none", copy.none);
  return html(
    "ul",
    "rows",
    ...rows.map((row) => {
      const item = html("li", named ? "row derived" : "row");
      if (named) item.append(html("code", "row-name", `${nameOfRow(row.key)}…`));
      item.append(row.textIn(copy));
      return item;
    }),
  );
}

function viewBlock(view: View, facts: Facts, copy: Copy, named = false): HTMLElement {
  return html("div", "view", html("h5", undefined, copy.views[view.id]), rowList(view.rowsOf(facts), named, copy));
}

function sideBySide(copy: Copy, render: (individual: Individual, facts: Facts) => HTMLElement[]): HTMLElement {
  return html(
    "div",
    "lab-panels sides",
    ...individuals.map((individual) =>
      html("div", "panel", html("h4", undefined, copy.individuals[individual]), ...render(individual, factsByIndividual[individual])),
    ),
  );
}

function agreement(view: View, copy: Copy): HTMLElement {
  const agree = sameRows(view.rowsOf(factsByIndividual.alice), view.rowsOf(factsByIndividual.bob));
  return html("p", agree ? "agreement agree" : "agreement differ", copy.path.verdictOn(copy.views[view.id], agree ? copy.agree : copy.differ));
}

function arrivalsOf(individual: Individual, copy: Copy): HTMLElement {
  return html(
    "ol",
    "arrivals",
    ...story[individual].map(({ roots, own }) =>
      html("li", own ? "own" : undefined, roots.map((root) => copy.blobs[root].label).join(copy.separator), own ? copy.writtenHere : ""),
    ),
  );
}

function extraAt(state: State, copy: Copy): HTMLElement[] {
  const { step, individual } = state;
  const facts = factsByIndividual[individual];
  if (step === at("facts")) {
    const drawn = blobs.filter(({ id }) => shownAt(id, step));
    const missing = drawn.filter(({ id }) => !facts.has(id)).map(({ id }) => copy.blobs[id].label);
    return [html("p", "summary", copy.path.holds(copy.individuals[individual], drawn.length - missing.length, drawn.length, missing))];
  }
  if (step === at("view")) return [viewBlock(signedView, facts, copy, true)];
  if (step === at("unseen"))
    return [
      sideBySide(copy, (_, of) => [viewBlock(currentView, of, copy), viewBlock(trustedNowView, of, copy)]),
      agreement(trustedNowView, copy),
    ];
  if (step === at("said")) return [sideBySide(copy, (_, of) => [viewBlock(contactsView, of, copy)])];
  if (step === at("history"))
    return [
      sideBySide(copy, (each, of) => [
        html("div", "view", html("h5", undefined, copy.arrivalsInOrder), arrivalsOf(each, copy)),
        viewBlock(trustedWhenItCameView, of, copy),
      ]),
    ];
  return [];
}

function indexFromHash(): number {
  const index = Number(location.hash.slice(1)) - 1;
  return index >= 0 && index < stepIds.length ? index : 0;
}

export function mountPath(root: HTMLElement, copy: Copy): void {
  const state: State = { step: indexFromHash(), selected: null, individual: "bob" };

  const heading = html("p", "step-title");
  const switcher = html("div", "switcher");
  const figure = html("div", "figure");
  const scrollHint = html("p", "scroll-hint", copy.path.scrollHint);
  const caption = html("p", "caption");
  const detail = html("div", "detail");
  const extra = html("div", "extra");
  const controls = html("div", "controls");
  const prev = button(copy.path.previous, () => go(state.step - 1), "step");
  const next = button(copy.path.next, () => go(state.step + 1), "step");
  const dots = html("ol", "dots");
  controls.append(prev, dots, next);
  root.append(heading, switcher, figure, scrollHint, caption, detail, extra, controls);

  const show = (): void => {
    const { step } = state;
    const current = copy.steps[stepIds[step]!];
    heading.replaceChildren(html("span", "count", copy.path.count(step + 1, stepIds.length)), " ", current.title);
    switcher.hidden = step < at("facts");
    switcher.replaceChildren(
      html("span", "label", copy.path.factsOf),
      ...individuals.map((individual) => {
        const choice = button(copy.individuals[individual], () => {
          state.individual = individual;
          show();
        }, "context");
        choice.setAttribute("aria-pressed", String(state.individual === individual));
        return choice;
      }),
    );
    figure.replaceChildren(picture(state, copy, select));
    caption.textContent = current.caption;
    detail.replaceChildren(html("p", undefined, current.detail));
    if (state.selected !== null) detail.append(aboutSelected(state.selected, step, copy));
    extra.replaceChildren(...extraAt(state, copy));
    extra.hidden = extra.childElementCount === 0;
    prev.disabled = step === 0;
    next.disabled = step === stepIds.length - 1;
    dots.replaceChildren(
      ...stepIds.map((id, index) => {
        const dot = button("", () => go(index), index === step ? "dot current" : "dot");
        dot.setAttribute("aria-label", copy.path.stepLabel(index + 1, copy.steps[id].title));
        dot.setAttribute("aria-current", index === step ? "step" : "false");
        return html("li", undefined, dot);
      }),
    );
  };

  const select = (id: BlobId): void => {
    state.selected = state.selected === id ? null : id;
    show();
  };

  const go = (to: number): void => {
    state.step = Math.min(Math.max(to, 0), stepIds.length - 1);
    state.selected = null;
    history.replaceState(null, "", `#${state.step + 1}`);
    show();
  };

  root.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLButtonElement && event.target.closest(".switcher")) return;
    if (event.key === "ArrowLeft") go(state.step - 1);
    else if (event.key === "ArrowRight") go(state.step + 1);
  });
  window.addEventListener("hashchange", () => {
    const index = indexFromHash();
    if (index !== state.step) go(index);
  });

  show();
}
