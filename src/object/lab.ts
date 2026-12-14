import { button, html } from "../shared/dom.ts";
import { anatomyOf, type Item, type Role } from "./anatomy.ts";
import type { Copy } from "./copy.ts";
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
  type Note,
  noteObjectOf,
  objectOf,
  type Problem,
  relationOf,
  type Schema,
  schemaDataOf,
  schemaObjectOf,
  schemaRoot,
} from "./eof.ts";

type Row = { readonly path: string; readonly depth: number; readonly hex: string; readonly label: string; readonly role: Role };

const chunksOf = (hex: string): string[] => hex.match(/.{1,64}/g) ?? [];

function rowsOf(item: Item, copy: Copy, path = "0", depth = 0): Row[] {
  const isText = item.label.kind === "text";
  const label = copy.label(item.label);
  const head: Row = { path, depth, hex: isText ? `${item.head} ${item.content}` : item.head, label, role: item.role };
  const content = isText ? [] : chunksOf(item.content).map((hex) => ({ path, depth: depth + 1, hex, label: "", role: item.role }));
  return [head, ...content, ...item.children.flatMap((child, index) => rowsOf(child, copy, `${path}.${index}`, depth + 1))];
}

const isWithin = (path: string, ancestor: string): boolean => path === ancestor || path.startsWith(`${ancestor}.`);

function anatomyView(object: Blob, copy: Copy): HTMLElement {
  const nodes = rowsOf(anatomyOf(object), copy).map((row) => {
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

const legend = (copy: Copy): HTMLElement =>
  html(
    "ul",
    "roles",
    ...(["envelope", "descriptor", "data", "link"] as const).map((role) => html("li", `role-${role}`, copy.roles[role])),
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

const startingValues: Readonly<Record<Kind, string>> = { string: "", integer: "0", boolean: "true", bytes: "", link: "a" };

function entriesEditor(entries: Entry[], onChange: () => void, copy: Copy): HTMLElement {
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
            : input(entry.value, (value) => update({ ...entries[index]!, value }), "value", copy.entries.placeholders[entry.kind]);
        return html(
          "li",
          "entry",
          input(entry.key, (key) => update({ ...entries[index]!, key }), "key", copy.entries.key),
          select(kinds, entry.kind, (kind) => {
            update({ ...entries[index]!, kind, value: startingValues[kind] });
            draw();
          }),
          value,
          button(
            "↑",
            () => {
              entries.splice(index - 1, 2, entries[index]!, entries[index - 1]!);
              onChange();
              draw();
            },
            index === 0 ? "move hidden" : "move",
          ),
          button(
            "×",
            () => {
              entries.splice(index, 1);
              onChange();
              draw();
            },
            "remove",
          ),
        );
      }),
    );
  };
  draw();
  const add = button(copy.entries.add, () => {
    entries.push({ key: copy.entries.newKey(entries.length + 1), kind: "string", value: "" });
    onChange();
    draw();
  });
  return html("div", undefined, list, html("div", "buttons", add));
}

function encodingChooser(name: string, value: Encoding, onChange: (value: Encoding) => void, copy: Copy): HTMLElement {
  const choice = (encoding: Encoding) => {
    const radio = html("input");
    radio.type = "radio";
    radio.name = name;
    radio.checked = encoding === value;
    radio.addEventListener("change", () => onChange(encoding));
    return html("label", "choice", radio, copy.encodings[encoding]);
  };
  return html("div", "choices", choice("deterministic"), choice("entryOrder"));
}

const linkLine = (blob: Blob): HTMLElement => html("code", "link", linkTextOf(blob));

function blobName(blob: Blob): string {
  const text = new TextDecoder().decode(blob);
  return text.length > 24 ? `${text.slice(0, 24)}…` : text;
}

const blobList = (blobs: readonly Blob[], copy: Copy): HTMLElement =>
  html("ul", "blobs", ...blobs.map((blob) => html("li", undefined, html("span", "blob", copy.quoted(blobName(blob))), " ", linkLine(blob))));

