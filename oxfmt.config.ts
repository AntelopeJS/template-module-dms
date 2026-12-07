import { antelopeFmtPreset } from "@antelopejs/tooling-configs/oxc/fmt";

/**
 * Markdown is never formatted; Prettier owns the Vue frontend; the DMS design
 * tools write `playground/design/` in their own layout.
 */
export default antelopeFmtPreset({
  ignorePatterns: ["frontend-vue/**", "**/*.md", "playground/design/**"],
});
