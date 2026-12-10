import { button, html } from "./dom.ts";
import {
  type BlobId,
  blobOf,
  canWriteContact,
  closureOf,
  factsOf,
  type History,
  type Individual,
  individuals,
  nameOf,
  type Row,
  receivable,
  receivingAllOf,
  receiving,
  sameRows,
  story,
  type View,
  views,
  writingContact,
} from "./universe.ts";

type Histories = Record<Individual, History>;

type Rows = Record<Individual, ReadonlyMap<string, readonly Row[]>>;

const empty: Histories = { alice: [], bob: [] };

const other = (individual: Individual): Individual => (individual === "alice" ? "bob" : "alice");

const receiveLabels: Readonly<Partial<Record<BlobId, string>>> = {
  v1: "Profile, version 1",
  v2: "Profile, version 2",
  lunch: "\"Lunch?\"",
  onMyWay: "\"On my way\"",
};

function rowsOf(histories: Histories): Rows {
  const of = (individual: Individual) => {
    const facts = factsOf(histories[individual]);
    return new Map(views.map((view) => [view.id, view.rowsOf(facts)] as const));
  };
  return { alice: of("alice"), bob: of("bob") };
}

function arrivals(history: History): HTMLElement {
  if (history.length === 0) return html("p", "none", "Nothing yet.");
  return html(
    "ol",
    "arrivals",
    ...history.map(({ roots, own }) => {
      // why: a blob that another one of the same arrival reaches came as part of that one's closure.
      const tops = roots.filter((root) => !roots.some((each) => each !== root && closureOf(each).includes(root)));
      const labels = tops.map((root) => blobOf(root).label);
      return html("li", own ? "own" : undefined, labels.join(", "), own ? " (written here)" : "");
    }),
  );
}

function cell(rows: readonly Row[], before: readonly Row[] | undefined): HTMLElement {
  const withdrawn = (before ?? []).filter((row) => !rows.some((each) => each.key === row.key));
  const items = [
    ...rows.map((row) => {
      const isNew = before !== undefined && !before.some((each) => each.key === row.key);
      return html("li", isNew ? "row new" : "row", row.text);
    }),
    ...withdrawn.map((row) => html("li", "row withdrawn", html("s", undefined, row.text), html("span", "why", " withdrawn"))),
  ];
  return items.length === 0 ? html("p", "none", "none") : html("ul", "rows", ...items);
}

function viewRow(view: View, now: Rows, before: Rows | undefined): HTMLElement {
  const agree = sameRows(now.alice.get(view.id) ?? [], now.bob.get(view.id) ?? []);
  const head = html(
    "div",
    "view-head",
    html("h5", undefined, view.title),
    html("span", view.takesUnseenAsAbsent ? "tag changes" : "tag grows", view.takesUnseenAsAbsent ? "can change its answer" : "only grows"),
    html("span", agree ? "agreement agree" : "agreement differ", agree ? "they agree" : "they differ"),
  );
  return html(
    "div",
    "view-row",
    head,
    html(
      "div",
      "cells",
      ...individuals.map((individual) =>
        html(
          "div",
          "cell",
          html("span", "who", nameOf(individual)),
          cell(now[individual].get(view.id) ?? [], before?.[individual].get(view.id)),
        ),
      ),
    ),
  );
}

export function mountSandbox(root: HTMLElement): void {
  let histories: Histories = { ...story };
  let before: Rows | undefined;

  const panels = html("div", "lab-panels");
  const table = html("div", "views");
  const actions = html("div", "actions");
  root.append(panels, table, actions);

  const change = (next: Histories): void => {
    before = rowsOf(histories);
    histories = next;
    show();
  };

  const show = (): void => {
    panels.replaceChildren(
      ...individuals.map((individual) => {
        const history = histories[individual];
        const facts = factsOf(history);
        const with_ = (next: History): Histories => ({ ...histories, [individual]: next });
        const receive = receivable.map((root) => {
          const control = button(receiveLabels[root] ?? blobOf(root).label, () => change(with_(receiving(history, root))));
          control.disabled = facts.has(root);
          return control;
        });
        const write = button("Write: Dana is a contact", () => change(with_(writingContact(history))));
        write.disabled = !canWriteContact(history);
        const target = other(individual);
        const send = button(`Send all to ${nameOf(target)}`, () =>
          change({ ...histories, [target]: receivingAllOf(histories[target], history) }),
        );
        send.disabled = receivingAllOf(histories[target], history) === histories[target];
        return html(
          "div",
          "panel",
          html("h4", undefined, nameOf(individual)),
          html("p", "hint", "Receive, with what each links to:"),
          html("div", "buttons", ...receive),
          html("div", "buttons", write, send),
          html("h5", undefined, "Arrivals, in order"),
          arrivals(history),
        );
      }),
    );
    const now = rowsOf(histories);
    table.replaceChildren(...views.map((view) => viewRow(view, now, before)));
    actions.replaceChildren(
      html(
        "div",
        "buttons",
        button("Back to the story", () => change({ ...story })),
        button("Start both empty", () => change({ ...empty })),
      ),
      html("p", "hint", "New rows are marked; a row a view took back is struck through until the next change."),
    );
  };

  show();
}
