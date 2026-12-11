import "../shared/style.css";
import "../shared/lab.css";
import "./facts.css";
import { chinese } from "./chinese.ts";
import type { Copy } from "./copy.ts";
import { english } from "./english.ts";
import { mountPath } from "./path.ts";
import { mountSandbox } from "./sandbox.ts";

const copies: Readonly<Record<string, Copy>> = { en: english, "zh-Hant": chinese };

const language = document.documentElement.lang;
const copy = copies[language];
if (copy === undefined) throw new Error(`no copy for the language ${language}`);

const path = document.querySelector<HTMLElement>('[data-lab="path"]');
if (path) mountPath(path, copy);

const sandbox = document.querySelector<HTMLElement>('[data-lab="sandbox"]');
if (sandbox) mountSandbox(sandbox, copy);
