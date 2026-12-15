import "../shared/style.css";
import "../shared/lab.css";
import "./object.css";
import { chinese } from "./chinese.ts";
import type { Copy } from "./copy.ts";
import { english } from "./english.ts";
import { mountBlobLab, mountBundleLab, mountComparisonLab, mountObjectLab, mountSchemaLab } from "./lab.ts";

const copies: Readonly<Record<string, Copy>> = { en: english, "zh-Hant": chinese };

const language = document.documentElement.lang;
const copy = copies[language];
if (copy === undefined) throw new Error(`no copy for the language ${language}`);

const mounts = { comparison: mountComparisonLab, bundle: mountBundleLab, blob: mountBlobLab, object: mountObjectLab, schema: mountSchemaLab } as const;

for (const [name, mount] of Object.entries(mounts)) {
  const root = document.querySelector<HTMLElement>(`[data-lab="${name}"]`);
  if (root) mount(root, copy);
}
