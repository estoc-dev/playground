import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  closureOf,
  contactsView,
  currentView,
  factsOf,
  type History,
  receivable,
  receivingAllOf,
  receiving,
  signedView,
  story,
  trustedNowView,
  trustedWhenItCameView,
  versionsView,
  type View,
  views,
  writingContact,
} from "../src/facts/universe.ts";

const keys = (view: View, history: History) => view.rowsOf(factsOf(history)).map((row) => row.key).sort();

describe("the story", () => {
  test("Alice takes version 1 for current and Bob version 2", () => {
    assert.deepEqual(keys(currentView, story.alice), ["v1"]);
    assert.deepEqual(keys(currentView, story.bob), ["v2"]);
  });

  test("Alice trusts both messages signed with key A now, and Bob neither", () => {
    assert.deepEqual(keys(trustedNowView, story.alice), ["lunch", "onMyWay"]);
    assert.deepEqual(keys(trustedNowView, story.bob), []);
  });

  test("Bob trusted \"Lunch?\" when it came, and not \"On my way\", which came after version 2", () => {
    assert.deepEqual(keys(trustedWhenItCameView, story.bob), ["lunch"]);
  });

  test("once each sends the other everything, they agree on the first four views and differ on the last two", () => {
    const alice = receivingAllOf(story.alice, story.bob);
    const bob = receivingAllOf(story.bob, story.alice);
    assert.deepEqual([...factsOf(alice).keys()].sort(), [...factsOf(bob).keys()].sort());
    for (const view of [versionsView, signedView, currentView, trustedNowView]) assert.deepEqual(keys(view, alice), keys(view, bob), view.title);
    for (const view of [trustedWhenItCameView, contactsView]) assert.notDeepEqual(keys(view, alice), keys(view, bob), view.title);
  });
});

type Step = (history: History) => History;

const steps: readonly Step[] = [
  ...receivable.map((root): Step => (history) => receiving(history, root)),
  writingContact,
  (history) => receivingAllOf(history, story.bob),
];

function* histories(length: number, from: History = []): Generator<readonly History[]> {
  if (length === 0) return;
  for (const step of steps) {
    const next = step(from);
    yield [from, next];
    yield* histories(length - 1, next);
  }
}

test("Bob can say himself what he holds from Alice", () => {
  const bob = writingContact(receivingAllOf(story.bob, story.alice));
  assert.deepEqual(keys(contactsView, receivingAllOf(story.bob, story.alice)), []);
  assert.deepEqual(keys(contactsView, bob), ["contact"]);
});

describe("every history of up to four steps", () => {
  test("holds the closure of each fact", () => {
    for (const [, history] of histories(4)) {
      const facts = factsOf(history!);
      for (const blob of facts.keys()) for (const reached of closureOf(blob)) assert.ok(facts.has(reached), `${blob} without ${reached}`);
    }
  });

  test("takes no row away from a view that does not take the unseen as absent", () => {
    for (const [before, after] of histories(4)) {
      for (const view of views.filter((each) => !each.takesUnseenAsAbsent)) {
        const now = keys(view, after!);
        for (const key of keys(view, before!)) assert.ok(now.includes(key), `${view.title} lost ${key}`);
      }
    }
  });

  test("takes a row away from each view that does take the unseen as absent, in some history", () => {
    for (const view of views.filter((each) => each.takesUnseenAsAbsent)) {
      let lost = false;
      for (const [before, after] of histories(4)) {
        const now = keys(view, after!);
        if (keys(view, before!).some((key) => !now.includes(key))) lost = true;
      }
      assert.ok(lost, view.title);
    }
  });
});
