# AGENTS.md

Guidance for AI agents and automated coding assistants working in this
repository. Human contributors should read `README.md` and
`CONTRIBUTING.md` first.

## Project

`adminui-cli` is a non-interactive CLI that scaffolds and extends
projects built with `@adminui-dev/antd-layout`. It is designed to be
driven by scripts and AI agents, so **any change that introduces an
interactive prompt is a regression** unless it is explicitly gated
behind a TTY check and a non-interactive fallback.

## Commands

```bash
pnpm install          # install deps
pnpm build            # build the CLI
pnpm test             # run tests
pnpm lint             # lint
pnpm typecheck        # type check
```

Do not run npm install directly; the repo uses pnpm. Do not commit
generated output (`dist/`, `node_modules/`).

## Architecture
- Entry point: `src/cli.ts` — Commander setup and mode dispatch.
- Config validation: JSON `Schema` at schemas/adminui-cli.v2.schema.json, loaded via --schema and used to validate `--file` / `--stdin` input.
- Mode handlers: `--new` (create) and `--template` (create)  and `--add` (add skin) are mutually exclusive; the first one on the command line wins.
- Skins: resolved from `src/skins/`, entry is `index.tsx` or `index.ts` (tsx preferred). Target project entry is reused if present, otherwise `index.ts` is created.

## Rules
1. Never add an interactive prompt to a code path reachable without `--file` / `--stdin`. If input is missing, fail with a non-zero exit code and a clear stderr message.
2. Never write to stdout for machine output when `--json` is set. Logs and spinners go to `stderr`.
3. Preserve exit codes: `0` success, non-zero on validation or execution failure. Do not call `process.exit(0)` on error paths.
4. `--dry-run` must not mutate the filesystem or run installs. Validate and report only.
5. `--no-install` must skip all package manager invocations.
6. Do not change the config schema without bumping `configVersion` and updating `schemas/adminui-cli.v2.schema.json` plus its tests.
7. Do not hardcode package manager commands; respect `toolchain.packageManager`.
8. Keep `--new` / `--add` / `--template` mutually exclusive semantics consistent with the README: first occurrence wins, later ones ignored.
9. Any new CLI flag must be documented in `README.md` and covered by a test.

## Testing
- Add a fixture under test/fixtures/ for every new config shape.
- Snapshot tests for generated output are preferred over string asserts.
- Run pnpm test and pnpm typecheck before proposing a change.

## Do not
- Do not add telemetry or network calls without explicit approval.
- Do not modify README.md option tables without updating the CLI definitions in the same change.
- Do not introduce shell-string execution (exec); use execFile with argument arrays for any subprocess.