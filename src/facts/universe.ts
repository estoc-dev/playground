// A small part of the universe, the blobs of one story: Dana lists two keys in her profile, sends two
// messages signed with key A, and drops key A from her profile when the phone that holds it is lost.
// What the page says about them, in each language, is in a Copy.

import type { Copy } from "./copy.ts";

export type BlobId =
  | "profileSchema"
  | "keySchema"
  | "messageSchema"
  | "contactSchema"
  | "keyA"
  | "keyB"
  | "v1"
  | "v2"
  | "lunch"
  | "onMyWay"
  | "photo"
  | "contact";

export type Blob = {
  readonly id: BlobId;
  /** The start of its hash. */
  readonly name: string;
  /** The start of its bytes. */
  readonly bytes: string;
  /** The names it holds, apart from that of its schema. */
  readonly links: readonly BlobId[];
  /** The schema an object names; a schema names itself. Plain bytes name none. */
  readonly schema?: BlobId;
  readonly version?: number;
  readonly lists?: readonly BlobId[];
  readonly signedWith?: BlobId;
};

export const blobs: readonly Blob[] = [
  {
    id: "profileSchema",
    name: "c41e",
    bytes: "d9 d9 f7 82 64 73 65 6c",
    links: [],
    schema: "profileSchema",
  },
  {
    id: "keySchema",
    name: "0b6d",
    bytes: "d9 d9 f7 82 64 73 65 6c",
    links: [],
    schema: "keySchema",
  },
  {
    id: "messageSchema",
    name: "f27c",
    bytes: "d9 d9 f7 82 64 73 65 6c",
    links: [],
    schema: "messageSchema",
  },
  {
    id: "contactSchema",
    name: "4d90",
    bytes: "d9 d9 f7 82 64 73 65 6c",
    links: [],
    schema: "contactSchema",
  },
  {
    id: "keyA",
    name: "5b07",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: [],
    schema: "keySchema",
  },
  {
    id: "keyB",
    name: "e9d2",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: [],
    schema: "keySchema",
  },
  {
    id: "v1",
    name: "7f3a",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["keyA", "keyB"],
    schema: "profileSchema",
    version: 1,
    lists: ["keyA", "keyB"],
  },
  {
    id: "v2",
    name: "19c4",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["keyB"],
    schema: "profileSchema",
    version: 2,
    lists: ["keyB"],
  },
  {
    id: "lunch",
    name: "a0e6",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["keyA", "photo"],
    schema: "messageSchema",
    signedWith: "keyA",
  },
  {
    id: "onMyWay",
    name: "d35b",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["keyA"],
    schema: "messageSchema",
    signedWith: "keyA",
  },
  {
    id: "photo",
    name: "68f1",
    bytes: "ff d8 ff e0 00 10 4a 46",
    links: [],
  },
  {
    id: "contact",
    name: "b2a9",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["v1"],
    schema: "contactSchema",
  },
];

const byId = new Map<BlobId, Blob>(blobs.map((blob) => [blob.id, blob]));

export function blobOf(id: BlobId): Blob {
  const blob = byId.get(id);
  if (blob === undefined) throw new Error(`no blob ${id}`);
  return blob;
}

/** What a blob names: the blobs it links to, and its schema unless it is its own. */
export function namedBy(id: BlobId): BlobId[] {
  const { links, schema } = blobOf(id);
  return schema === undefined || schema === id ? [...links] : [...links, schema];
}

/** The blob and every blob it reaches. */
export function closureOf(id: BlobId): BlobId[] {
  const reached: BlobId[] = [];
  const visit = (at: BlobId): void => {
    if (reached.includes(at)) return;
    reached.push(at);
    for (const next of namedBy(at)) visit(next);
  };
  visit(id);
  return reached;
}

export const isObject = (id: BlobId): boolean => blobOf(id).schema !== undefined;

// Individuals and their facts.

export type Individual = "alice" | "bob";

export const individuals: readonly Individual[] = ["alice", "bob"];

/** One arrival: blobs that came together, each with its closure, or a statement the individual wrote itself. */
export type Arrival = { readonly roots: readonly BlobId[]; readonly own?: boolean };

export type History = readonly Arrival[];

export type Fact = {
  readonly blob: BlobId;
  /** Which arrival brought it, counting from 1. */
  readonly arrival: number;
  /** Whether the individual wrote it itself. */
  readonly own: boolean;
};

export type Facts = ReadonlyMap<BlobId, Fact>;

export function factsOf(history: History): Facts {
  const facts = new Map<BlobId, Fact>();
  history.forEach(({ roots, own }, at) => {
    for (const root of roots) {
      const held = facts.get(root);
      // why: an individual can say itself what it already holds from someone else; the bytes are the same.
      if (own === true && held !== undefined) facts.set(root, { ...held, own: true });
      for (const blob of closureOf(root)) {
        if (!facts.has(blob)) facts.set(blob, { blob, arrival: at + 1, own: own === true && blob === root });
      }
    }
  });
  return facts;
}

export const story: Readonly<Record<Individual, History>> = {
  alice: [{ roots: ["v1"] }, { roots: ["contact"], own: true }, { roots: ["lunch"] }, { roots: ["onMyWay"] }],
  bob: [{ roots: ["v1"] }, { roots: ["lunch"] }, { roots: ["v2"] }, { roots: ["onMyWay"] }],
};

