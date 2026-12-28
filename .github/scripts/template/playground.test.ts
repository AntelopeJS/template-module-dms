import assert from "node:assert/strict";
import { mkdirSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import {
  builtModule,
  freePort,
  readModuleFile,
  run,
  start,
  succeed,
  writeModuleFile,
} from "./helpers/scaffold.ts";

const MONGO_IMAGE = "mongo:8.0";

const CONFIG = "playground/antelope.config.ts";

/** Where the playground keeps the uploads no form has saved yet. */
const STAGING = "playground/.antelope/file-storage/__staging__";

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1_000;

/** The skill of a module only the playground installs, so no root install links it. */
const MODULE_SKILL =
  "playground/.claude/skills/interface-mongodb-mongodb-interface/SKILL.md";

/** Far above the few folders the backend watches, far below the files of the module cache. */
const MAX_WATCHES = 100;

/** Resolves once `met` holds or 30 s have passed; the caller asserts which. */
async function until(met: () => boolean): Promise<void> {
  const deadline = Date.now() + 30_000;
  while (!met() && Date.now() < deadline)
    await new Promise((wait) => setTimeout(wait, 250));
}

/** Starts a MongoDB container on a free loopback port and resolves with its URL once it answers a ping. */
async function mongo(container: string): Promise<string> {
  await succeed("docker", [
    "run",
    "-d",
    "--rm",
    "--name",
    container,
    "-p",
    "127.0.0.1::27017",
    MONGO_IMAGE,
  ]);
  const mapped = await succeed("docker", ["port", container, "27017/tcp"]);
  const port = /:(\d+)\s*$/m.exec(mapped.stdout)?.[1];
  if (port === undefined)
    throw new Error(`docker port printed no host port: ${mapped.stdout}`);
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const ping = await run("docker", [
      "exec",
      container,
      "mongosh",
      "--quiet",
      "--eval",
      "db.adminCommand('ping').ok",
    ]);
    if (ping.code === 0 && ping.stdout.trim() === "1")
      return `mongodb://127.0.0.1:${port}`;
    await new Promise((wait) => setTimeout(wait, 500));
  }
  throw new Error(`${container} did not answer a ping`);
}

await test("playground-dev", async (t) => {
  const module = await builtModule();
  await succeed(
    "pnpm",
    [
      "exec",
      "ajs",
      "project",
      "build",
      "-p",
      "playground",
      "--modules-only",
      "--frozen-modules",
    ],
    module,
  );
  const container = `template-module-dms-mongo-${process.pid}`;
  t.after(() => run("docker", ["rm", "-f", container]));
  const mongoUrl = await mongo(container);
  const port = await freePort();
  const config = readModuleFile(module, CONFIG) ?? "";
  assert.match(config, /port: 5010/, "the playground names its API port");
  writeModuleFile(
    module,
    CONFIG,
    config
      .replace("port: 5010", `port: ${port}`)
      .replace("storagePath:", "cleanupInterval: 1, storagePath:"),
  );
  mkdirSync(join(module, STAGING), { recursive: true });
  writeModuleFile(module, `${STAGING}/abandoned.txt`, "abandoned");
  writeModuleFile(module, `${STAGING}/fresh.txt`, "fresh");
  const abandoned = new Date(Date.now() - TWO_DAYS_MS);
  utimesSync(join(module, STAGING, "abandoned.txt"), abandoned, abandoned);

  const app = start(process.execPath, ["scripts/dev.mjs"], module, {
    MONGODB_URL: mongoUrl,
  });
  t.after(() => app.kill());
  await app.waitFor(
    new RegExp(`listening on http://127\\.0\\.0\\.1:${port}`),
    600_000,
  );

  const answer = await fetch(`http://127.0.0.1:${port}/`, {
    signal: AbortSignal.timeout(5_000),
  });
  assert.ok(answer.status > 0, "the API answers on the chosen port");
  const deadline = Date.now() + 60_000;
  let collections = "";
  while (!/tenant/.test(collections) && Date.now() < deadline) {
    collections = (
      await succeed("docker", [
        "exec",
        container,
        "mongosh",
        "--quiet",
        "--eval",
        "JSON.stringify(db.getSiblingDB('dms_module_playground').getCollectionNames())",
      ])
    ).stdout;
    if (!/tenant/.test(collections))
      await new Promise((wait) => setTimeout(wait, 1_000));
  }
  assert.match(collections, /tenant/, "DMS created its tenant collection");

  await until(() => readModuleFile(module, MODULE_SKILL) !== undefined);
  assert.notEqual(
    readModuleFile(module, MODULE_SKILL),
    undefined,
    "the dev script links the skills of the modules the playground installs",
  );
  const watches = app.watches();
  assert.ok(
    watches < MAX_WATCHES,
    `the dev script holds ${watches} file watches, so a large module cache cannot exhaust the machine's`,
  );

  await until(
    () => readModuleFile(module, `${STAGING}/abandoned.txt`) === undefined,
  );
  assert.deepEqual(
    ["abandoned.txt", "fresh.txt"].filter(
      (file) => readModuleFile(module, `${STAGING}/${file}`) !== undefined,
    ),
    ["fresh.txt"],
    "an upload no form saves is deleted after a day, not before",
  );

  const stopped = await app.interrupt();
  assert.ok(
    stopped.code === 130 || stopped.signal === "SIGINT",
    `Ctrl+C ends the backend: exit ${stopped.code}, signal ${stopped.signal}\n${app.output()}`,
  );
  assert.match(
    app.output(),
    /Stopped the project/,
    "signalling the dev script alone shuts the backend down",
  );
  assert.match(
    app.output(),
    /Module route \/modules\/example\/welcome\/\.\.\. gated owner-only/,
    "DMS registered the welcome route owner-only",
  );
});
