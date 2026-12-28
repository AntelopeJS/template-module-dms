import { spawn } from "node:child_process";
import { existsSync, watch } from "node:fs";
import { runMain } from "node:module";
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
const AJS_BIN = fileURLToPath(
  new URL(
    "../node_modules/@antelopejs/core/dist/core/cli/index.js",
    import.meta.url,
  ),
);
const SETTLE_MS = 2_000;

/**
 * Links the skills of the modules `ajs` cached in `playground/.antelope/cache`.
 * The sync warns on stderr and never fails the dev run.
 */
function syncSkills() {
  spawn(process.execPath, [SYNC_BIN, "sync"], {
    cwd: PLAYGROUND,
    stdio: "inherit",
  });
}

/**
 * Runs {@link syncSkills} once the cache stops changing, so a module installed
 * by the first `ajs project dev` is synced after its install finishes: `ajs`
 * then rewrites `manifest.json` at the top of the cache, the only folder
 * watched. Neither the watch nor its timers keep the process running.
 */
function syncWhenCacheSettles() {
  /** @type {NodeJS.Timeout | undefined} */
  let timer;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(syncSkills, SETTLE_MS).unref();
  };
  const poll = setInterval(() => {
    if (!existsSync(CACHE)) return;
    clearInterval(poll);
    schedule();
    watch(CACHE, schedule).unref();
  }, 500).unref();
}

/**
 * Runs `ajs project dev` in this process, so whatever stops this script stops
 * the backend too.
 */
function runBackend() {
  process.argv = [
    process.execPath,
    AJS_BIN,
    "project",
    "dev",
    "-p",
    "playground",
    "-w",
  ];
  runMain();
}

syncWhenCacheSettles();
runBackend();
