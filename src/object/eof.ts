import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { cdeEncodeOptions, encode, Tag } from "cbor2";

export const objectTag = 0x656f663f;
export const linkTag = 0x656f6621;

export type Blob = Uint8Array;

export const hexOf = (bytes: Uint8Array): string => bytesToHex(bytes);

export const blobOfText = (text: string): Blob => utf8ToBytes(text);

export const linkTextOf = (blob: Blob): string => `sha256:${bytesToHex(sha256(blob))}`;

const linkTo = (blob: Blob): Tag => new Tag(linkTag, sha256(blob));

export type Encoding = "deterministic" | "entryOrder";

const optionsOf = (encoding: Encoding) => (encoding === "deterministic" ? cdeEncodeOptions : {});

export const kinds = ["string", "integer", "boolean", "bytes", "link"] as const;

export type Kind = (typeof kinds)[number];

/** must: a `link` entry's value is the text of the blob it links to, so that the page can show that blob. */
export type Entry = { readonly key: string; readonly kind: Kind; readonly value: string };

export type Data = { readonly map: Map<string, unknown>; readonly targets: readonly Blob[] };

export type Problem =
  | { readonly kind: "duplicateKey"; readonly key: string }
  | { readonly kind: "notInteger"; readonly key: string }
  | { readonly kind: "notHex"; readonly key: string }
  | { readonly kind: "duplicateField"; readonly name: string };

export type Parsed = { readonly data: Data } | { readonly problem: Problem };

function valueOf(entry: Entry): unknown {
  switch (entry.kind) {
    case "string":
      return entry.value;
    case "integer": {
      const value = BigInt(entry.value);
      return Number.isSafeInteger(Number(value)) ? Number(value) : value;
    }
    case "boolean":
      return entry.value === "true";
    case "bytes":
      return hexToBytes(entry.value.toLowerCase());
    case "link":
      return linkTo(blobOfText(entry.value));
  }
}

function problemOf(entry: Entry): Problem | undefined {
  if (entry.kind === "integer" && !/^-?\d+$/.test(entry.value)) return { kind: "notInteger", key: entry.key };
  if (entry.kind === "bytes" && !/^([0-9a-f]{2})*$/i.test(entry.value)) return { kind: "notHex", key: entry.key };
  return undefined;
}

export function dataOf(entries: readonly Entry[]): Parsed {
  const map = new Map<string, unknown>();
  const targets: Blob[] = [];
  for (const entry of entries) {
    if (map.has(entry.key)) return { problem: { kind: "duplicateKey", key: entry.key } };
    const problem = problemOf(entry);
    if (problem !== undefined) return { problem };
    map.set(entry.key, valueOf(entry));
    if (entry.kind === "link") targets.push(blobOfText(entry.value));
  }
  return { data: { map, targets } };
}

export function objectOf(descriptor: Blob, data: unknown, encoding: Encoding): Blob {
  return encode(new Tag(objectTag, [linkTo(descriptor), data]), optionsOf(encoding));
}

export function attachmentsOf(descriptor: Blob, targets: readonly Blob[]): Blob[] {
  const seen = new Set<string>();
  return [descriptor, ...targets].filter((blob) => {
    const hex = hexOf(blob);
    if (seen.has(hex)) return false;
    seen.add(hex);
    return true;
  });
}

export const attachmentEncodingOf = (blob: Blob): Uint8Array => encode(blob);

export function bundleOf(root: Blob, attachments: readonly Blob[]): Blob {
  const parts = [root, ...attachments.map(attachmentEncodingOf)];
  const bundle = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    bundle.set(part, offset);
    offset += part.length;
  }
  return bundle;
}

export const schemaRoot: Blob = blobOfText("Estoc Schema");

export const fieldTypes = ["string", "integer", "boolean", "bytes", "link"] as const satisfies readonly Kind[];

export type FieldType = (typeof fieldTypes)[number];

export type Field = { readonly name: string; readonly type: FieldType; readonly isOptional: boolean };

export type Schema = { readonly title: string; readonly fields: readonly Field[] };

export function schemaDataOf(schema: Schema): Map<string, unknown> | { readonly problem: Problem } {
  const fields = new Map<string, unknown>();
  for (const field of schema.fields) {
    if (fields.has(field.name)) return { problem: { kind: "duplicateField", name: field.name } };
    const type = new Map<string, unknown>([["type", field.type]]);
    if (field.isOptional) type.set("optional", true);
    fields.set(field.name, type);
  }
  return new Map<string, unknown>([
    ["title", schema.title],
    ["fields", fields],
  ]);
}

export const schemaObjectOf = (schemaData: Map<string, unknown>): Blob => objectOf(schemaRoot, schemaData, "deterministic");

export const textField: Field = { name: "text", type: "string", isOptional: false };

type Example = { readonly schemaObject: Blob; readonly dataObject: Blob };

function exampleOf(schema: Schema, data: Map<string, unknown>): Example {
  const schemaData = schemaDataOf(schema);
  if ("problem" in schemaData) throw new Error(schemaData.problem.kind);
  const schemaObject = schemaObjectOf(schemaData);
  const dataObject = objectOf(schemaObject, data, "deterministic");
  return { schemaObject, dataObject };
}

export function textExample(title: string, text: string): Example {
  return exampleOf({ title, fields: [textField] }, new Map([[textField.name, text]]));
}

export function illustratedExample(title: string, text: string, image: Blob): Example {
  const imageField: Field = { name: "image", type: "link", isOptional: false };
  const data = new Map<string, unknown>([
    [textField.name, text],
    [imageField.name, linkTo(image)],
  ]);
  return exampleOf({ title, fields: [textField, imageField] }, data);
}

export type Relation = "oneObject" | "oneDescriptor" | "twoDescriptors";

export function relationOf(first: Example, second: Example): Relation {
  if (linkTextOf(first.dataObject) === linkTextOf(second.dataObject)) return "oneObject";
  return linkTextOf(first.schemaObject) === linkTextOf(second.schemaObject) ? "oneDescriptor" : "twoDescriptors";
}

export type Misfit =
  | { readonly kind: "unknownKey"; readonly key: string }
  | { readonly kind: "wrongType"; readonly key: string; readonly held: Kind; readonly type: FieldType }
  | { readonly kind: "missing"; readonly name: string };

export function misfitsOf(entries: readonly Entry[], schema: Schema): Misfit[] {
  const misfits: Misfit[] = [];
  for (const entry of entries) {
    const field = schema.fields.find((each) => each.name === entry.key);
    if (field === undefined) misfits.push({ kind: "unknownKey", key: entry.key });
    else if (field.type !== entry.kind) misfits.push({ kind: "wrongType", key: entry.key, held: entry.kind, type: field.type });
  }
  for (const field of schema.fields) {
    if (!field.isOptional && !entries.some((entry) => entry.key === field.name)) misfits.push({ kind: "missing", name: field.name });
  }
  return misfits;
}
