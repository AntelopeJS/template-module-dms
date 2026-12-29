import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import { createModule, readModuleFile, succeed } from "./helpers/scaffold.ts";

await test("skills-sync", async () => {
  const module = await createModule();
  const manifest = readModuleFile(module, "package.json") ?? "";
  assert.match(
    manifest,
    /"dev":\s*"node scripts\/dev\.mjs"/,
    "dev runs the wrapper that syncs the runtime modules' skills",
  );
  assert.notEqual(
    readModuleFile(module, ".claude/skills/dms/SKILL.md"),
    undefined,
    "a created module has the dms skill after install",
  );
});

await test("module-pack-installs", async () => {
  const module = await createModule();
  await succeed("pnpm", ["pack"], module);
  const consumer = join(module, "../consumer");
  await succeed(
    "npm",
    [
      "install",
      "--prefix",
      consumer,
      join(module, "antelopejs-dms-module-0.0.1.tgz"),
    ],
    module,
  );
  assert.notEqual(
    readModuleFile(
      consumer,
      "node_modules/antelopejs-dms-module/dist/index.js",
    ),
    undefined,
    "npm installs the packed module with its build output",
  );
  assert.notEqual(
    readModuleFile(
      consumer,
      "node_modules/antelopejs-dms-module/dist/index.d.ts",
    ),
    undefined,
    "the build emits its declarations",
  );
});
