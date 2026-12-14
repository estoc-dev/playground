import { hexOf, linkTag, objectTag } from "./eof.ts";

export type Role = "envelope" | "descriptor" | "data" | "link" | "plain";

export type Item = {
  readonly head: string;
  readonly content: string;
  readonly label: string;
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
  const head = width === 0 ? hexOf(bytes.subarray(start, headEnd)) : `${hexOf(bytes.subarray(start, start + 1))} ${hexOf(bytes.subarray(start + 1, headEnd))}`;
  const leaf = (label: string, content = "", next = headEnd): Parsed => ({
    item: { head, content, label, children: [], role: "plain" },
    next,
  });
  const count = Number(argument);
  switch (major) {
    case 0:
      return leaf(`${argument}`);
    case 1:
      return leaf(`${-1n - argument}`);
    case 2:
      return leaf(`byte string of ${count}`, hexOf(bytes.subarray(headEnd, headEnd + count)), headEnd + count);
    case 3:
      return leaf(JSON.stringify(decoder.decode(bytes.subarray(headEnd, headEnd + count))), hexOf(bytes.subarray(headEnd, headEnd + count)), headEnd + count);
    case 4:
    case 5: {
      const children: Item[] = [];
      let next = headEnd;
      for (let i = 0; i < (major === 4 ? count : count * 2); i++) {
        const parsed = itemAt(bytes, next);
        children.push(parsed.item);
        next = parsed.next;
      }
      return { item: { head, content: "", label: `${major === 4 ? "array" : "map"} of ${count}`, children, role: "plain" }, next };
    }
    case 6: {
      const inner = itemAt(bytes, headEnd);
      return { item: { head, content: "", label: `tag ${argument}`, children: [inner.item], role: "plain" }, next: inner.next };
    }
    default:
      return leaf(info === 20 ? "false" : info === 21 ? "true" : info === 22 ? "null" : "simple or float");
  }
}

const withRole = (item: Item, role: Role): Item => ({ ...item, role });

const throughout = (item: Item, role: Role): Item => ({ ...item, role, children: item.children.map((child) => throughout(child, role)) });

function marked(item: Item, role: Role): Item {
  const isLink = item.label === `tag ${linkTag}`;
  return {
    ...item,
    label: isLink ? `${item.label}, a link` : item.label,
    role: isLink ? "link" : role,
    children: item.children.map((child) => marked(child, isLink ? "link" : role)),
  };
}

export function anatomyOf(object: Uint8Array): Item {
  const root = itemAt(object, 0).item;
  const array = root.children[0];
  const [descriptor, data] = array?.children ?? [];
  if (root.label !== `tag ${objectTag}` || array === undefined || descriptor === undefined || data === undefined) {
    throw new Error("not an object");
  }
  return {
    ...withRole(root, "envelope"),
    label: `${root.label}, an object`,
    children: [{ ...withRole(array, "envelope"), children: [{ ...throughout(descriptor, "descriptor"), label: `${descriptor.label}, the descriptor` }, marked(data, "data")] }],
  };
}
