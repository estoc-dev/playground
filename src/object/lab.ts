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
  illustratedExample,
  type Kind,
  kinds,
  linkTextOf,
  misfitsOf,
  objectOf,
  type Problem,
  relationOf,
  type Schema,
  schemaDataOf,
  schemaObjectOf,
  schemaRoot,
  textExample,
  textField,
} from "./eof.ts";
import sunset from "./sunset.svg?raw";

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

function encodingChooser(value: Encoding, onChange: (value: Encoding) => void, copy: Copy): HTMLElement {
  const choice = (encoding: Encoding) => {
    const radio = html("input");
    radio.type = "radio";
    radio.name = "object-encoding";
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

type Attachment = { readonly name: string; readonly blob: Blob };

function renderBundle(view: HTMLDetailsElement, root: Blob, attachments: readonly Attachment[], copy: Copy): Blob {
  const lines = [
    html("div", "row role-envelope", html("span", "hex", chunksOf(hexOf(root)).join("\n")), html("span", "label", copy.bundle.root)),
    ...attachments.map(({ name, blob }) =>
      html(
        "div",
        "row role-plain",
        html("span", "hex", chunksOf(hexOf(attachmentEncodingOf(blob))).join("\n")),
        html("span", "label", copy.bundle.attachment(name)),
      ),
    ),
  ];
  const bundle = bundleOf(root, attachments.map(({ blob }) => blob));
  view.replaceChildren(
    html("summary", undefined, copy.bundle.summary(bundle.length, attachments.length)),
    html("div", "anatomy", ...lines),
  );
  return bundle;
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
  const bundle = html("details", "bundle");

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
    const named = attachments.map((blob) => ({ name: copy.quoted(blobName(blob)), blob }));
    renderBundle(bundle, object, named, copy);
    anatomy.replaceChildren(legend(copy), anatomyView(object, copy), bundle);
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
    encodingChooser(encoding, (next) => ((encoding = next), render()), copy),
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

const contract = { title: "Contract", text: "Pay within 30 days." };

export function mountSchemaLab(root: HTMLElement, copy: Copy): void {
  let title = contract.title;
  const fields: Field[] = [textField];
  const entries: Entry[] = [{ key: textField.name, kind: textField.type, value: contract.text }];

  const answer = html("div", "panel answer");
  const anatomy = html("details", "anatomy-frame");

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
    const dataObject = objectOf(schemaObject, parsed.data.map, "deterministic");
    const misfits = misfitsOf(entries, schema);
    const verdict =
      misfits.length > 0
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
      html("summary", undefined, copy.schema.encoding),
      legend(copy),
      html("h4", undefined, copy.schema.dataObjectHeading),
      anatomyView(dataObject, copy),
      html("h4", undefined, copy.schema.schemaObjectHeading),
      anatomyView(schemaObject, copy),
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

export function mountComparisonLab(root: HTMLElement, copy: Copy): void {
  const panel = (name: string, initialText: string) => {
    const links = html("dl");
    const title = input(contract.title, render, "value");
    const text = input(initialText, render, "value");
    const element = html(
      "div",
      "panel",
      html("h4", undefined, name),
      html("label", "field", copy.comparison.title, title),
      html("label", "field", "data.text", text),
      html("div", "answer", links),
    );
    return {
      element,
      renderLinks() {
        const example = textExample(title.value, text.value);
        links.replaceChildren(
          ...definition(copy.comparison.schemaLink, linkLine(example.schemaObject)),
          ...definition(copy.object.link, linkLine(example.dataObject)),
        );
        return example;
      },
    };
  };

  const first = panel(copy.comparison.names[0], contract.text);
  const second = panel(copy.comparison.names[1], "Pay within 60 days.");
  const relation = html("p", "relation");

  function render() {
    const kind = relationOf(first.renderLinks(), second.renderLinks());
    relation.className = `relation ${kind}`;
    relation.textContent = copy.comparison.relations[kind];
  }

  root.append(html("div", "lab-panels", first.element, second.element), html("div", "anatomy-frame", relation));
  render();
}

export function mountBundleLab(root: HTMLElement, copy: Copy): void {
  const title = "Article";
  const text = "Sunset over the bay.";
  const image = blobOfText(sunset);
  const { schemaObject, dataObject } = illustratedExample(title, text, image);
  const choice = (name: string, blob: Blob) => {
    const checkbox = html("input");
    checkbox.type = "checkbox";
    checkbox.checked = true;
    checkbox.addEventListener("change", render);
    const label = html("label", "choice", checkbox, `${name} (${copy.bytes(blob.length)})`);
    return { name, blob, checkbox, label };
  };
  const illustration = choice(copy.bundle.illustration, image);
  const attachments = [
    choice(copy.bundle.schema(title), schemaObject),
    choice(copy.quoted(blobName(schemaRoot)), schemaRoot),
    illustration,
  ];
  const answer = html("div", "panel answer");
  const bundle = html("details", "bundle");
  const download = html("a");
  download.download = "post.eof";
  const preview = html("img", "illustration");
  preview.alt = text;
  preview.src = `data:image/svg+xml,${encodeURIComponent(sunset)}`;

  function render() {
    const included = attachments.filter(({ checkbox }) => checkbox.checked);
    const complete = included.length === attachments.length;
    const bytes = renderBundle(bundle, dataObject, included, copy);
    preview.hidden = !illustration.checkbox.checked;
    download.href = `data:application/octet-stream;base64,${btoa(String.fromCharCode(...bytes))}`;
    download.textContent = `post.eof (${copy.bytes(bytes.length)})`;
    answer.replaceChildren(
      html("h4", undefined, download),
      html("p", `verdict ${complete ? "fits" : "neither"}`, complete ? copy.bundle.complete : copy.bundle.partial),
      html(
        "dl",
        undefined,
        ...definition(copy.object.link, linkLine(dataObject)),
        ...definition("data.text", text),
        ...definition("data.image", linkLine(image)),
      ),
    );
  }

  const editor = html(
    "div",
    "panel",
    html("h4", undefined, copy.bundle.root),
    html("span", undefined, `${copy.bundle.article} (${copy.bytes(dataObject.length)})`),
    html("h4", undefined, copy.bundle.attachments),
    ...attachments.map(({ label }) => label),
    preview,
  );
  root.append(html("div", "lab-panels", editor, answer), html("div", "anatomy-frame", bundle));
  render();
}
