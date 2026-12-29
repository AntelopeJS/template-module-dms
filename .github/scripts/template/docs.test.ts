import assert from "node:assert/strict";
import { test } from "node:test";

import { createModule, readModuleFile, scripts } from "./helpers/scaffold.ts";

/** pnpm's own commands, which the README names without the module declaring them. */
const PNPM_COMMANDS = new Set(["install", "add", "pack"]);

await test("scaffold-docs", async () => {
  const module = await createModule();
  const declared = scripts(module);
  const readme = readModuleFile(module, "README.md") ?? "";
  const named = [
    ...new Set(
      [...readme.matchAll(/`pnpm (?:run )?([a-z:]+)`/g)].map(
        (found) => found[1] ?? "",
      ),
    ),
  ].filter((name) => !PNPM_COMMANDS.has(name));
  assert.deepEqual(
    named.filter((name) => !declared.includes(name)),
    [],
    "every command the README names is a script",
  );
  const localLinks = [
    ...new Set(
      [...readme.matchAll(/(?:\]\(|href=")\.\/([^")#]+)["')]/g)].map(
        (found) => found[1] ?? "",
      ),
    ),
  ];
  assert.deepEqual(
    localLinks.filter((file) => readModuleFile(module, file) === undefined),
    [],
    "every local link in the README points to a file in the module",
  );
  const config = readModuleFile(module, "playground/antelope.config.ts") ?? "";
  const example = readModuleFile(module, "playground/.env.example") ?? "";
  const read = [...config.matchAll(/process\.env\.(\w+)/g)].map(
    (found) => found[1] ?? "",
  );
  assert.deepEqual(
    read.filter((name) => !new RegExp(`^${name}=`, "m").test(example)),
    [],
    "playground/.env.example names every variable the playground reads",
  );
});
