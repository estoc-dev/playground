import { button, html } from "../shared/dom.ts";
import { anatomyOf, type Item, type Role } from "./anatomy.ts";
import {
  attachmentEncodingOf,
  attachmentsOf,
  type Blob,
  blobOfText,
  bundleOf,
  dataOf,
  type Encoding,
  type Entry,
  type Field,
  fieldTypes,
  type FieldType,
  hexOf,
  isDeterministic,
  type Kind,
  kinds,
  linkTextOf,
  misfitsOf,
  objectOf,
  type Schema,
  schemaDataOf,
  schemaObjectOf,
  schemaRoot,
} from "./eof.ts";

type Row = { readonly path: string; readonly depth: number; readonly hex: string; readonly label: string; readonly role: Role };

const chunksOf = (hex: string): string[] => hex.match(/.{1,64}/g) ?? [];

function rowsOf(item: Item, path = "0", depth = 0): Row[] {
  const isText = item.label.startsWith('"');
  const head: Row = { path, depth, hex: isText ? `${item.head} ${item.content}` : item.head, label: item.label, role: item.role };
  const content = isText ? [] : chunksOf(item.content).map((hex) => ({ path, depth: depth + 1, hex, label: "", role: item.role }));
  return [head, ...content, ...item.children.flatMap((child, index) => rowsOf(child, `${path}.${index}`, depth + 1))];
}

const isWithin = (path: string, ancestor: string): boolean => path === ancestor || path.startsWith(`${ancestor}.`);

function anatomyView(object: Blob): HTMLElement {
  const rows = rowsOf(anatomyOf(object));
  const nodes = rows.map((row) => {
    const hex = html("span", "hex", row.hex);
    const label = html("span", "label", row.label);
    hex.style.paddingLeft = label.style.paddingLeft = `${row.depth * 2}ch`;
    const node = html("div", `row role-${row.role}`, hex, label);
    node.dataset.path = row.path;
    return node;
  });
  const view = html("div", "anatomy", ...nodes);
  view.addEventListener("pointerover", (event) => {
    const path = (event.target as HTMLElement).closest<HTMLElement>(".row")?.dataset.path;
    for (const node of nodes) node.classList.toggle("lit", path !== undefined && isWithin(node.dataset.path ?? "", path));
  });
  view.addEventListener("pointerleave", () => {
    for (const node of nodes) node.classList.remove("lit");
  });
  return view;
}

const legend = (): HTMLElement =>
  html(
    "ul",
    "roles",
    html("li", "role-envelope", "object tag and array"),
    html("li", "role-descriptor", "descriptor"),
    html("li", "role-data", "data"),
    html("li", "role-link", "links in the data"),
  );

function input(value: string, onInput: (value: string) => void, className: string, placeholder = ""): HTMLInputElement {
  const node = html("input", className);
  node.value = value;
  node.placeholder = placeholder;
  node.spellcheck = false;
  node.addEventListener("input", () => onInput(node.value));
  return node;
}

function select<T extends string>(options: readonly T[], value: T, onChange: (value: T) => void): HTMLSelectElement {
  const node = html("select", undefined, ...options.map((option) => html("option", undefined, option)));
  node.value = value;
  node.addEventListener("change", () => onChange(node.value as T));
  return node;
}

const placeholders: Readonly<Record<Kind, string>> = {
  string: "text",
  integer: "42",
  boolean: "",
  bytes: "hexadecimal",
  link: "text of the linked blob",
};

const startingValues: Readonly<Record<Kind, string>> = { string: "", integer: "0", boolean: "true", bytes: "", link: "a" };

function entriesEditor(entries: Entry[], onChange: () => void): HTMLElement {
  const list = html("ul", "entries");
  const draw = () => {
    list.replaceChildren(
      ...entries.map((entry, index) => {
        const update = (next: Entry) => {
          entries[index] = next;
          onChange();
        };
        const value =
          entry.kind === "boolean"
            ? select(["true", "false"] as const, entry.value === "false" ? "false" : "true", (value) => update({ ...entries[index]!, value }))
            : input(entry.value, (value) => update({ ...entries[index]!, value }), "value", placeholders[entry.kind]);
        return html(
          "li",
          "entry",
          input(entry.key, (key) => update({ ...entries[index]!, key }), "key", "key"),
          select(kinds, entry.kind, (kind) => {
            update({ ...entries[index]!, kind, value: startingValues[kind] });
            draw();
          }),
          value,
          button("↑", () => {
            if (index === 0) return;
            entries.splice(index - 1, 2, entries[index]!, entries[index - 1]!);
            onChange();
            draw();
          }, index === 0 ? "move hidden" : "move"),
          button("×", () => {
            entries.splice(index, 1);
            onChange();
            draw();
          }, "remove"),
        );
      }),
    );
  };
  draw();
  const add = button("Add an entry", () => {
    entries.push({ key: `key${entries.length + 1}`, kind: "string", value: "" });
    onChange();
    draw();
  });
  return html("div", undefined, list, html("div", "buttons", add));
}

