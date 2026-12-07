import { spawn, spawnSync } from "node:child_process";
import { existsSync, watch } from "node:fs";
import { fileURLToPath } from "node:url";

const PLAYGROUND = fileURLToPath(new URL("../playground", import.meta.url));
const CACHE = fileURLToPath(
  new URL("../playground/.antelope/cache", import.meta.url),
);
const SYNC_BIN = fileURLToPath(
  new URL(
    "../node_modules/@antelopejs/agent-skills/bin/agent-skills.mjs",
    import.meta.url,
  ),
);
const SETTLE_MS = 2_000;

/**
 * Links the skills of the modules `ajs` cached in `playground/.antelope/cache`.
 * The sync warns on stderr and never fails the dev run.
 */
function syncSkills() {
  spawnSync(process.execPath, [SYNC_BIN, "sync"], {
    cwd: PLAYGROUND,
    stdio: "inherit",
  });
}

/**
 * Runs {@link syncSkills} once the cache stops changing, so a module installed
 * by the first `ajs project dev` is synced after its install finishes.
 * @returns {() => void} stops the watch
 */
function syncWhenCacheSettles() {
  /** @type {NodeJS.Timeout | undefined} */
  let timer;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(syncSkills, SETTLE_MS);
  };
  const poll = setInterval(() => {
    if (!existsSync(CACHE)) return;
    clearInterval(poll);
    schedule();
    watch(CACHE, { recursive: true }, schedule).unref();
  }, 500);
  return () => {
    clearInterval(poll);
    clearTimeout(timer);
  };
}

const stopSync = syncWhenCacheSettles();
const dev = spawn("pnpm exec ajs project dev -p playground -w", {
  stdio: "inherit",
  shell: true,
});
dev.on("exit", (code, signal) => {
  stopSync();
  process.exitCode = code ?? (signal ? 1 : 0);
});
