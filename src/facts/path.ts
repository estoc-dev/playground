import { button, html, svg } from "./dom.ts";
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
  nameOf,
  nameOfRow,
  type Row,
  sameRows,
  signedView,
  story,
  trustedNowView,
  trustedWhenItCameView,
  type View,
} from "./universe.ts";

type Step = {
  readonly id: string;
  readonly title: string;
  readonly caption: string;
  readonly detail: string;
};

const steps: readonly Step[] = [
  {
    id: "blob",
    title: "A blob",
    caption: "A blob is a finite run of bytes. That is the atom.",
    detail: "Nothing in the bytes says what they mean. Click a blob to see how its bytes begin.",
  },
  {
    id: "name",
    title: "A name",
    caption: "A blob is named by its hash, so every blob that could be has a name. All of them together are the universe.",
    detail:
      "The name is worked out from the bytes, so anyone who holds the same bytes gives them the same name. The universe has no end, and no one holds more than a few of its blobs, so nothing can read it whole.",
  },
  {
    id: "links",
    title: "Links",
    caption: "A blob can hold the names of others. Following them from a blob gives its closure.",
    detail: "The closure is the blob and every blob it reaches. Click a blob to light up its closure.",
  },
  {
    id: "objects",
    title: "Objects",
    caption: "An object is a blob that names its schema, which is a blob too. By the bytes alone, the universe splits into objects and the rest.",
    detail: "The schema says how to read the fields of an object. The photo names no schema: it stays plain bytes. Click an object to read it.",
  },
  {
    id: "facts",
    title: "Facts",
    caption: "An individual holds a finite part of the universe: its facts. It holds the closure of each, and its facts only grow.",
    detail:
      "Here an individual is a store on someone's device. Alice and Bob each hold some of Dana's blobs, and not the same ones: Bob holds version 2 of her profile, and Alice has not seen it.",
  },
  {
    id: "view",
    title: "Views",
    caption: "A view is a way of looking at facts, written as a set. What it gives are objects too, in the universe and not among the facts.",
    detail:
      "This view pairs each message with the key that signed it. As a collection it is a set, to filter, join and put together with others. As a view it is how one individual looks at its facts. Each row has a name of its own, and no one holds it.",
  },
  {
    id: "unseen",
    title: "What is not seen",
    caption: "Some views take what is not seen as not there. Their answers hold for those facts alone, so two individuals can answer the opposite.",
    detail:
      "The current profile is the latest version among the facts. Alice has only version 1, so she trusts both messages signed with key A. Bob has version 2, which drops key A, so he trusts neither. Once their facts are the same, so are their answers.",
  },
  {
    id: "said",
    title: "What it says itself",
    caption: "An individual writes what it says itself as facts as well, so holding something and having said it come apart.",
    detail:
      "Alice keeps Dana as a contact. Anyone could write the same bytes, and they count as said only in the store that wrote them: if Alice sends them to Bob, he holds them and has said nothing.",
  },
  {
    id: "history",
    title: "What it went through",
    caption: "An individual also writes down when each fact came, so a view can look at its own history.",
    detail:
      "Bob got \"Lunch?\" before version 2 and \"On my way\" after it. Judged by what had come before each message, he trusts the first and not the second, and that answer stays as it was when more comes.",
  },
];

const at = (id: string): number => steps.findIndex((step) => step.id === id);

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