function encodingChooser(name: string, value: Encoding, onChange: (value: Encoding) => void): HTMLElement {
  const choice = (encoding: Encoding, text: string) => {
    const radio = html("input");
    radio.type = "radio";
    radio.name = name;
    radio.checked = encoding === value;
    radio.addEventListener("change", () => onChange(encoding));
    return html("label", "choice", radio, text);
  };
  return html(
    "div",
    "choices",
    choice("deterministic", "Core deterministic: keys sorted"),
    choice("entryOrder", "Keys in the order above"),
  );
}

const linkLine = (blob: Blob): HTMLElement => html("code", "link", linkTextOf(blob));

function blobName(blob: Blob): string {
  const text = new TextDecoder("utf-8", { fatal: false }).decode(blob);
  return text.length > 24 ? `${text.slice(0, 24)}…` : text;
}

function bundleView(root: Blob, attachments: readonly Blob[]): HTMLElement {
  const bundle = bundleOf(root, attachments);
  const lines = [
    html("div", "row role-envelope", html("span", "hex", chunksOf(hexOf(root)).join("\n")), html("span", "label", "the root, its bytes unchanged")),
    ...attachments.map((blob) =>
      html("div", "row role-plain", html("span", "hex", hexOf(attachmentEncodingOf(blob))), html("span", "label", `"${blobName(blob)}" as a byte string`)),
    ),
  ];
  return html(
    "details",
    "bundle",
    html("summary", undefined, `The bundle: ${bundle.length} bytes, the root and ${attachments.length} attachment${attachments.length === 1 ? "" : "s"}`),
    html("div", "anatomy", ...lines),
  );
}

function definition(term: string, ...description: (Node | string)[]): Node[] {
  return [html("dt", undefined, term), html("dd", undefined, ...description)];
}

export function mountObjectLab(root: HTMLElement): void {
  let descriptorText = "note";
  let encoding: Encoding = "deterministic";
  const entries: Entry[] = [
    { key: "text", kind: "string", value: "hello" },
    { key: "about", kind: "link", value: "a" },
  ];

  const descriptorLink = html("p", "under");
  const answer = html("div", "panel answer");
  const anatomy = html("div", "anatomy-frame");

  const render = () => {
    const descriptor = blobOfText(descriptorText);
    descriptorLink.replaceChildren(linkLine(descriptor));
    const parsed = dataOf(entries);
    if ("error" in parsed) {
      answer.replaceChildren(html("h4", undefined, "This object"), html("p", "alarm", `No object: ${parsed.error}.`));
      anatomy.replaceChildren();
      return;
    }
    const object = objectOf(descriptor, parsed.data.map, encoding);
    const attachments = attachmentsOf(descriptor, parsed.data.targets);
    answer.replaceChildren(
      html("h4", undefined, "This object"),
      html(
        "dl",
        undefined,
        ...definition("Size", `${object.length} bytes`),
        ...definition("Link", linkLine(object)),
        ...definition(
          "Links to",
          html("ul", "blobs", ...attachments.map((blob) => html("li", undefined, html("span", "blob", `"${blobName(blob)}"`), " ", linkLine(blob)))),
        ),
        ...definition("Closure", `this object and the ${attachments.length} blob${attachments.length === 1 ? "" : "s"} above, none of which is an object`),
      ),
    );
    anatomy.replaceChildren(legend(), anatomyView(object), bundleView(object, attachments));
  };

  const editor = html(
    "div",
    "panel",
    html("h4", undefined, "Descriptor"),
    html("label", "field", "A blob, given as text ", input(descriptorText, (text) => ((descriptorText = text), render()), "value")),
    descriptorLink,
    html("h4", undefined, "Data"),
    entriesEditor(entries, render),
    html("h4", undefined, "Encoding"),
    encodingChooser("object-encoding", encoding, (next) => ((encoding = next), render())),
  );

  root.append(html("div", "lab-panels", editor, answer), anatomy);
  render();
}

