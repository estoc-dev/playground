import type { Label, Role } from "./anatomy.ts";
import type { Encoding, Kind, Misfit, Problem, Relation } from "./eof.ts";

export type Copy = {
  label(label: Label): string;
  problem(problem: Problem): string;
  misfit(misfit: Misfit): string;
  quoted(text: string): string;
  bytes(count: number): string;
  readonly roles: Readonly<Record<Exclude<Role, "plain">, string>>;
  readonly encodings: Readonly<Record<Encoding, string>>;
  readonly blob: {
    readonly heading: string;
    readonly placeholder: string;
    readonly size: string;
    readonly hexadecimal: string;
    readonly none: string;
    readonly link: string;
  };
  readonly comparison: {
    readonly names: readonly [string, string];
    readonly title: string;
    readonly schemaLink: string;
    readonly relations: Readonly<Record<Relation, string>>;
  };
  readonly entries: {
    readonly key: string;
    readonly add: string;
    newKey(count: number): string;
    readonly placeholders: Readonly<Record<Kind, string>>;
  };
  readonly fields: {
    readonly name: string;
    readonly optional: string;
    readonly add: string;
    newName(count: number): string;
  };
  readonly object: {
    readonly descriptor: string;
    readonly asText: string;
    readonly data: string;
    readonly encoding: string;
    readonly heading: string;
    readonly size: string;
    readonly link: string;
    readonly linksTo: string;
    readonly closure: string;
    closureOf(count: number): string;
    noObject(problem: string): string;
  };
  readonly bundle: {
    readonly article: string;
    readonly illustration: string;
    schema(title: string): string;
    readonly attachments: string;
    readonly complete: string;
    readonly partial: string;
    summary(bytes: number, attachments: number): string;
    readonly root: string;
    attachment(name: string): string;
  };
  readonly schema: {
    readonly heading: string;
    readonly title: string;
    readonly verdict: string;
    misfitsOf(title: string): string;
    fitsOf(title: string): string;
    readonly dataObject: string;
    readonly schemaObject: string;
    readonly schemaRoot: string;
    readonly rootBlob: string;
    readonly dataLinksTo: string;
    readonly schemaObjectHeading: string;
    readonly dataObjectHeading: string;
    readonly encoding: string;
  };
};
