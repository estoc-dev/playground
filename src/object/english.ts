import type { Copy } from "./copy.ts";

const quoted = (text: string): string => JSON.stringify(text);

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
        return `The schema has no field named ${quoted(misfit.key)}.`;
      case "wrongType":
        return `The expected type for ${quoted(misfit.key)} is ${misfit.type}. The value has type ${misfit.held}.`;
      case "missing":
        return `The required field ${quoted(misfit.name)} is missing.`;
    }
  },
  quoted,
  bytes: (count) => plural(count, "byte"),
  roles: { envelope: "object tag and array", descriptor: "descriptor", data: "data", link: "links in the data" },
  encodings: { deterministic: "Sort by encoded key", entryOrder: "Use input order" },
  blob: {
    heading: "Enter a blob as text",
    placeholder: "type anything",
    size: "Bytes",
    hexadecimal: "Hexadecimal",
    none: "(none)",
    link: "Link",
  },
  comparison: {
    names: ["First draft", "Second draft"],
    title: "Schema title",
    schemaLink: "Link to the schema",
    relations: {
      oneObject: "The schema and the data match. Both sides have written the same object.",
      oneDescriptor: "The two objects share a schema and have different data.",
      twoDescriptors: "The schemas have the same fields but different titles. Each schema has its own link, so the two objects differ too.",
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
    asText: "Linked blob",
    data: "Data",
    encoding: "Encoding",
    heading: "This object",
    size: "Size",
    link: "Object's link",
    linksTo: "Links to",
    closure: "Closure",
    closureOf: (count) => `${plural(count + 1, "blob")} in all, including this object and the ${plural(count, "blob")} above.`,
    noObject: (problem) => `Cannot create an object because ${problem}.`,
  },
  bundle: {
    article: "Blog post",
    illustration: "Illustration",
    schema: (title) => `Schema object ${quoted(title)}`,
    attachments: "Attachments",
    complete: "The file contains the whole closure of the post. The reader can take it offline.",
    partial: "The reader will need a copy of each blob you left out.",
    summary: (bytes, attachments) => `Bundle (${plural(bytes, "byte")}) with the root and ${plural(attachments, "attachment")}`,
    root: "Root",
    attachment: (name) => `${name} as a byte string`,
  },
  schema: {
    heading: "Schema",
    title: "Title",
    verdict: "Does the data fit the schema?",
    misfitsOf: (title) => `This object doesn't fit ${quoted(title)}.`,
    fitsOf: (title) => `This is a data object of ${quoted(title)}.`,
    dataObject: "The object",
    schemaObject: "Its descriptor links to the schema object",
    schemaRoot: "The schema object's descriptor links to the schema root",
    rootBlob: '"Estoc Schema", 12 bytes',
    dataLinksTo: "The data also links to",
    schemaObjectHeading: "The schema object",
    dataObjectHeading: "The object",
    encoding: "See the CBOR encoding of both objects",
  },
};
