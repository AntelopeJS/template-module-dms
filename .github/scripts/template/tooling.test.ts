import assert from "node:assert/strict";
import { test } from "node:test";

import {
  committedModule,
  removeModuleFile,
  run,
  writeModuleFile,
} from "./helpers/scaffold.ts";

const PROBE = "src/unused.ts";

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

await test("scaffold-lint-rejects", async (t) => {
  t.after(() => removeModuleFile(module, PROBE));
  writeModuleFile(
    module,
    PROBE,
    "export function untyped(value) {\n  return value;\n}\n",
  );
  const typecheck = await run("pnpm", ["run", "typecheck"], module);
  assert.notEqual(typecheck.code, 0, "typecheck failed");
  assert.match(
    typecheck.stdout + typecheck.stderr,
    /implicitly has an .any. type/,
    "typecheck names the implicit any",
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
