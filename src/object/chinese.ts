import type { Copy } from "./copy.ts";

const quoted = (text: string): string => `「${text}」`;

export const chinese: Copy = {
  label(label) {
    switch (label.kind) {
      case "integer":
        return `${label.value}`;
      case "bytes":
        return `byte string，${label.length} bytes`;
      case "text":
        return JSON.stringify(label.text);
      case "array":
        return `array，${label.length} 個元素`;
      case "map":
        return `map，${label.length} 對`;
      case "tag":
        return label.meaning === undefined ? `tag ${label.tag}` : `tag ${label.tag}，${label.meaning}`;
      case "simple":
        return label.name;
    }
  },
  problem(problem) {
    switch (problem.kind) {
      case "duplicateKey":
        return `key${quoted(problem.key)}出現了兩次`;
      case "notInteger":
        return `${quoted(problem.key)}不是整數`;
      case "notHex":
        return `${quoted(problem.key)}不是十六進位的 bytes`;
      case "duplicateField":
        return `field${quoted(problem.name)}出現了兩次`;
    }
  },
  misfit(misfit) {
    switch (misfit.kind) {
      case "unknownKey":
        return `key${quoted(misfit.key)}不是任何 field 的名字`;
      case "wrongType":
        return `${quoted(misfit.key)}放的是 ${misfit.held}，它的 field 是 ${misfit.type}`;
      case "missing":
        return `缺了 field${quoted(misfit.name)}`;
    }
  },
  quoted,
  bytes: (count) => `${count} bytes`,
  roles: { envelope: "object tag 和 array", descriptor: "descriptor", data: "data", link: "data 裏的 link" },
  encodings: { deterministic: "core deterministic：key 排序", entryOrder: "key 照上面的次序" },
  blob: {
    heading: "一個 blob，以文字輸入",
    placeholder: "輸入任何文字",
    size: "bytes 數",
    hexadecimal: "十六進位",
    none: "（無）",
    link: "link",
  },
  devices: {
    names: ["在一台裝置上寫的", "在另一台上寫的"],
    descriptor: "descriptor",
    text: "文字",
    descriptorLink: "descriptor 那個 blob 的 link",
    objectLink: "object 的 link",
    relations: {
      oneObject: "同一個 object。兩台裝置寫出同樣的 bytes，各自給它同樣的 link；同時持有兩份的裝置，只持有一個。",
      oneDescriptor: "兩個 object，一個 descriptor。兩台裝置沒有問過對方，卻連到同一份描述。",
      twoDescriptors: "兩個 object，兩個 descriptor。描述它們的 blob 不同，link 也就不同。",
    },
  },
  entries: {
    key: "key",
    add: "加一項",
    newKey: (count) => `key${count}`,
    placeholders: { string: "文字", integer: "42", boolean: "", bytes: "十六進位", link: "被連到的 blob 的文字" },
  },
  fields: { name: "名字", optional: "optional", add: "加一個 field", newName: (count) => `field${count}` },
  object: {
    descriptor: "descriptor",
    asText: "一個 blob，以文字輸入",
    data: "data",
    encoding: "編碼",
    heading: "這個 object",
    size: "大小",
    link: "link",
    linksTo: "連到",
    closure: "closure",
    closureOf: (count) => `這個 object 和上面 ${count} 個 blob，其中沒有 object`,
    noObject: (problem) => `不成 object：${problem}。`,
  },
  bundle: {
    summary: (bytes, attachments) => `bundle：${bytes} bytes，root 和 ${attachments} 個 attachment`,
    root: "root，bytes 原樣不動",
    attachment: (name) => `${quoted(name)}，寫成 byte string`,
  },
  schema: {
    heading: "schema",
    title: "title",
    verdict: "這是甚麼",
    notDeterministic: "是 object，但兩種都不是：它不是 core deterministic encoding。它的 link 仍然是它的 link。",
    misfitsOf: (title) => `是 object，但不是${quoted(title)}的 data object：`,
    fitsOf: (title) => `是${quoted(title)}的 data object。`,
    dataObject: "data object",
    schemaObject: "它的 descriptor：schema object",
    schemaRoot: "schema object 的 descriptor：schema root",
    rootBlob: "「Estoc Schema」，12 bytes",
    dataLinksTo: "data 還連到",
    schemaObjectHeading: "schema object",
    dataObjectHeading: "data object",
  },
};
