import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: {
        index: page("index.html"),
        continuity: page("continuity/index.html"),
        era: page("era/index.html"),
        facts: page("facts/index.html"),
        factsChinese: page("facts/zh/index.html"),
        model: page("model/index.html"),
        object: page("object/index.html"),
        objectChinese: page("object/zh/index.html"),
      },
    },
  },
});
