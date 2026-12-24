# AntelopeJS DMS module

A reusable AntelopeJS DMS module built from the `template-module-dms` template. Every file here, this one included, is the starting point of a generated module; `antelopejs-dms-module`, the `example` module ID and `example-frontend-vue` are placeholders to rename (see the README's "Make it yours").

## Layout

- `src/` is the backend module: `index.ts` holds the lifecycle, `pages/` the DMS pages, and `frontend-module.ts` the frontend registration that `dmsFrontend` in `package.json` names for `ajs dms`. Keep that file free of runtime imports beyond Node built-ins: `ajs dms` loads it without the backend. Register modules before importing their pages in `construct()`, and register the frontend in `start()` after DMS connects.
- `frontend-vue/` is the Vue frontend, a pnpm workspace package with its own lockfile (`shared-workspace-lockfile=false`). ESLint, Prettier and Vitest own it, not oxlint and oxfmt. Keep `CustomComponent` names aligned with its `componentPrefix` and registration names, and its `engines` range on `@antelopejs/dms-frontend` including the root devDependency's version and capped below the next minor: the loader refuses the module outside it.
- `playground/` is the development host, not part of the published package. Keep DMS providers and development credentials there. The frontend scripts run from `playground/` so the loader finds the backend's `.antelope` discovery files.

Module pages require platform-owner access.

## Design system

A module has no design system of its own. Its UI renders in the design system of the project that installs it, so build it from that design system's tokens and atoms. A semantic class such as `text-primary` is a token. Never give the module a color, font, radius, spacing or shadow of its own through a class, `app.config.ts` or a stylesheet. `pnpm run lint:design` reports a hard color or an off-scale size in `frontend-vue/`. Fix each finding: never record one in `eslint-suppressions.json`. `pnpm run lint:suppressions`, part of `pnpm run lint`, fails when that file exists anywhere in the repository.

`playground/design/` themes only the local playground, and the package does not publish it. The DMS `design_*` tools read and write it.

## Checks

Finish every change with `pnpm run checks`: typecheck, lint (oxlint and the frontend's ESLint and Prettier), format, knip, `pnpm test` (the frontend's Vitest suite), size and sync, printing only what failed.

`pnpm run checks` does not cover these; CI runs the first three:

- `pnpm build`, which compiles the published module to `dist/`.
- `pnpm frontend:verify`, which builds and type-checks the frontend against the installed DMS without a backend.
- `pnpm test:integration`, which starts the modules pinned in `src/test/harness.ts` and runs the tests of `src/test/`. After a pin changes, commit the lock it records in `antelope-lock/` and delete the lock of the version it replaces.
- The running module: start `pnpm services:up`, `pnpm dev` and `pnpm frontend:dev`, then check the affected page in the browser.

## DMS guidance

The DMS skills sync on `pnpm install`: the `postinstall` script runs `agent-skills sync`, which links the skills of the installed AntelopeJS packages into `.claude/skills` and `.agents/skills` for Claude Code and Codex. In a project created before this, run `/antelopejs:sync-skills` once, or `pnpm exec agent-skills sync`.

The skills of the DMS modules the playground installs at runtime (dms-mailing, dms-saas and the rest, cached in `playground/.antelope/cache`) appear after the first `pnpm dev` run: `scripts/dev.mjs` runs `agent-skills sync` from `playground/` once the cache settles, and a sync warning never fails `dev`. Start the agent from `playground/` to see them.

- Start with the `dms` skill, and follow `dms-best-practices` for every page.
- For DMS architecture, page or component changes, also load `dms-module` and `dms-pages`. For frontend SDK changes, read the [frontend module guide](https://github.com/AntelopeJS/dms/blob/main/packages/dms/docs/02.building/08.frontend-layer.md); for the development workflow, use `dms-project` and this repository's README.

<!-- antelopejs-guardrails:start -->
<!-- Managed by @antelopejs/tooling-configs. `antelopejs-sync` rewrites everything between these markers; write repository-specific guidance outside them. -->

## Guardrails

Lint with `oxlint` and format with `oxfmt`; both read the configs at the repository root. Fix every finding: no rule warns.

### Comments

Say it in code: a constraint in a type, a lint rule or a test, a public item's contract in TSDoc. Other comments are lint directives naming their rules, `@ts-expect-error <reason>`, `SAFETY: <reason>` above a type assertion, and license or tool directives. A reason states what the code does now.

### Tests

Each test names the wrong implementation it fails on, or is deleted. Drive behaviour through the public interface. An invariant over many files is a lint rule.

### Review

No tool checks these:

- A type guard checks the nested elements and values it claims.
- A no-upward import rule rejects same-tier peers; probe it with an import.
- A finding only an evasion or a patched internal can trigger goes under Attention and never blocks.

<!-- antelopejs-guardrails:end -->
