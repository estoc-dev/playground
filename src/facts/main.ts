import "../shared/style.css";
import "../shared/lab.css";
import "./facts.css";
import { mountPath } from "./path.ts";
import { mountSandbox } from "./sandbox.ts";

const path = document.querySelector<HTMLElement>('[data-lab="path"]');
if (path) mountPath(path);

const sandbox = document.querySelector<HTMLElement>('[data-lab="sandbox"]');
if (sandbox) mountSandbox(sandbox);
