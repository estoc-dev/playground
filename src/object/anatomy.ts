import { hexOf, linkTag, objectTag } from "./eof.ts";

export type Role = "envelope" | "descriptor" | "data" | "link" | "plain";

export type Label =
  | { readonly kind: "integer"; readonly value: bigint }
  | { readonly kind: "bytes"; readonly length: number }
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "array"; readonly length: number }
  | { readonly kind: "map"; readonly length: number }
  | { readonly kind: "tag"; readonly tag: bigint; readonly meaning?: "object" | "descriptor" | "link" }
  | { readonly kind: "simple"; readonly name: string };

export type Item = {
  readonly head: string;
  readonly content: string;
  readonly label: Label;
  readonly children: readonly Item[];
  readonly role: Role;
};

type Parsed = { readonly item: Item; readonly next: number };

const decoder = new TextDecoder();

// why: the page shows an item's bytes beside what they mean, which a decoder that returns values does not give.
function itemAt(bytes: Uint8Array, start: number): Parsed {
  const initial = bytes[start] ?? 0;
  const major = initial >> 5;
  const info = initial & 31;
  const width = info < 24 ? 0 : 2 ** (info - 24);
  let argument = BigInt(info < 24 ? info : 0);
  for (let i = 1; i <= width; i++) argument = (argument << 8n) | BigInt(bytes[start + i] ?? 0);
  const headEnd = start + 1 + width;
  const head =
    width === 0 ? hexOf(bytes.subarray(start, headEnd)) : `${hexOf(bytes.subarray(start, start + 1))} ${hexOf(bytes.subarray(start + 1, headEnd))}`;
  const count = Number(argument);
  const leaf = (label: Label, end = headEnd): Parsed => ({
    item: { head, content: hexOf(bytes.subarray(headEnd, end)), label, children: [], role: "plain" },
    next: end,
  });
  switch (major) {
    case 0:
      return leaf({ kind: "integer", value: argument });
    case 1:
      return leaf({ kind: "integer", value: -1n - argument });
    case 2:
      return leaf({ kind: "bytes", length: count }, headEnd + count);
    case 3:
      return leaf({ kind: "text", text: decoder.decode(bytes.subarray(headEnd, headEnd + count)) }, headEnd + count);
    case 4:
    case 5: {
      const children: Item[] = [];
      let next = headEnd;
      for (let i = 0; i < (major === 4 ? count : count * 2); i++) {
        const parsed = itemAt(bytes, next);
        children.push(parsed.item);
        next = parsed.next;
      }
      const label: Label = { kind: major === 4 ? "array" : "map", length: count };
      return { item: { head, content: "", label, children, role: "plain" }, next };
    }
    case 6: {
      const inner = itemAt(bytes, headEnd);
      return { item: { head, content: "", label: { kind: "tag", tag: argument }, children: [inner.item], role: "plain" }, next: inner.next };
    }
    default:
      return leaf({ kind: "simple", name: info === 20 ? "false" : info === 21 ? "true" : info === 22 ? "null" : "simple or float" });
  }
}

const isLink = (item: Item): boolean => item.label.kind === "tag" && item.label.tag === BigInt(linkTag);

const meaning = (item: Item, meaning: "object" | "descriptor" | "link"): Label =>
  item.label.kind === "tag" ? { ...item.label, meaning } : item.label;

const throughout = (item: Item, role: Role): Item => ({ ...item, role, children: item.children.map((child) => throughout(child, role)) });

function marked(item: Item, role: Role): Item {
  if (isLink(item)) return { ...throughout(item, "link"), label: meaning(item, "link") };
  return { ...item, role, children: item.children.map((child) => marked(child, role)) };
}

export function anatomyOf(object: Uint8Array): Item {
  const root = itemAt(object, 0).item;
  const array = root.children[0];
  const [descriptor, data] = array?.children ?? [];
  if (root.label.kind !== "tag" || root.label.tag !== BigInt(objectTag) || array === undefined || descriptor === undefined || data === undefined) {
    throw new Error("not an object");
  }
  return {
    ...root,
    role: "envelope",
    label: meaning(root, "object"),
    children: [
      {
        ...array,
        role: "envelope",
        children: [{ ...throughout(descriptor, "descriptor"), label: meaning(descriptor, "descriptor") }, marked(data, "data")],
      },
    ],
  };
}
