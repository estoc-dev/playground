import type { StepId } from "./path.ts";
import type { BlobId, Individual, Receivable, ViewId } from "./universe.ts";

/** What the page says, in one language. */
export type Copy = {
  readonly blobs: Readonly<Record<BlobId, BlobText>>;
  readonly individuals: Readonly<Record<Individual, string>>;
  readonly views: Readonly<Record<ViewId, string>>;
  readonly steps: Readonly<Record<StepId, StepText>>;
  /** What stands between two sentences. */
  readonly gap: string;
  /** What stands between the items of a list. */
  readonly separator: string;
  /** A row pairing a message with the key that signed it. */
  signed(key: string, message: string): string;
  readonly none: string;
  readonly agree: string;
  readonly differ: string;
  /** Put after an arrival the individual wrote itself. */
  readonly writtenHere: string;
  readonly arrivalsInOrder: string;
  readonly path: PathText;
  readonly sandbox: SandboxText;
};

export type BlobText = {
  /** What fits inside its box in the picture. */
  readonly short: string;
  readonly label: string;
  /** What an object says, read through its schema. */
  readonly fields?: string;
};

export type StepText = {
  readonly title: string;
  readonly caption: string;
  readonly detail: string;
};

export type PathText = {
  count(step: number, total: number): string;
  stepLabel(step: number, title: string): string;
  readonly factsOf: string;
  readonly previous: string;
  readonly next: string;
  readonly scrollHint: string;
  /** The label on the field of blobs no one in the story holds. */
  readonly universe: string;
  readonly aBlob: string;
  blobNamed(name: string): string;
  bytesBegin(bytes: Node): (string | Node)[];
  bytesAndName(bytes: Node, name: string): (string | Node)[];
  readonly namesItself: string;
  namesSchema(schema: string): string;
  readonly plainBytes: string;
  /** The closure of a blob that reaches `others` more. */
  closure(others: number): string;
  holds(individual: string, held: number, drawn: number, missing: readonly string[]): string;
  verdictOn(view: string, verdict: string): string;
};

export type SandboxText = {
  readonly receiveHint: string;
  readonly receiving: Readonly<Record<Receivable, string>>;
  readonly writeContact: string;
  sendAll(to: string): string;
  readonly nothingYet: string;
  /** Put after a row a view took back. */
  readonly withdrawn: string;
  readonly onlyGrows: string;
  readonly canChange: string;
  readonly backToStory: string;
  readonly startEmpty: string;
  readonly legend: string;
};
