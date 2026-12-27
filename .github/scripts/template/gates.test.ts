import assert from "node:assert/strict";
import { test } from "node:test";

import { committedModule, run } from "./helpers/scaffold.ts";

await test("scaffold-ci-gates", async () => {
  const module = await committedModule();
  const gates = await run("pnpm", ["run", "ci:gates"], module);
  assert.equal(gates.code, 0, gates.stdout + gates.stderr);
});