/** What can be handed to an individual: each brings its closure along. */
export const receivable = ["v1", "v2", "lunch", "onMyWay"] as const satisfies readonly BlobId[];

export type Receivable = (typeof receivable)[number];

export function receiving(history: History, root: BlobId): History {
  return factsOf(history).has(root) ? history : [...history, { roots: [root] }];
}

/** A contact points to a profile, so it can be written once the profile is held. */
export const canWriteContact = (history: History): boolean => {
  const facts = factsOf(history);
  return facts.has("v1") && facts.get("contact")?.own !== true;
};

export function writingContact(history: History): History {
  return canWriteContact(history) ? [...history, { roots: ["contact"], own: true }] : history;
}

/** Everything one individual holds, sent to another in one arrival. What the sender wrote itself arrives as a plain fact. */
export function receivingAllOf(history: History, from: History): History {
  const held = factsOf(history);
  const sent = [...factsOf(from).values()]
    .sort((one, other) => one.arrival - other.arrival)
    .map(({ blob }) => blob)
    .filter((blob) => !held.has(blob));
  return sent.length === 0 ? history : [...history, { roots: sent }];
}

// Views.

export type ViewId = "versions" | "signed" | "current" | "trustedNow" | "trustedWhenItCame" | "contacts";

export type Row = {
  /** What tells two rows apart: the same content is the same row. */
  readonly key: string;
  /** The blobs the row is about, to light up in a picture. */
  readonly about: readonly BlobId[];
  textIn(copy: Copy): string;
};

export type View = {
  readonly id: ViewId;
  /** Whether it takes what is not seen as not there, so that more facts can take a row away. */
  readonly takesUnseenAsAbsent: boolean;
  rowsOf(facts: Facts): Row[];
};

const held = (facts: Facts, test: (blob: Blob) => boolean): Blob[] =>
  [...facts.keys()].map(blobOf).filter(test);

function currentAmong(profiles: readonly Blob[]): Blob | undefined {
  return [...profiles].sort((one, other) => (other.version ?? 0) - (one.version ?? 0))[0];
}

const isTrustedBy = (message: Blob, profile: Blob | undefined): boolean =>
  profile !== undefined && message.signedWith !== undefined && (profile.lists ?? []).includes(message.signedWith);

/** A short name made from a row's content, as a hash would be: the same content gives the same name. */
export function nameOfRow(key: string): string {
  let hash = 0x811c9dc5;
  for (const char of key) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0").slice(0, 4);
}

const profiles = (facts: Facts) => held(facts, (blob) => blob.version !== undefined);
const messages = (facts: Facts) => held(facts, (blob) => blob.signedWith !== undefined);

/** A row that is one blob, said by its label. */
const rowOf = (id: BlobId): Row => ({ key: id, about: [id], textIn: (copy) => copy.blobs[id].label });

export const versionsView: View = {
  id: "versions",
  takesUnseenAsAbsent: false,
  rowsOf: (facts) =>
    profiles(facts)
      .sort((one, other) => (one.version ?? 0) - (other.version ?? 0))
      .map(({ id }) => ({ ...rowOf(id), textIn: (copy) => copy.blobs[id].fields ?? copy.blobs[id].label })),
};

export const signedView: View = {
  id: "signed",
  takesUnseenAsAbsent: false,
  rowsOf: (facts) =>
    messages(facts).map(({ id, signedWith }) => ({
      key: `${id} signed with ${signedWith}`,
      about: [id, signedWith!],
      textIn: (copy) => copy.signed(copy.blobs[signedWith!].label, copy.blobs[id].label),
    })),
};

export const currentView: View = {
  id: "current",
  takesUnseenAsAbsent: true,
  rowsOf: (facts) => {
    const current = currentAmong(profiles(facts));
    return current === undefined ? [] : [rowOf(current.id)];
  },
};

export const trustedNowView: View = {
  id: "trustedNow",
  takesUnseenAsAbsent: true,
  rowsOf: (facts) => {
    const current = currentAmong(profiles(facts));
    return messages(facts)
      .filter((message) => isTrustedBy(message, current))
      .map(({ id }) => rowOf(id));
  },
};

export const trustedWhenItCameView: View = {
  id: "trustedWhenItCame",
  takesUnseenAsAbsent: false,
  rowsOf: (facts) =>
    messages(facts)
      .filter((message) => {
        const came = facts.get(message.id)!.arrival;
        const before = profiles(facts).filter((profile) => facts.get(profile.id)!.arrival <= came);
        return isTrustedBy(message, currentAmong(before));
      })
      .map(({ id }) => rowOf(id)),
};

export const contactsView: View = {
  id: "contacts",
  takesUnseenAsAbsent: false,
  rowsOf: (facts) =>
    [...facts.values()]
      .filter(({ blob, own }) => own && blobOf(blob).schema === "contactSchema")
      .map(({ blob }) => rowOf(blob)),
};

export const views: readonly View[] = [
  versionsView,
  signedView,
  currentView,
  trustedNowView,
  trustedWhenItCameView,
  contactsView,
];

export const sameRows = (one: readonly Row[], other: readonly Row[]): boolean =>
  one.length === other.length && one.every((row) => other.some((each) => each.key === row.key));