function bundleView(root: Blob, attachments: readonly Blob[], copy: Copy): HTMLElement {
  const lines = [
    html("div", "row role-envelope", html("span", "hex", chunksOf(hexOf(root)).join("\n")), html("span", "label", copy.bundle.root)),
    ...attachments.map((blob) =>
      html("div", "row role-plain", html("span", "hex", hexOf(attachmentEncodingOf(blob))), html("span", "label", copy.bundle.attachment(blobName(blob)))),
    ),
  ];
  return html(
    "details",
    "bundle",
    html("summary", undefined, copy.bundle.summary(bundleOf(root, attachments).length, attachments.length)),
    html("div", "anatomy", ...lines),
  );
}

function definition(term: string, ...description: (Node | string)[]): Node[] {
  return [html("dt", undefined, term), html("dd", undefined, ...description)];
}

export function mountObjectLab(root: HTMLElement, copy: Copy): void {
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
    if ("problem" in parsed) {
      answer.replaceChildren(html("h4", undefined, copy.object.heading), html("p", "alarm", copy.object.noObject(copy.problem(parsed.problem))));
      anatomy.replaceChildren();
      return;
    }
    const object = objectOf(descriptor, parsed.data.map, encoding);
    const attachments = attachmentsOf(descriptor, parsed.data.targets);
    answer.replaceChildren(
      html("h4", undefined, copy.object.heading),
      html(
        "dl",
        undefined,
        ...definition(copy.object.size, copy.bytes(object.length)),
        ...definition(copy.object.link, linkLine(object)),
        ...definition(copy.object.linksTo, blobList(attachments, copy)),
        ...definition(copy.object.closure, copy.object.closureOf(attachments.length)),
      ),
    );
    anatomy.replaceChildren(legend(copy), anatomyView(object, copy), bundleView(object, attachments, copy));
  };

  const editor = html(
    "div",
    "panel",
    html("h4", undefined, copy.object.descriptor),
    html("label", "field", copy.object.asText, input(descriptorText, (text) => ((descriptorText = text), render()), "value")),
    descriptorLink,
    html("h4", undefined, copy.object.data),
    entriesEditor(entries, render, copy),
    html("h4", undefined, copy.object.encoding),
    encodingChooser("object-encoding", encoding, (next) => ((encoding = next), render()), copy),
  );

  root.append(html("div", "lab-panels", editor, answer), anatomy);
  render();
}

function fieldsEditor(fields: Field[], onChange: () => void, copy: Copy): HTMLElement {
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
          input(field.name, (name) => update({ ...fields[index]!, name }), "key", copy.fields.name),
          select<FieldType>(fieldTypes, field.type, (type) => update({ ...fields[index]!, type })),
          html("label", "optional", optional, copy.fields.optional),
          button(
            "×",
            () => {
              fields.splice(index, 1);
              onChange();
              draw();
            },
            "remove",
          ),
        );
      }),
    );
  };
  draw();
  const add = button(copy.fields.add, () => {
    fields.push({ name: copy.fields.newName(fields.length + 1), type: "string", isOptional: true });
    onChange();
    draw();
  });
  return html("div", undefined, list, html("div", "buttons", add));
}

