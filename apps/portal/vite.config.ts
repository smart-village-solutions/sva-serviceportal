import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import postcss from "postcss";
import { defineConfig } from "vite";

// Globale Regeln, Themes und gemischte Selektoren bleiben erhalten.
const kernComponents = {
  name: "portal-kern-components",
  enforce: "pre" as const,
  transform(css: string, id: string) {
    if (!id.endsWith("/@kern-ux/native/dist/kern.min.css")) return;
    const root = postcss.parse(css);
    root.walkRules((rule) => {
      if (
        rule.selectors.every((selector) =>
          /^\.kern-(?!btn|form-input|label|light|dark)/.test(selector),
        )
      )
        rule.remove();
    });
    return root.toString();
  },
};
export default defineConfig({
  plugins: [kernComponents, tanstackStart(), react()],
  server: { host: "127.0.0.1" },
});
