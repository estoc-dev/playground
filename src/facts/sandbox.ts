import type { Copy } from "./copy.ts";
import { button, html } from "../shared/dom.ts";
import {
  canWriteContact,
  closureOf,
  factsOf,
  type History,
  type Individual,
  individuals,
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

function rowsOf(histories: Histories): Rows {
  const of = (individual: Individual) => {
    const facts = factsOf(histories[individual]);
    return new Map(views.map((view) => [view.id, view.rowsOf(facts)] as const));
  };
  return { alice: of("alice"), bob: of("bob") };
}

function arrivals(history: History, copy: Copy): HTMLElement {
  if (history.length === 0) return html("p", "none", copy.sandbox.nothingYet);
  return html(
    "ol",
    "arrivals",
    ...history.map(({ roots, own }) => {
      // why: a blob that another one of the same arrival reaches came as part of that one's closure.
      const tops = roots.filter((root) => !roots.some((each) => each !== root && closureOf(each).includes(root)));
      const labels = tops.map((root) => copy.blobs[root].label);
      return html("li", own ? "own" : undefined, labels.join(copy.separator), own ? copy.writtenHere : "");
    }),
  );
}

function cell(rows: readonly Row[], before: readonly Row[] | undefined, copy: Copy): HTMLElement {
  const withdrawn = (before ?? []).filter((row) => !rows.some((each) => each.key === row.key));
  const items = [
    ...rows.map((row) => {
      const isNew = before !== undefined && !before.some((each) => each.key === row.key);
      return html("li", isNew ? "row new" : "row", row.textIn(copy));
    }),
    ...withdrawn.map((row) => html("li", "row withdrawn", html("s", undefined, row.textIn(copy)), html("span", "why", copy.sandbox.withdrawn))),
  ];
  return items.length === 0 ? html("p", "none", copy.none) : html("ul", "rows", ...items);
}

function viewRow(view: View, now: Rows, before: Rows | undefined, copy: Copy): HTMLElement {
  const agree = sameRows(now.alice.get(view.id) ?? [], now.bob.get(view.id) ?? []);
  const head = html(
    "div",
    "view-head",
    html("h5", undefined, copy.views[view.id]),
    html("span", view.takesUnseenAsAbsent ? "tag changes" : "tag grows", view.takesUnseenAsAbsent ? copy.sandbox.canChange : copy.sandbox.onlyGrows),
    html("span", agree ? "agreement agree" : "agreement differ", agree ? copy.agree : copy.differ),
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
          html("span", "who", copy.individuals[individual]),
          cell(now[individual].get(view.id) ?? [], before?.[individual].get(view.id), copy),
        ),
      ),
    ),
  );
}

export function mountSandbox(root: HTMLElement, copy: Copy): void {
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
          const control = button(copy.sandbox.receiving[root], () => change(with_(receiving(history, root))));
          control.disabled = facts.has(root);
          return control;
        });
        const write = button(copy.sandbox.writeContact, () => change(with_(writingContact(history))));
        write.disabled = !canWriteContact(history);
        const target = other(individual);
        const send = button(copy.sandbox.sendAll(copy.individuals[target]), () =>
          change({ ...histories, [target]: receivingAllOf(histories[target], history) }),
        );
        send.disabled = receivingAllOf(histories[target], history) === histories[target];
        return html(
          "div",
          "panel",
          html("h4", undefined, copy.individuals[individual]),
          html("p", "hint", copy.sandbox.receiveHint),
          html("div", "buttons", ...receive),
          html("div", "buttons", write, send),
          html("h5", undefined, copy.arrivalsInOrder),
          arrivals(history, copy),
        );
      }),
    );
    const now = rowsOf(histories);
    table.replaceChildren(...views.map((view) => viewRow(view, now, before, copy)));
    actions.replaceChildren(
      html(
        "div",
        "buttons",
        button(copy.sandbox.backToStory, () => change({ ...story })),
        button(copy.sandbox.startEmpty, () => change({ ...empty })),
      ),
      html("p", "hint", copy.sandbox.legend),
    );
  };

  show();
}
