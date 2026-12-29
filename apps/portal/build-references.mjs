import { resolve } from "node:path";
import { build } from "vite";

// Eigenständige Version für den Tageslauf, ohne Portal-Konfiguration oder Umgebungsdateien.
await build({
  configFile: false,
  envDir: false,
  publicDir: false,
  ssr: { noExternal: true },
  build: {
    target: "node24",
    ssr: resolve("../../scripts/check-references.ts"),
    outDir: resolve("../../dist/reference"),
    emptyOutDir: false,
    rolldownOptions: {
      output: { entryFileNames: "check-references.mjs", codeSplitting: false },
    },
  },
});