function picture(state: State, onSelect: (id: BlobId) => void): SVGSVGElement {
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
    "aria-label": steps[step]!.caption,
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
      svg("text", { class: "field-label", x: WIDTH - 10, y: 20, "text-anchor": "end" }, "and every other blob that could be"),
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
      "aria-label": step >= at("objects") ? blob.label : step >= at("name") ? `blob ${blob.name}` : "a blob",
    });
    if (shape.kind === "circle") group.append(svg("circle", { cx: place.x, cy: place.y, r: shape.r }));
    else group.append(svg("rect", { x: place.x - shape.w / 2, y: place.y - shape.h / 2, width: shape.w, height: shape.h, rx: 8 }));
    if (step >= at("objects")) {
      const inside = isObject(id) ? blob.short : "";
      if (inside) group.append(svg("text", { class: "short", x: place.x, y: place.y, "text-anchor": "middle", "dominant-baseline": "central" }, inside));
    }
    if (step >= at("name")) {
      const offset = shape.kind === "circle" ? shape.r + 14 : shape.h / 2 + 14;
      // why: a link to a schema comes in from below, so its name stands above it.
      const y = step >= at("objects") && blob.schema === id ? place.y - offset + 4 : place.y + offset;
      const caption = step >= at("objects") && !isObject(id) ? `${blob.name}… ${blob.short}` : `${blob.name}…`;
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

function aboutSelected(id: BlobId, step: number): HTMLElement {
  const blob = blobOf(id);
  const body = html("div", "about");
  if (step < at("name")) {
    body.append(html("p", undefined, "Its bytes begin ", html("code", undefined, `${blob.bytes} …`)));
    return body;
  }
  const title = step >= at("objects") ? blob.label : `Blob ${blob.name}…`;
  body.append(html("h4", undefined, title));
  const lines: (string | Node)[] = [];
  if (step >= at("objects")) {
    if (blob.schema === id) lines.push(`${blob.fields ?? ""} A schema names itself.`);
    else if (blob.schema !== undefined) lines.push(`${blob.fields ?? ""} It names the ${blobOf(blob.schema).short} schema.`);
    else lines.push("Plain bytes: it names no schema, so it has no fields to read.");
  } else {
    lines.push(html("span", undefined, "Its bytes begin ", html("code", undefined, `${blob.bytes} …`), `, and its name is their hash, ${blob.name}….`));
  }
  if (step >= at("links")) {
    const others = closureOf(id).length - 1;
    lines.push(others === 0 ? " It links to nothing, so its closure is itself." : ` Its closure is itself and ${others} more.`);
  }
  body.append(html("p", undefined, ...lines));
  return body;
}

function rowList(rows: readonly Row[], named: boolean): HTMLElement {
  if (rows.length === 0) return html("p", "none", "none");
  return html(
    "ul",
    "rows",
    ...rows.map((row) => {
      const item = html("li", named ? "row derived" : "row");
      if (named) item.append(html("code", "row-name", `${nameOfRow(row.key)}…`));
      item.append(row.text);
      return item;
    }),
  );
}

function viewBlock(view: View, rows: readonly Row[], named = false): HTMLElement {
  return html("div", "view", html("h5", undefined, view.title), rowList(rows, named));
}

function sideBySide(render: (individual: Individual, facts: Facts) => HTMLElement[]): HTMLElement {
  return html(
    "div",
    "lab-panels sides",
    ...individuals.map((individual) =>
      html("div", "panel", html("h4", undefined, nameOf(individual)), ...render(individual, factsByIndividual[individual])),
    ),
  );
}

function agreement(view: View): HTMLElement {
  const agree = sameRows(view.rowsOf(factsByIndividual.alice), view.rowsOf(factsByIndividual.bob));
  return html("p", agree ? "agreement agree" : "agreement differ", `${view.title}: ${agree ? "they agree" : "they differ"}`);
}

function arrivalsOf(individual: Individual): HTMLElement {
  return html(
    "ol",
    "arrivals",
    ...story[individual].map(({ roots, own }) =>
      html("li", own ? "own" : undefined, roots.map((root) => blobOf(root).label).join(", "), own ? " (written here)" : ""),
    ),
  );
}

function extraAt(state: State): HTMLElement[] {
  const { step, individual } = state;
  const facts = factsByIndividual[individual];
  if (step === at("facts")) {
    const missing = blobs.filter(({ id }) => shownAt(id, step) && !facts.has(id)).map(({ label }) => label);
    const shownCount = blobs.filter(({ id }) => shownAt(id, step)).length;
    return [
      html(
        "p",
        "summary",
        `${nameOf(individual)} holds ${shownCount - missing.length} of the ${shownCount} blobs drawn here`,
        missing.length === 0 ? "." : `, all but ${missing.join(" and ")}.`,
      ),
    ];
  }
  if (step === at("view")) return [viewBlock(signedView, signedView.rowsOf(facts), true)];
  if (step === at("unseen"))
    return [
      sideBySide((_, of) => [viewBlock(currentView, currentView.rowsOf(of)), viewBlock(trustedNowView, trustedNowView.rowsOf(of))]),
      agreement(trustedNowView),
    ];
  if (step === at("said")) return [sideBySide((_, of) => [viewBlock(contactsView, contactsView.rowsOf(of))])];
  if (step === at("history"))
    return [
      sideBySide((each, of) => [
        html("div", "view", html("h5", undefined, "Arrivals, in order"), arrivalsOf(each)),
        viewBlock(trustedWhenItCameView, trustedWhenItCameView.rowsOf(of)),
      ]),
    ];
  return [];
}

function indexFromHash(): number {
  const index = Number(location.hash.slice(1)) - 1;
  return index >= 0 && index < steps.length ? index : 0;
}

export function mountPath(root: HTMLElement): void {
  const state: State = { step: indexFromHash(), selected: null, individual: "bob" };

  const heading = html("p", "step-title");
  const switcher = html("div", "switcher");
  const figure = html("div", "figure");
  const scrollHint = html("p", "scroll-hint", "Scroll the picture sideways to see all of it.");
  const caption = html("p", "caption");
  const detail = html("div", "detail");
  const extra = html("div", "extra");
  const controls = html("div", "controls");
  const prev = button("Previous", () => go(state.step - 1), "step");
  const next = button("Next", () => go(state.step + 1), "step");
  const dots = html("ol", "dots");
  controls.append(prev, dots, next);
  root.append(heading, switcher, figure, scrollHint, caption, detail, extra, controls);

  const show = (): void => {
    const { step } = state;
    const current = steps[step]!;
    heading.replaceChildren(html("span", "count", `${step + 1} of ${steps.length}`), " ", current.title);
    switcher.hidden = step < at("facts");
    switcher.replaceChildren(
      html("span", "label", "Facts of"),
      ...individuals.map((individual) => {
        const choice = button(nameOf(individual), () => {
          state.individual = individual;
          show();
        }, "context");
        choice.setAttribute("aria-pressed", String(state.individual === individual));
        return choice;
      }),
    );
    figure.replaceChildren(picture(state, select));
    caption.textContent = current.caption;
    detail.replaceChildren(html("p", undefined, current.detail));
    if (state.selected !== null) detail.append(aboutSelected(state.selected, step));
    extra.replaceChildren(...extraAt(state));
    extra.hidden = extra.childElementCount === 0;
    prev.disabled = step === 0;
    next.disabled = step === steps.length - 1;
    dots.replaceChildren(
      ...steps.map((item, index) => {
        const dot = button("", () => go(index), index === step ? "dot current" : "dot");
        dot.setAttribute("aria-label", `${index + 1}: ${item.title}`);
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
    state.step = Math.min(Math.max(to, 0), steps.length - 1);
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
