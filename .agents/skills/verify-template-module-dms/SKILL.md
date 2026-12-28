---
name: verify-template-module-dms
description: How to check a change in AntelopeJS/template-module-dms before you push it, scoped to what you touched. The command for each kind of change (backend, Vue frontend, playground, template tests, docs, synced files), the tools, the services, the worker cap, and what CI and the merge queue run instead of you. Use after you edit this template, before you commit or push.
---

# Verify template-module-dms

CI runs every check on every pull request, and the merge queue runs the full suite again on the merged result. You check only what you changed. Run every command from the repository root.

## Setup

Once per checkout: use the Node major of `.nvmrc` (24), run `corepack enable` for the pnpm of `packageManager`, then `pnpm install --frozen-lockfile`. It also installs `frontend-vue/` from its own lockfile, and its `prepare` script syncs the package skills.

## What to run for your change

| You changed | Run |
| --- | --- |
| Any `.ts` file outside `frontend-vue/` | `pnpm exec oxlint <files>` and `pnpm exec oxfmt --check <files>`. |
| Backend source in `src/`, or `playground/` | `pnpm run typecheck`. It checks `src/` and `playground/` in about 3 s, so run it whole. |
| `src/test/`, or a module pin of `src/test/harness.ts` | `pnpm test:integration`. It downloads the pinned modules and a MongoDB binary, so it needs the network. After a pin changes, commit the lock it records in `antelope-lock/` and delete the lock of the version it replaces. |
| A module pin of `playground/antelope.config.ts` | `pnpm exec ajs project build -p playground --modules-only`. It records the lock of the new version in `playground/antelope-lock/`: commit it, and delete the lock of the version it replaces. |
| A page, a `CustomComponent`, or `src/frontend-module.ts` | `pnpm run lint`. It runs oxlint, the design-system lint `lint:design`, and the frontend's lint. The last step checks every `CustomComponent` name against the frontend's registration. |
| A `.vue` or `.ts` file in `frontend-vue/` | `pnpm --dir frontend-vue exec eslint <files>` and `pnpm --dir frontend-vue exec prettier --check <files>`, with the paths relative to `frontend-vue/`. |
| Frontend behaviour | `pnpm --dir frontend-vue exec vitest run tests/<file>.test.ts --maxWorkers=4`. |
| A frontend dependency, `dms.frontend.ts` or the `engines` range | `pnpm frontend:verify`. It builds and type-checks the frontend against the installed DMS in about 30 s, with no backend. |
| A template test in `.github/scripts/template/` | `pnpm exec tsc -p .github/scripts/template`, then `node --test --test-concurrency=4 .github/scripts/template/<file>.test.ts`. Each file runs `ajs module init` and installs the new module from the registry, so it needs the network and takes about 20 s. `playground.test.ts` also needs Docker, for its own MongoDB container. |
| `README.md`, `AGENTS.md` or another Markdown file | `pnpm run ci:gates`, which checks the docs and the skills; `oxfmt` ignores Markdown. A command the README names must be a `package.json` script: `docs.test.ts` checks it. |
| `scripts/dev.mjs` or the `dev` script | `pnpm exec tsc -p scripts` and the lint row above. The `skills-sync` template test asserts the script, and `playground.test.ts`, which needs Docker, runs it and stops it. |
| A file under `playground/design/` | Nothing locally: oxfmt skips it and no CI job compiles it. The DMS package reads it when the dashboard starts, so check it with `pnpm frontend:dev`. |
| A lint directive, `@ts-expect-error` or `SAFETY:` comment | `pnpm run suppressions`. After you remove one, run `pnpm run suppressions:update` and commit `guardrails.suppressions.json`. |
| A file `antelopejs-sync` writes (`ci.yml`, the Guardrails block of `AGENTS.md`, the preset configs, the `technical-writing` and `unslop` skills) | Nothing by hand. Bump `@antelopejs/tooling-configs`, run `pnpm run sync`, then `pnpm run sync:check`. |

## Services

No check above needs the services of `compose.yaml`: they are for running the module by hand (`pnpm services:up`, `pnpm dev`, `pnpm frontend:dev`), which this skill does not ask for.

## Left to CI

`ci.yml` calls `AntelopeJS/.github/.github/workflows/ci-node.yml@v2`. Its `ci / checks` job and the `verdict` job are the required checks. Do not run these locally. The `pnpm run checks` rule of `AGENTS.md` is for a module created from this template, which gets no copy of this skill:

- `pnpm run checks` in full: typecheck, oxlint and the frontend's ESLint and Prettier, oxfmt, knip, the Vitest suite, size and sync.
- `pnpm build` and `pnpm frontend:verify` on every run, from the `extra-commands` of the `ci` job.
- `pnpm test:integration`, in the `integration` job, on every run.
- The template tests of `.github/scripts/template/`, on Linux, in every tier except fast: one runner per test file in the `template` job, and in the `ci` job on the nightly schedule. After you add a test file, add a shard to the `template` job.
- The Windows legs and Stress, in the scheduled run of Sunday (UTC) and on a manual run with `nightly`.
- The module locks, in the `module-locks` job.

When a CI check fails, reproduce that check or test file with its row above, fix it, and push.

## Done

The change is checked when every row its diff touches passed, with each command and its output shown in your reply or pull request. A row that cannot run, such as a template test without the network, says why, and you name it as left to CI.
