import "../shared/style.css";
import "../shared/lab.css";
import "./object.css";
import { mountBlobLab, mountObjectLab, mountSchemaLab } from "./lab.ts";

const mounts = { blob: mountBlobLab, object: mountObjectLab, schema: mountSchemaLab } as const;

for (const [name, mount] of Object.entries(mounts)) {
  const root = document.querySelector<HTMLElement>(`[data-lab="${name}"]`);
  if (root) mount(root);
}
