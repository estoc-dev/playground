// A small part of the universe, the blobs of one story: Dana lists two keys in her profile, sends two
// messages signed with key A, and drops key A from her profile when the phone that holds it is lost.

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
  readonly short: string;
  readonly label: string;
  readonly fields?: string;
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
    short: "Profile",
    label: "The Profile schema",
    fields: "How to read a profile: whose it is, its version, the keys it lists.",
  },
  {
    id: "keySchema",
    name: "0b6d",
    bytes: "d9 d9 f7 82 64 73 65 6c",
    links: [],
    schema: "keySchema",
    short: "Key",
    label: "The Key schema",
    fields: "How to read a public key.",
  },
  {
    id: "messageSchema",
    name: "f27c",
    bytes: "d9 d9 f7 82 64 73 65 6c",
    links: [],
    schema: "messageSchema",
    short: "Message",
    label: "The Message schema",
    fields: "How to read a message: its text, the key that signed it, what it carries.",
  },
  {
    id: "contactSchema",
    name: "4d90",
    bytes: "d9 d9 f7 82 64 73 65 6c",
    links: [],
    schema: "contactSchema",
    short: "Contact",
    label: "The Contact schema",
    fields: "How to read a contact: the profile it points to.",
  },
  {
    id: "keyA",
    name: "5b07",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: [],
    schema: "keySchema",
    short: "A",
    label: "Key A",
    fields: "A public key. Its secret half is on Dana's phone.",
  },
  {
    id: "keyB",
    name: "e9d2",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: [],
    schema: "keySchema",
    short: "B",
    label: "Key B",
    fields: "A public key. Its secret half is on Dana's laptop.",
  },
  {
    id: "v1",
    name: "7f3a",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["keyA", "keyB"],
    schema: "profileSchema",
    short: "v1",
    label: "Dana's profile, version 1",
    fields: "Dana, version 1, lists keys A and B.",
    version: 1,
    lists: ["keyA", "keyB"],
  },
  {
    id: "v2",
    name: "19c4",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["keyB"],
    schema: "profileSchema",
    short: "v2",
    label: "Dana's profile, version 2",
    fields: "Dana, version 2, lists key B only: the phone with key A is lost.",
    version: 2,
    lists: ["keyB"],
  },
  {
    id: "lunch",
    name: "a0e6",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["keyA", "photo"],
    schema: "messageSchema",
    short: "Lunch?",
    label: "\"Lunch?\"",
    fields: "The text \"Lunch?\", signed with key A, carrying a photo.",
    signedWith: "keyA",
  },
  {
    id: "onMyWay",
    name: "d35b",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["keyA"],
    schema: "messageSchema",
    short: "On my way",
    label: "\"On my way\"",
    fields: "The text \"On my way\", signed with key A.",
    signedWith: "keyA",
  },
  {
    id: "photo",
    name: "68f1",
    bytes: "ff d8 ff e0 00 10 4a 46",
    links: [],
    short: "photo",
    label: "A photo",
  },
  {
    id: "contact",
    name: "b2a9",
    bytes: "d9 d9 f7 82 d8 2a 58 25",
    links: ["v1"],
    schema: "contactSchema",
    short: "Dana",
    label: "Contact: Dana",
    fields: "A contact, pointing to Dana's profile.",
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

export const nameOf = (individual: Individual): string => (individual === "alice" ? "Alice" : "Bob");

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
export const receivable: readonly BlobId[] = ["v1", "v2", "lunch", "onMyWay"];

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

export type Row = {
  /** What tells two rows apart: the same content is the same row. */
  readonly key: string;
  readonly text: string;
  /** The blobs the row is about, to light up in a picture. */
  readonly about: readonly BlobId[];
};

export type View = {
  readonly id: string;
  readonly title: string;
  /** Whether it takes what is not seen as not there, so that more facts can take a row away. */
  readonly takesUnseenAsAbsent: boolean;
  rowsOf(facts: Facts): Row[];
};

const held = (facts: Facts, test: (blob: Blob) => boolean): Blob[] =>
  [...facts.keys()].map(blobOf).filter(test);

const keyName = (id: BlobId): string => blobOf(id).label;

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

export const versionsView: View = {
  id: "versions",
  title: "Dana's profile versions",
  takesUnseenAsAbsent: false,
  rowsOf: (facts) =>
    profiles(facts)
      .sort((one, other) => (one.version ?? 0) - (other.version ?? 0))
      .map((profile) => ({ key: profile.id, text: profile.fields ?? profile.label, about: [profile.id] })),
};

export const signedView: View = {
  id: "signed",
  title: "Each message and the key that signed it",
  takesUnseenAsAbsent: false,
  rowsOf: (facts) =>
    messages(facts).map((message) => ({
      key: `${message.id} signed with ${message.signedWith}`,
      text: `${keyName(message.signedWith!)} signed ${message.label}`,
      about: [message.id, message.signedWith!],
    })),
};

export const currentView: View = {
  id: "current",
  title: "Dana's current profile",
  takesUnseenAsAbsent: true,
  rowsOf: (facts) => {
    const current = currentAmong(profiles(facts));
    return current === undefined ? [] : [{ key: current.id, text: current.label, about: [current.id] }];
  },
};

export const trustedNowView: View = {
  id: "trustedNow",
  title: "Messages her current profile trusts",
  takesUnseenAsAbsent: true,
  rowsOf: (facts) => {
    const current = currentAmong(profiles(facts));
    return messages(facts)
      .filter((message) => isTrustedBy(message, current))
      .map((message) => ({ key: message.id, text: message.label, about: [message.id] }));
  },
};

export const trustedWhenItCameView: View = {
  id: "trustedWhenItCame",
  title: "Messages trusted when they came",
  takesUnseenAsAbsent: false,
  rowsOf: (facts) =>
    messages(facts)
      .filter((message) => {
        const came = facts.get(message.id)!.arrival;
        const before = profiles(facts).filter((profile) => facts.get(profile.id)!.arrival <= came);
        return isTrustedBy(message, currentAmong(before));
      })
      .map((message) => ({ key: message.id, text: message.label, about: [message.id] })),
};

export const contactsView: View = {
  id: "contacts",
  title: "Contacts it wrote itself",
  takesUnseenAsAbsent: false,
  rowsOf: (facts) =>
    [...facts.values()]
      .filter(({ blob, own }) => own && blobOf(blob).schema === "contactSchema")
      .map(({ blob }) => ({ key: blob, text: blobOf(blob).label, about: [blob] })),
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
