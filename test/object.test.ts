import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { decode, decodeSequence } from "cbor2";
import { anatomyOf } from "../src/object/anatomy.ts";
import {
  attachmentsOf,
  blobOfText,
  bundleOf,
  dataOf,
  type Entry,
  hexOf,
  illustratedExample,
  linkTextOf,
  misfitsOf,
  objectOf,
  relationOf,
  type Schema,
  schemaDataOf,
  schemaObjectOf,
  schemaRoot,
  textExample,
} from "../src/object/eof.ts";

const dataFrom = (entries: readonly Entry[]) => {
  const parsed = dataOf(entries);
  if ("problem" in parsed) throw new Error(parsed.problem.kind);
  return parsed.data;
};

const note: readonly Entry[] = [
  { key: "text", kind: "string", value: "hello" },
  { key: "about", kind: "link", value: "a" },
];

describe("the object example of the format specification", () => {
  const descriptor = blobOfText("note");
  const data = dataFrom(note);
  const object = objectOf(descriptor, data.map, "deterministic");

  test("the link of the blob a is the one the specification gives", () => {
    assert.equal(linkTextOf(blobOfText("a")), "sha256:ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb");
  });

  test("the object takes 102 bytes and has the specification's link", () => {
    assert.equal(object.length, 102);
    assert.equal(linkTextOf(object), "sha256:db2914e11498cb9c198b8f199bf2cb618255f9ce2ce242544725efac3bd63b02");
  });

  test("the bundle with note and a as attachments takes 109 bytes", () => {
    const attachments = attachmentsOf(descriptor, data.targets);
    assert.deepEqual(attachments.map(hexOf), ["6e6f7465", "61"]);
    assert.equal(bundleOf(object, attachments).length, 109);
  });

  test("keys in entry order give the same blob while the entries are sorted", () => {
    assert.equal(linkTextOf(objectOf(descriptor, data.map, "entryOrder")), linkTextOf(object));
  });

  test("keys in entry order give another blob once the entries are swapped", () => {
    const swapped = dataFrom([...note].reverse());
    assert.notEqual(linkTextOf(objectOf(descriptor, swapped.map, "entryOrder")), linkTextOf(object));
    assert.equal(linkTextOf(objectOf(descriptor, swapped.map, "deterministic")), linkTextOf(object));
  });

  test("the anatomy marks the descriptor, the data and the link in the data", () => {
    const [descriptorItem, dataItem] = anatomyOf(object).children[0]?.children ?? [];
    assert.equal(descriptorItem?.role, "descriptor");
    assert.equal(dataItem?.role, "data");
    assert.equal(dataItem?.children[3]?.role, "link");
  });
});

describe("the example of the schema specification", () => {
  const schema: Schema = { title: "Note", fields: [{ name: "text", type: "string", isOptional: false }] };
  const schemaData = schemaDataOf(schema);
  if ("problem" in schemaData) throw new Error(schemaData.problem.kind);
  const schemaObject = schemaObjectOf(schemaData);
  const entries: readonly Entry[] = [{ key: "text", kind: "string", value: "hello" }];

  test("the schema root has the specification's link", () => {
    assert.equal(linkTextOf(schemaRoot), "sha256:dc0e3c46d60fe76f4334340f20e5db601d2b99808564830f21dcdad5ad922d78");
  });

  test("the schema object takes 83 bytes and has the specification's link", () => {
    assert.equal(schemaObject.length, 83);
    assert.equal(linkTextOf(schemaObject), "sha256:ba6f1f19d6766beb21b9e37fe2d5093e0ab881f9ac47c207a10d8f72aee3cbaa");
  });

  test("the data object takes 57 bytes, has the specification's link and fits", () => {
    const dataObject = objectOf(schemaObject, dataFrom(entries).map, "deterministic");
    assert.equal(dataObject.length, 57);
    assert.equal(linkTextOf(dataObject), "sha256:783a20ffcf417231efaab803c6d479316350ed731e73306b78450362dabbe6ce");
    assert.deepEqual(misfitsOf(entries, schema), []);
  });

  test("a map breaks each condition of fitting it does not meet", () => {
    assert.deepEqual(misfitsOf([{ key: "text", kind: "integer", value: "1" }, { key: "extra", kind: "string", value: "" }], schema), [
      { kind: "wrongType", key: "text", held: "integer", type: "string" },
      { kind: "unknownKey", key: "extra" },
    ]);
    assert.deepEqual(misfitsOf([], schema), [{ kind: "missing", name: "text" }]);
  });
});

describe("the two drafts of the contract", () => {
  const first = textExample("Contract", "Pay within 30 days.");

  test("changing the payment terms preserves the descriptor", () => {
    const second = textExample("Contract", "Pay within 60 days.");
    assert.equal(relationOf(first, second), "oneDescriptor");
  });

  test("the same terms under the same schema give the same object", () => {
    assert.equal(relationOf(first, textExample("Contract", "Pay within 30 days.")), "oneObject");
  });

  test("the same words in a note give a different descriptor and a different object", () => {
    const note = textExample("Note", "Pay within 30 days.");
    assert.equal(relationOf(first, note), "twoDescriptors");
    assert.notEqual(linkTextOf(first.schemaObject), linkTextOf(note.schemaObject));
    assert.notEqual(linkTextOf(first.dataObject), linkTextOf(note.dataObject));
  });
});

describe("the illustrated blog post", () => {
  const image = blobOfText(readFileSync(new URL("../src/object/sunset.svg", import.meta.url), "utf8"));
  const { dataObject, schemaObject } = illustratedExample("Article", "Sunset over the bay.", image);

  test("the post links to its schema and the illustration, and the schema links to the schema root", () => {
    const [descriptor, data] = anatomyOf(dataObject).children[0]!.children;
    const imageLink = data!.children.find((item) => item.role === "link");
    const schemaDescriptor = anatomyOf(schemaObject).children[0]!.children[0];
    assert.equal(`sha256:${descriptor?.children[0]?.content}`, linkTextOf(schemaObject));
    assert.equal(`sha256:${imageLink?.children[0]?.content}`, linkTextOf(image));
    assert.equal(`sha256:${schemaDescriptor?.children[0]?.content}`, linkTextOf(schemaRoot));
  });

  test("the bundle starts with the same post for each selection of attachments", () => {
    for (const attachments of [[schemaObject, schemaRoot, image], [schemaObject, schemaRoot], []]) {
      const bundle = bundleOf(dataObject, attachments);
      assert.deepEqual(bundle.subarray(0, dataObject.length), dataObject);
      assert.deepEqual([...decodeSequence(bundle)], [decode(dataObject), ...attachments]);
    }
  });
});
