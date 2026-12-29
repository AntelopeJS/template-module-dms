import assert from "node:assert/strict";
import { test } from "node:test";

import {
  committedModule,
  removeModuleFile,
  run,
  writeModuleFile,
} from "./helpers/scaffold.ts";

const PROBE = "src/unused.ts";

const PLAYGROUND_PROBE = "playground/unused.ts";

const module = await committedModule();

await test("scaffold-checks", async () => {
  const checks = await run(
    "env",
    ["ANTELOPEJS_CHECKS_SKIP=ci:gates", "pnpm", "run", "checks"],
    module,
  );
  assert.equal(checks.code, 0, checks.stdout + checks.stderr);
  assert.match(
    checks.stdout + checks.stderr,
    /^Checks: \d+ passed, 0 failed, 1 skipped\.$/m,
    "every check step ran but ci:gates, which gates.test.ts runs",
  );
});

await test("scaffold-typechecks-node-globals", async (t) => {
  t.after(() => {
    removeModuleFile(module, PROBE);
    removeModuleFile(module, PLAYGROUND_PROBE);
  });
  for (const probe of [PROBE, PLAYGROUND_PROBE])
    writeModuleFile(
      module,
      probe,
      "import fs from 'node:fs';\nexport const read = fs.readFileSync;\nexport const owned = Object.hasOwn({}, 'key');\nexport const sorted = [2, 1].toSorted();\nexport const deferred = Promise.withResolvers<void>();\n",
    );
  const typecheck = await run("pnpm", ["run", "typecheck"], module);
  assert.equal(
    typecheck.code,
    0,
    `the backend and the playground know what the required Node has\n${typecheck.stdout}${typecheck.stderr}`,
  );
});

await test("scaffold-lint-rejects", async (t) => {
  t.after(() => removeModuleFile(module, PROBE));
  writeModuleFile(
    module,
    PROBE,
    "export function untyped(value) {\n  return value;\n}\nexport const missing: string = undefined;\n",
  );
  const typecheck = await run("pnpm", ["run", "typecheck"], module);
  assert.notEqual(typecheck.code, 0, "typecheck failed");
  assert.match(
    typecheck.stdout + typecheck.stderr,
    /implicitly has an .any. type/,
    "typecheck names the implicit any",
  );
  assert.match(
    typecheck.stdout + typecheck.stderr,
    /Type 'undefined' is not assignable to type 'string'/,
    "typecheck enforces strictNullChecks",
  );
  writeModuleFile(module, PROBE, "debugger;\nexport {};\n");
  const lint = await run("pnpm", ["run", "lint"], module);
  assert.notEqual(lint.code, 0, "lint failed");
  assert.match(
    lint.stdout + lint.stderr,
    /debugger/,
    "lint names the debugger statement",
  );
});