export function mountSchemaLab(root: HTMLElement, copy: Copy): void {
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
    const stop = (problem: Problem) => {
      answer.replaceChildren(html("h4", undefined, copy.schema.verdict), html("p", "alarm", copy.object.noObject(copy.problem(problem))));
      anatomy.replaceChildren();
    };
    if ("problem" in schemaData) return stop(schemaData.problem);
    if ("problem" in parsed) return stop(parsed.problem);
    const schemaObject = schemaObjectOf(schemaData);
    const dataObject = objectOf(schemaObject, parsed.data.map, encoding);
    const misfits = misfitsOf(entries, schema);
    const verdict = !isDeterministic(schemaObject, parsed.data.map, encoding)
      ? html("p", "verdict neither", copy.schema.notDeterministic)
      : misfits.length > 0
        ? html(
            "div",
            "verdict neither",
            html("p", undefined, copy.schema.misfitsOf(title)),
            html("ul", undefined, ...misfits.map((misfit) => html("li", undefined, copy.misfit(misfit)))),
          )
        : html("p", "verdict fits", copy.schema.fitsOf(title));
    const targets = attachmentsOf(schemaRoot, parsed.data.targets).slice(1);
    answer.replaceChildren(
      html("h4", undefined, copy.schema.verdict),
      verdict,
      html(
        "dl",
        undefined,
        ...definition(copy.schema.dataObject, `${copy.bytes(dataObject.length)} `, linkLine(dataObject)),
        ...definition(copy.schema.schemaObject, `${copy.bytes(schemaObject.length)} `, linkLine(schemaObject)),
        ...definition(copy.schema.schemaRoot, `${copy.schema.rootBlob} `, linkLine(schemaRoot)),
        ...(targets.length > 0 ? definition(copy.schema.dataLinksTo, blobList(targets, copy)) : []),
      ),
    );
    anatomy.replaceChildren(
      legend(copy),
      html("h4", undefined, copy.schema.schemaObjectHeading),
      anatomyView(schemaObject, copy),
      html("h4", undefined, copy.schema.dataObjectHeading),
      anatomyView(dataObject, copy),
    );
  };

  const editor = html(
    "div",
    "panel",
    html("h4", undefined, copy.schema.heading),
    html("label", "field", copy.schema.title, input(title, (text) => ((title = text), render()), "value")),
    fieldsEditor(fields, render, copy),
    html("h4", undefined, copy.object.data),
    entriesEditor(entries, render, copy),
    html("h4", undefined, copy.object.encoding),
    encodingChooser("schema-encoding", encoding, (next) => ((encoding = next), render()), copy),
  );

  root.append(html("div", "lab-panels", editor, answer), anatomy);
  render();
}

export function mountBlobLab(root: HTMLElement, copy: Copy): void {
  const out = html("dl", "panel answer");
  const render = (text: string) => {
    const blob = blobOfText(text);
    out.replaceChildren(
      ...definition(copy.blob.size, `${blob.length}`),
      ...definition(copy.blob.hexadecimal, html("code", "hexline", hexOf(blob) || copy.blob.none)),
      ...definition(copy.blob.link, linkLine(blob)),
    );
  };
  const field = input("a", render, "value wide", copy.blob.placeholder);
  root.append(html("div", "lab-panels", html("div", "panel", html("h4", undefined, copy.blob.heading), field), out));
  render("a");
}

export function mountDeviceLab(root: HTMLElement, copy: Copy): void {
  const notes: [{ descriptorText: string; text: string }, { descriptorText: string; text: string }] = [
    { descriptorText: "note", text: "hello" },
    { descriptorText: "note", text: "buy milk" },
  ];
  const noteOf = (index: 0 | 1): Note => ({ descriptor: blobOfText(notes[index].descriptorText), text: notes[index].text });

  const links = [html("dl"), html("dl")] as const;
  const relation = html("p", "relation");

  const render = () => {
    for (const index of [0, 1] as const) {
      const note = noteOf(index);
      links[index].replaceChildren(
        ...definition(copy.devices.descriptorLink, linkLine(note.descriptor)),
        ...definition(copy.devices.objectLink, linkLine(noteObjectOf(note))),
      );
    }
    const kind = relationOf(noteOf(0), noteOf(1));
    relation.className = `relation ${kind}`;
    relation.textContent = copy.devices.relations[kind];
  };

  const panel = (index: 0 | 1) =>
    html(
      "div",
      "panel",
      html("h4", undefined, copy.devices.names[index]),
      html(
        "label",
        "field",
        copy.devices.descriptor,
        input(notes[index].descriptorText, (text) => ((notes[index].descriptorText = text), render()), "value"),
      ),
      html("label", "field", copy.devices.text, input(notes[index].text, (text) => ((notes[index].text = text), render()), "value")),
      html("div", "answer", links[index]),
    );

  root.append(html("div", "lab-panels", panel(0), panel(1)), html("div", "anatomy-frame", relation));
  render();
}
