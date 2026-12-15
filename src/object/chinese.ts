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
        return `欄位${quoted(problem.name)}出現了兩次`;
    }
  },
  misfit(misfit) {
    switch (misfit.kind) {
      case "unknownKey":
        return `schema 裏沒有${quoted(misfit.key)}這個欄位`;
      case "wrongType":
        return `${quoted(misfit.key)}需要 ${misfit.type}，目前填的是 ${misfit.held}`;
      case "missing":
        return `缺少必填欄位${quoted(misfit.name)}`;
    }
  },
  quoted,
  bytes: (count) => `${count} bytes`,
  roles: { envelope: "object tag 和 array", descriptor: "descriptor", data: "data", link: "data 裏的 link" },
  encodings: { deterministic: "按 key 的編碼排序", entryOrder: "照輸入次序寫入" },
  blob: {
    heading: "輸入文字作為 blob",
    placeholder: "輸入任何文字",
    size: "長度（bytes）",
    hexadecimal: "十六進位",
    none: "（無）",
    link: "link",
  },
  comparison: {
    names: ["第一版", "第二版"],
    title: "schema 名稱",
    schemaLink: "schema 的 link",
    relations: {
      oneObject: "兩邊用同一份 schema 寫下相同的 data，得到的是同一個 object。",
      oneDescriptor: "兩個 object 共用一份 schema，各自的 data 不同。",
      twoDescriptors: "欄位定義相同，schema 名稱不同。兩份 schema 各有自己的 link，兩個 object 的 link 也不同。",
    },
  },
  entries: {
    key: "key",
    add: "加一項",
    newKey: (count) => `key${count}`,
    placeholders: { string: "文字", integer: "42", boolean: "", bytes: "十六進位", link: "被連到的 blob 的文字" },
  },
  fields: { name: "欄位名稱", optional: "optional", add: "加一個欄位", newName: (count) => `field${count}` },
  object: {
    descriptor: "descriptor",
    asText: "連到的 blob",
    data: "data",
    encoding: "編碼",
    heading: "這個 object",
    size: "大小",
    link: "object 的 link",
    linksTo: "連到的 blob",
    closure: "closure",
    closureOf: (count) => `共 ${count + 1} 個 blob，包括這個 object 和上面列出的 ${count} 個 blob。`,
    noObject: (problem) => `無法建立 object，${problem}。`,
  },
  bundle: {
    article: "博文",
    illustration: "插圖",
    schema: (title) => `schema object ${quoted(title)}`,
    attachments: "附件",
    complete: "這個檔案帶齊了博文的 closure，可以離線傳閱。",
    partial: "要讀到完整的博文，收件人還需要檔案裏省去的 blob。",
    summary: (bytes, attachments) => `bundle（${bytes} bytes），root 和 ${attachments} 個附件`,
    root: "root",
    attachment: (name) => `${name}，寫成 byte string`,
  },
  schema: {
    heading: "schema",
    title: "名稱",
    verdict: "資料符合 schema 嗎？",
    misfitsOf: (title) => `這個 object 不符合${quoted(title)}的規定。`,
    fitsOf: (title) => `這是符合${quoted(title)}的 data object。`,
    dataObject: "object",
    schemaObject: "它的 descriptor 連到 schema object",
    schemaRoot: "schema object 的 descriptor 連到 schema root",
    rootBlob: "「Estoc Schema」，12 bytes",
    dataLinksTo: "data 還連到",
    schemaObjectHeading: "schema object",
    dataObjectHeading: "object",
    encoding: "查看兩個 object 的 CBOR 編碼",
  },
};
