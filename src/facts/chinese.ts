import type { Copy } from "./copy.ts";

export const chinese: Copy = {
  blobs: {
    profileSchema: {
      short: "個人檔案",
      label: "個人檔案的 schema",
      fields: "怎麼讀一份個人檔案：是誰的、第幾版、列了哪些 key。",
    },
    keySchema: { short: "key", label: "key 的 schema", fields: "怎麼讀一把公鑰。" },
    messageSchema: { short: "訊息", label: "訊息的 schema", fields: "怎麼讀一則訊息：內文、簽它的 key、附帶的東西。" },
    contactSchema: { short: "聯絡人", label: "聯絡人的 schema", fields: "怎麼讀一個聯絡人：它指向的個人檔案。" },
    keyA: { short: "A", label: "key A", fields: "一把公鑰，私鑰在 Dana 的手機上。" },
    keyB: { short: "B", label: "key B", fields: "一把公鑰，私鑰在 Dana 的筆電上。" },
    v1: { short: "v1", label: "Dana 的個人檔案第 1 版", fields: "Dana 的第 1 版，列了 key A 和 key B。" },
    v2: { short: "v2", label: "Dana 的個人檔案第 2 版", fields: "Dana 的第 2 版，只列了 key B：存有 key A 的手機丟了。" },
    lunch: { short: "午飯？", label: "「午飯？」", fields: "內文「午飯？」，用 key A 簽，附一張照片。" },
    onMyWay: { short: "在路上了", label: "「在路上了」", fields: "內文「在路上了」，用 key A 簽。" },
    photo: { short: "照片", label: "一張照片" },
    contact: { short: "Dana", label: "聯絡人：Dana", fields: "一個聯絡人，指向 Dana 的個人檔案。" },
  },
  individuals: { alice: "Alice", bob: "Bob" },
  views: {
    versions: "Dana 個人檔案的各個版本",
    signed: "每則訊息和簽它的 key",
    current: "Dana 現行的個人檔案",
    trustedNow: "現行的個人檔案信任的訊息",
    trustedWhenItCame: "到的時候信任的訊息",
    contacts: "自己寫的聯絡人",
  },
  steps: {
    blob: {
      title: "一個 blob",
      caption: "blob 是一段有限長的 bytes，這就是原子。",
      detail: "bytes 本身不說它們是甚麼意思。點一個 blob，看它的 bytes 怎麼開頭。",
    },
    name: {
      title: "名字",
      caption: "blob 以它的 hash 為名，所以每個可能存在的 blob 都有名字。它們全部合起來，就是 universe。",
      detail:
        "名字是從 bytes 算出來的，誰持有同樣的 bytes，就給它們同樣的名字。universe 沒有盡頭，誰也只持有其中很少幾個 blob，所以沒有辦法把它整個讀完。",
    },
    links: {
      title: "連到",
      caption: "blob 裏可以寫別的 blob 的名字。從一個 blob 沿這些名字走下去，就得到它的 closure。",
      detail: "closure 是這個 blob 加上它走得到的每一個 blob。點一個 blob，把它的 closure 亮出來。",
    },
    objects: {
      title: "object",
      caption: "object 是寫明自己 schema 的 blob，schema 也是 blob。只看 bytes，universe 就分成 object 和其餘的。",
      detail: "schema 說怎麼讀 object 的 field。照片沒有寫明 schema，所以仍然只是 bytes。點一個 object 讀讀看。",
    },
    facts: {
      title: "facts",
      caption: "個體持有 universe 的有限一部分，就是它的 facts。每個 fact 的 closure 它都持有，而且 facts 只會增加。",
      detail:
        "這裏的個體是某人裝置上的一個 store。Alice 和 Bob 各持有 Dana 的一些 blob，但持有的不一樣：Bob 有她個人檔案的第 2 版，Alice 沒看過。",
    },
    view: {
      title: "view",
      caption: "view 是看 facts 的一種方式，寫成一個集合。它給出的也是 object，在 universe 裏，卻不在 facts 裏。",
      detail:
        "這個 view 把每則訊息和簽它的 key 配成一對。當成 collection，它是一個集合，可以篩選、join，也可以和別的合在一起。當成 view，它是一個個體看自己 facts 的方式。每個 row 都有自己的名字，只是沒有人持有它。",
    },
    unseen: {
      title: "沒看到的",
      caption: "有些 view 把沒看到的當作沒有。它們的答案只對那一份 facts 成立，所以兩個個體可以給出相反的答案。",
      detail:
        "現行的個人檔案，是 facts 裏最新的那一版。Alice 只有第 1 版，所以用 key A 簽的兩則訊息她都信任。Bob 有第 2 版，第 2 版拿掉了 key A，所以兩則他都不信任。等兩人的 facts 一樣了，答案也就一樣。",
    },
    said: {
      title: "自己說的",
      caption: "個體自己說的話也寫成 facts，於是「持有」和「說過」分開了。",
      detail:
        "Alice 把 Dana 存成聯絡人。同樣的 bytes 誰都寫得出來，只有在寫下它們的那個 store 裏才算說過：如果 Alice 把它們送給 Bob，Bob 就持有它們，但他甚麼也沒說。",
    },
    history: {
      title: "經歷",
      caption: "個體也記下每個 fact 甚麼時候到，所以 view 可以看它自己的歷史。",
      detail:
        "Bob 先收到「午飯？」，然後是第 2 版，最後才是「在路上了」。以每則訊息到達時已經收到的為準，他信任第一則、不信任第二則；之後再收到甚麼，這個答案都不變。",
    },
  },
  separator: "、",
  gap: "",
  signed: (key, message) => `${key} 簽了${message}`,
  none: "沒有",
  agree: "兩人一致",
  differ: "兩人不同",
  writtenHere: "（自己寫的）",
  arrivalsInOrder: "到達的次序",
  path: {
    count: (step, total) => `${step}／${total}`,
    stepLabel: (step, title) => `${step}：${title}`,
    factsOf: "看誰的 facts",
    previous: "上一步",
    next: "下一步",
    scrollHint: "左右捲動圖，才看得到全部。",
    universe: "以及其他每一個可能存在的 blob",
    aBlob: "一個 blob",
    blobNamed: (name) => `blob ${name}…`,
    bytesBegin: (bytes) => ["它的 bytes 開頭是 ", bytes],
    bytesAndName: (bytes, name) => ["它的 bytes 開頭是 ", bytes, `，名字是這些 bytes 的 hash：${name}…。`],
    namesItself: "schema 寫明的是它自己。",
    namesSchema: (schema) => `它寫明的 schema 是「${schema}」。`,
    plainBytes: "只是 bytes：它沒有寫明 schema，所以沒有 field 可讀。",
    closure: (others) => (others === 0 ? "它沒有連到別的 blob，所以 closure 就是它自己。" : `它的 closure 是它自己，再加上另外 ${others} 個。`),
    holds: (individual, held, drawn, missing) =>
      missing.length === 0
        ? `${individual} 持有圖上全部 ${drawn} 個 blob。`
        : `${individual} 持有圖上 ${drawn} 個 blob 裏的 ${held} 個，沒有的是：${missing.join("、")}。`,
    verdictOn: (view, verdict) => `${view}：${verdict}`,
  },
  sandbox: {
    receiveHint: "收下（連同它連到的）：",
    receiving: {
      v1: "個人檔案第 1 版",
      v2: "個人檔案第 2 版",
      lunch: "「午飯？」",
      onMyWay: "「在路上了」",
    },
    writeContact: "寫下：Dana 是聯絡人",
    sendAll: (to) => `全部送給 ${to}`,
    nothingYet: "還沒有。",
    withdrawn: "（收回）",
    onlyGrows: "只會增加",
    canChange: "答案會變",
    backToStory: "回到故事",
    startEmpty: "兩人都從空的開始",
    legend: "新出現的 row 會標出來；view 收回的 row 會劃掉，留到下一次變動。",
  },
};
