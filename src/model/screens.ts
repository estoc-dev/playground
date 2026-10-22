export type Kind = "data" | "semantics" | "effect";

export type Term = {
  readonly name: string;
  readonly kind: Kind;
  readonly note?: string;
  readonly detail: string;
};

export type Arrow = {
  readonly label: string;
  readonly back?: boolean;
};

export type Screen = {
  readonly id: string;
  readonly from: Term;
  readonly to: Term;
  readonly arrows: readonly Arrow[];
  readonly caption: string;
};

const data: Term = {
  name: "Data",
  kind: "data",
  detail:
    "In Estoc, data has one form, the object: bytes named by their own hash, carrying the data that describes their structure, and meaning nothing on their own. That structure is the schema, and it is the object's own. Today an object is JSON with a JSON Schema; another encoding, with a schema language of its own, would be another instance of the same form.",
};

const semantics: Term = {
  name: "Semantics",
  kind: "semantics",
  detail:
    "A meaning in a form a machine can run: code. The program that reads holds it and the data does not carry it, so one object can be read under several semantics, each giving a value of that program's own.",
};

const system: Term = {
  name: "System",
  kind: "semantics",
  note: "a semantics",
  detail:
    "Whatever runs a semantics: a program, a device, a service. Estoc is one system among many, and claims no more of the data than any other.",
};

const effect: Term = {
  name: "Effect",
  kind: "effect",
  detail:
    "What executing a semantics changes outside it: bytes handed to a transport, a file kept, something shown. Sending a message is one, and its data arrives at another system.",
};

export const screens: readonly Screen[] = [
  {
    id: "interpretation",
    from: data,
    to: semantics,
    arrows: [{ label: "interpretation" }],
    caption: "Data can be transferred. To be understood, it has to be turned into a semantics.",
  },
  {
    id: "systems",
    from: system,
    to: system,
    arrows: [{ label: "data" }, { label: "data", back: true }],
    caption: "Each semantics is a system. Life on the network is many small systems sending each other data.",
  },
  {
    id: "execution",
    from: semantics,
    to: effect,
    arrows: [{ label: "execution" }],
    caption: "A semantics can be executed, and that has an effect. A mailbox's data, given its semantics, really sends.",
  },
];
