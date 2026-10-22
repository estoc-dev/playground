import "../shared/style.css";
import "../shared/lab.css";
import "./model.css";
import { mountModel } from "./stepper.ts";

const root = document.querySelector<HTMLElement>('[data-lab="model"]');
if (root) mountModel(root);