function fieldsEditor(fields: Field[], onChange: () => void): HTMLElement {
  const list = html("ul", "entries");
  const draw = () => {
    list.replaceChildren(
      ...fields.map((field, index) => {
        const update = (next: Field) => {
          fields[index] = next;
          onChange();
        };
        const optional = html("input");
        optional.type = "checkbox";
        optional.checked = field.isOptional;
        optional.addEventListener("change", () => update({ ...fields[index]!, isOptional: optional.checked }));
        return html(
          "li",
          "entry",
          input(field.name, (name) => update({ ...fields[index]!, name }), "key", "name"),
          select<FieldType>(fieldTypes, field.type, (type) => update({ ...fields[index]!, type })),
          html("label", "optional", optional, "optional"),
          button("×", () => {
            fields.splice(index, 1);
            onChange();
            draw();
          }, "remove"),
        );
      }),
    );
  };
  draw();
  const add = button("Add a field", () => {
    fields.push({ name: `field${fields.length + 1}`, type: "string", isOptional: true });
    onChange();
    draw();
  });
  return html("div", undefined, list, html("div", "buttons", add));
}

export function mountSchemaLab(root: HTMLElement): void {
  let title = "Note";
  let encoding: Encoding = "deterministic";
  const fields: Field[] = [{ name: "text", type: "string", isOptional: false }];
  const entries: Entry[] = [{ key: "text", kind: "string", value: "hello" }];

  const answer = html("div", "panel answer");
  const anatomy = html("div", "anatomy-frame");

  const render = () => {
    const schema: Schema = { title, fields };
    const schemaData = schemaDataOf(schema);
    const parsed = dataOf(entries);
    if (!(schemaData instanceof Map) || "error" in parsed) {
      const error = schemaData instanceof Map ? (parsed as { error: string }).error : schemaData.error;
      answer.replaceChildren(html("h4", undefined, "What it is"), html("p", "alarm", `No object: ${error}.`));
      anatomy.replaceChildren();
      return;
    }
    const schemaObject = schemaObjectOf(schemaData);
    const dataObject = objectOf(schemaObject, parsed.data.map, encoding);
    const misfits = misfitsOf(entries, schema);
    const isCanonical = isDeterministic(schemaObject, parsed.data.map, encoding);
    const verdict = !isCanonical
      ? html("p", "verdict neither", "An object, and neither kind: it is not in the core deterministic encoding. Its links are still its links.")
      : misfits.length > 0
        ? html(
            "div",
            "verdict neither",
            html("p", undefined, `An object, and not a data object of ${JSON.stringify(title)}:`),
            html("ul", undefined, ...misfits.map((misfit) => html("li", undefined, misfit))),
          )
        : html("p", "verdict fits", `A data object of ${JSON.stringify(title)}.`);
    const targets = attachmentsOf(schemaRoot, parsed.data.targets).slice(1);
    answer.replaceChildren(
      html("h4", undefined, "What it is"),
      verdict,
      html(
        "dl",
        undefined,
        ...definition("The data object", `${dataObject.length} bytes `, linkLine(dataObject)),
        ...definition("Its descriptor, the schema object", `${schemaObject.length} bytes `, linkLine(schemaObject)),
        ...definition("Whose descriptor is the schema root", `"Estoc Schema", 12 bytes `, linkLine(schemaRoot)),
        ...(targets.length > 0
          ? definition("And the data links to", html("ul", "blobs", ...targets.map((blob) => html("li", undefined, html("span", "blob", `"${blobName(blob)}"`), " ", linkLine(blob)))))
          : []),
      ),
    );
    anatomy.replaceChildren(
      legend(),
      html("h4", undefined, "The schema object"),
      anatomyView(schemaObject),
      html("h4", undefined, "The data object"),
      anatomyView(dataObject),
    );
  };

  const editor = html(
    "div",
    "panel",
    html("h4", undefined, "Schema"),
    html("label", "field", "Title ", input(title, (text) => ((title = text), render()), "value")),
    fieldsEditor(fields, render),
    html("h4", undefined, "Data"),
    entriesEditor(entries, render),
    html("h4", undefined, "Encoding"),
    encodingChooser("schema-encoding", encoding, (next) => ((encoding = next), render())),
  );

  root.append(html("div", "lab-panels", editor, answer), anatomy);
  render();
}

export function mountBlobLab(root: HTMLElement): void {
  const out = html("dl", "panel answer");
  const render = (text: string) => {
    const blob = blobOfText(text);
    out.replaceChildren(
      ...definition("Bytes", `${blob.length}`),
      ...definition("Hexadecimal", html("code", "hexline", hexOf(blob) || "(none)")),
      ...definition("Link", linkLine(blob)),
    );
  };
  const field = input("a", render, "value wide", "type anything");
  root.append(html("div", "lab-panels", html("div", "panel", html("h4", undefined, "A blob, given as text"), field), out));
  render("a");
}
