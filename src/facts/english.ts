import type { Copy } from "./copy.ts";

export const english: Copy = {
  blobs: {
    profileSchema: {
      short: "Profile",
      label: "The Profile schema",
      fields: "How to read a profile: whose it is, its version, the keys it lists.",
    },
    keySchema: { short: "Key", label: "The Key schema", fields: "How to read a public key." },
    messageSchema: {
      short: "Message",
      label: "The Message schema",
      fields: "How to read a message: its text, the key that signed it, what it carries.",
    },
    contactSchema: { short: "Contact", label: "The Contact schema", fields: "How to read a contact: the profile it points to." },
    keyA: { short: "A", label: "Key A", fields: "A public key. Its secret half is on Dana's phone." },
    keyB: { short: "B", label: "Key B", fields: "A public key. Its secret half is on Dana's laptop." },
    v1: { short: "v1", label: "Dana's profile, version 1", fields: "Dana, version 1, lists keys A and B." },
    v2: { short: "v2", label: "Dana's profile, version 2", fields: "Dana, version 2, lists key B only: the phone with key A is lost." },
    lunch: { short: "Lunch?", label: "\"Lunch?\"", fields: "The text \"Lunch?\", signed with key A, carrying a photo." },
    onMyWay: { short: "On my way", label: "\"On my way\"", fields: "The text \"On my way\", signed with key A." },
    photo: { short: "photo", label: "A photo" },
    contact: { short: "Dana", label: "Contact: Dana", fields: "A contact, pointing to Dana's profile." },
  },
  individuals: { alice: "Alice", bob: "Bob" },
  views: {
    versions: "Dana's profile versions",
    signed: "Each message and the key that signed it",
    current: "Dana's current profile",
    trustedNow: "Messages her current profile trusts",
    trustedWhenItCame: "Messages trusted when they came",
    contacts: "Contacts it wrote itself",
  },
  steps: {
    blob: {
      title: "A blob",
      caption: "A blob is a finite run of bytes. That is the atom.",
      detail: "Nothing in the bytes says what they mean. Click a blob to see how its bytes begin.",
    },
    name: {
      title: "A name",
      caption: "A blob is named by its hash, so every blob that could be has a name. All of them together are the universe.",
      detail:
        "The name is worked out from the bytes, so anyone who holds the same bytes gives them the same name. The universe has no end, and no one holds more than a few of its blobs, so nothing can read it whole.",
    },
    links: {
      title: "Links",
      caption: "A blob can hold the names of others. Following them from a blob gives its closure.",
      detail: "The closure is the blob and every blob it reaches. Click a blob to light up its closure.",
    },
    objects: {
      title: "Objects",
      caption:
        "An object is a blob that names its schema, which is a blob too. By the bytes alone, the universe splits into objects and the rest.",
      detail: "The schema says how to read the fields of an object. The photo names no schema: it stays plain bytes. Click an object to read it.",
    },
    facts: {
      title: "Facts",
      caption: "An individual holds a finite part of the universe: its facts. It holds the closure of each, and its facts only grow.",
      detail:
        "Here an individual is a store on someone's device. Alice and Bob each hold some of Dana's blobs, and not the same ones: Bob holds version 2 of her profile, and Alice has not seen it.",
    },
    view: {
      title: "Views",
      caption:
        "A view is a way of looking at facts, written as a set. What it gives are objects too, in the universe and not among the facts.",
      detail:
        "This view pairs each message with the key that signed it. As a collection it is a set, to filter, join and put together with others. As a view it is how one individual looks at its facts. Each row has a name of its own, and no one holds it.",
    },
    unseen: {
      title: "What is not seen",
      caption:
        "Some views take what is not seen as not there. Their answers hold for those facts alone, so two individuals can answer the opposite.",
      detail:
        "The current profile is the latest version among the facts. Alice has only version 1, so she trusts both messages signed with key A. Bob has version 2, which drops key A, so he trusts neither. Once their facts are the same, so are their answers.",
    },
    said: {
      title: "What it says itself",
      caption: "An individual writes what it says itself as facts as well, so holding something and having said it come apart.",
      detail:
        "Alice keeps Dana as a contact. Anyone could write the same bytes, and they count as said only in the store that wrote them: if Alice sends them to Bob, he holds them and has said nothing.",
    },
    history: {
      title: "What it went through",
      caption: "An individual also writes down when each fact came, so a view can look at its own history.",
      detail:
        "Bob got \"Lunch?\" before version 2 and \"On my way\" after it. Judged by what had come before each message, he trusts the first and not the second, and that answer stays as it was when more comes.",
    },
  },
  separator: ", ",
  gap: " ",
  signed: (key, message) => `${key} signed ${message}`,
  none: "none",
  agree: "they agree",
  differ: "they differ",
  writtenHere: " (written here)",
  arrivalsInOrder: "Arrivals, in order",
  path: {
    count: (step, total) => `${step} of ${total}`,
    stepLabel: (step, title) => `${step}: ${title}`,
    factsOf: "Facts of",
    previous: "Previous",
    next: "Next",
    scrollHint: "Scroll the picture sideways to see all of it.",
    universe: "and every other blob that could be",
    aBlob: "a blob",
    blobNamed: (name) => `Blob ${name}…`,
    bytesBegin: (bytes) => ["Its bytes begin ", bytes],
    bytesAndName: (bytes, name) => ["Its bytes begin ", bytes, `, and its name is their hash, ${name}….`],
    namesItself: "A schema names itself.",
    namesSchema: (schema) => `It names the ${schema} schema.`,
    plainBytes: "Plain bytes: it names no schema, so it has no fields to read.",
    closure: (others) => (others === 0 ? "It links to nothing, so its closure is itself." : `Its closure is itself and ${others} more.`),
    holds: (individual, held, drawn, missing) =>
      missing.length === 0
        ? `${individual} holds all ${drawn} blobs drawn here.`
        : `${individual} holds ${held} of the ${drawn} blobs drawn here, all but ${missing.join(" and ")}.`,
    verdictOn: (view, verdict) => `${view}: ${verdict}`,
  },
  sandbox: {
    receiveHint: "Receive, with what each links to:",
    receiving: {
      v1: "Profile, version 1",
      v2: "Profile, version 2",
      lunch: "\"Lunch?\"",
      onMyWay: "\"On my way\"",
    },
    writeContact: "Write: Dana is a contact",
    sendAll: (to) => `Send all to ${to}`,
    nothingYet: "Nothing yet.",
    withdrawn: " withdrawn",
    onlyGrows: "only grows",
    canChange: "can change its answer",
    backToStory: "Back to the story",
    startEmpty: "Start both empty",
    legend: "New rows are marked; a row a view took back is struck through until the next change.",
  },
};
