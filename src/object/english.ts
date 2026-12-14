import type { Copy } from "./copy.ts";

const quoted = (text: string): string => JSON.stringify(text);

const articled = (type: string): string => `${/^[aeiou]/.test(type) ? "an" : "a"} ${type}`;

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? "" : "s"}`;

export const english: Copy = {
  label(label) {
    switch (label.kind) {
      case "integer":
        return `${label.value}`;
      case "bytes":
        return `byte string of ${label.length}`;
      case "text":
        return quoted(label.text);
      case "array":
        return `array of ${label.length}`;
      case "map":
        return `map of ${label.length}`;
      case "tag": {
        const meanings = { object: "an object", descriptor: "the descriptor", link: "a link" } as const;
        return label.meaning === undefined ? `tag ${label.tag}` : `tag ${label.tag}, ${meanings[label.meaning]}`;
      }
      case "simple":
        return label.name;
    }
  },
  problem(problem) {
    switch (problem.kind) {
      case "duplicateKey":
        return `the key ${quoted(problem.key)} appears twice`;
      case "notInteger":
        return `${quoted(problem.key)} is not an integer`;
      case "notHex":
        return `${quoted(problem.key)} is not hexadecimal bytes`;
      case "duplicateField":
        return `the field ${quoted(problem.name)} appears twice`;
    }
  },
  misfit(misfit) {
    switch (misfit.kind) {
      case "unknownKey":
        return `the key ${quoted(misfit.key)} names no field`;
      case "wrongType":
        return `${quoted(misfit.key)} holds ${articled(misfit.held)}, and its field is ${articled(misfit.type)}`;
      case "missing":
        return `the field ${quoted(misfit.name)} is missing`;
    }
  },
  quoted,
  bytes: (count) => plural(count, "byte"),
  roles: { envelope: "object tag and array", descriptor: "descriptor", data: "data", link: "links in the data" },
  encodings: { deterministic: "Core deterministic: keys sorted", entryOrder: "Keys in the order above" },
  blob: {
    heading: "A blob, given as text",
    placeholder: "type anything",
    size: "Bytes",
    hexadecimal: "Hexadecimal",
    none: "(none)",
    link: "Link",
  },
  devices: {
    names: ["Written on one device", "Written on another"],
    descriptor: "Descriptor",
    text: "Text",
    descriptorLink: "Link of the descriptor's blob",
    objectLink: "Link of the object",
    relations: {
      oneObject: "One object. Both devices wrote the same bytes, so each gives it the same link, and a device that holds both holds it once.",
      oneDescriptor: "Two objects with one descriptor. Neither device asked the other, and both link to the same description.",
      twoDescriptors: "Two objects with two descriptors. The blobs that describe them differ, so their links differ.",
    },
  },
  entries: {
    key: "key",
    add: "Add an entry",
    newKey: (count) => `key${count}`,
    placeholders: { string: "text", integer: "42", boolean: "", bytes: "hexadecimal", link: "text of the linked blob" },
  },
  fields: { name: "name", optional: "optional", add: "Add a field", newName: (count) => `field${count}` },
  object: {
    descriptor: "Descriptor",
    asText: "A blob, given as text",
    data: "Data",
    encoding: "Encoding",
    heading: "This object",
    size: "Size",
    link: "Link",
    linksTo: "Links to",
    closure: "Closure",
    closureOf: (count) => `this object and the ${plural(count, "blob")} above, none of which is an object`,
    noObject: (problem) => `No object: ${problem}.`,
  },
  bundle: {
    summary: (bytes, attachments) => `The bundle: ${plural(bytes, "byte")}, the root and ${plural(attachments, "attachment")}`,
    root: "the root, its bytes unchanged",
    attachment: (name) => `${quoted(name)} as a byte string`,
  },
  schema: {
    heading: "Schema",
    title: "Title",
    verdict: "What it is",
    notDeterministic: "An object, and neither kind: it is not in the core deterministic encoding. Its links are still its links.",
    misfitsOf: (title) => `An object, and not a data object of ${quoted(title)}:`,
    fitsOf: (title) => `A data object of ${quoted(title)}.`,
    dataObject: "The data object",
    schemaObject: "Its descriptor, the schema object",
    schemaRoot: "Whose descriptor is the schema root",
    rootBlob: '"Estoc Schema", 12 bytes',
    dataLinksTo: "And the data links to",
    schemaObjectHeading: "The schema object",
    dataObjectHeading: "The data object",
  },
};
