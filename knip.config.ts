import { antelopeKnipConfig } from "@antelopejs/tooling-configs/knip";

/**
 * `dotenv` is loaded only by `playground/antelope.config.ts`, which the preset
 * ignores. `@types/semver` types `mongodb-memory-server-core`'s declarations,
 * which `src/test/harness.ts` imports.
 */
export default antelopeKnipConfig({
  ignoreDependencies: ["dotenv", "@types/semver"],
});
