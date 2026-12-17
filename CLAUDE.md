# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

## Development Commands

**Build & Test:**

- `yarn compile` - Compile TypeScript to JavaScript
- `yarn test` - Run all tests (format, licenses, unit)
- `yarn test:unit` - Run unit tests only with Jest
- `yarn lint` - Run ESLint on the codebase
- `yarn format` - Format code with Prettier

**Development:**

- `yarn clean` - Clean compiled files and build artifacts

## Development best practices

- Follow the conventional commit format when writing commit messages
- Do not re-generate the documentation (`yarn generate:readme`) yourself; the
  `Update README for pull requests` GitHub workflow re-generates `README.md` and
  `docs/*.md` on every pull request from a branch of this repository and commits
  the result back to the branch (pull requests from forks need to run it
  themselves)
- Before wrapping up a task, run this checklist in order:
  1. `yarn lint`
  2. `yarn compile`
  3. `yarn test`

## Architecture Overview

This is a CLI tool built with [oclif](https://oclif.io/) for interacting with
the mittwald mStudio v2 API. The CLI is structured as follows:

### Core Structure

**Commands:** Located in `src/commands/` organized by domain (app, backup,
container, etc.). Each command corresponds to a specific API operation.

**Base Command Classes:** The CLI uses a hierarchy of base classes in
`src/lib/basecommands/`:

- `BaseCommand` - Authenticated commands with API client setup
- `ListBaseCommand` - List operations with table formatting
- `RenderBaseCommand` - Single resource display
- `ExecRenderBaseCommand` - Run an `exec()` step and render its result with Ink
- `DeleteBaseCommand` - Delete operations with confirmation

**Context System:** Context management in `src/lib/context/` allows commands to
remember resource IDs (project, org, server) across invocations using multiple
providers:

- `UserContextProvider` - User configuration files
- `TerraformContextProvider` - Terraform state files
- `DDEVContextProvider` - DDEV configuration

**Rendering System:** UI components in `src/rendering/` provide:

- Table formatting with CSV/JSON output support
- React-based components for command output
- Process visualization for long-running operations

### Key Patterns

**Command Implementation:**

- Inherit from appropriate base class (`ListBaseCommand`, `RenderBaseCommand`,
  etc.)
- Use specialized flags from `src/lib/resources/*/flags.ts`
- Implement context-aware commands with `withProjectId`, `withOrganizationId`,
  etc.

**Resource Management:**

- Commands are organized by resource type (app, database, domain, etc.)
- Each resource has associated flags, hooks, and utility functions
- Resources support short IDs where available for user convenience
- Fetch a resource through a shared function in `src/lib/resources/<resource>/`
  (async, taking the `apiClient`) and a hook in its `hooks.ts` that delegates to
  it, instead of repeating the API call and status assertion in each command.
  Keep command-specific behaviour, such as a polling condition, in the command.
- Name render components after what they show (`VirtualHostDetails`), not after
  the command that uses them (`GetIngress`)

**API Integration:**

- Uses `@mittwald/api-client` for API communication
- Automatic retry logic and consistency handling
- Authentication via API tokens (file, environment, or flag)
- **Only ever call the API through the methods that `@mittwald/api-client`
  generates.** Never hand-roll API calls (for example via `apiClient.axios`,
  `fetch` or a hand-written operation descriptor), and never re-implement an
  operation the client no longer exposes.
- When a client method disappears after an `@mittwald/api-client` bump, the
  underlying operation was deprecated in the OpenAPI spec and dropped from code
  generation. Do not work around this — find the successor operation the spec
  points to and use it. The replacement is frequently a property on a regular
  resource endpoint rather than a like-for-like operation. For instance,
  `app-link-database` and `app-replace-database` were superseded by the
  `databases` property of `app.patchAppinstallation`. Searching the spec for
  paths containing the resource name will miss such successors; check the
  resource's own `PATCH` endpoint too.

## Coding hints

### When writing commands

- Provide examples using the `static examples` property when useful
- Keep the command summary short; do not repeat the summary at the beginning of
  the description
- Do not add new experimental commands to the CLI itself; implement them as
  separate oclif plugins instead (published as `@mittwald/plugin-<name>`, see
  "Core CLI or plugin?" in `CONTRIBUTING.md`)
- Commands under `src/commands/experimental/` may change incompatibly (renamed
  or removed flags, changed defaults or behaviour) without being treated as
  breaking changes; do not mark such commits or PR titles as breaking (no `!`
  and no `BREAKING CHANGE` footer)
- `mw experimental deploy` is also available as `mw zerodeploy run` from the
  `@mittwald/plugin-zerodeploy` plugin, and will be removed once the plugin is
  released; until then, apply changes to the command to both
- `src/index.ts` and `src/api/*.ts` are the public API for plugins (like
  `@mittwald/plugin-zerodeploy`), and the only modules that the `exports` field
  of `package.json` exposes. Removing or incompatibly changing one of their
  exports is a breaking change; moving modules that they re-export is fine as
  long as the re-exports are updated accordingly
- Keep the plugin API complete: when you add something that other commands build
  on, such as a base command, an ID flag set (`FlagSetBuilder`), a flag shared
  by several commands or a general-purpose render component, also export it from
  the matching module (`src/index.ts`, `src/api/flags.ts`,
  `src/api/rendering.ts` or `src/api/resources.ts`). Flags and helpers that only
  serve the commands of one resource (like the create/update flags of a single
  resource) stay internal
- Do not assume `ExecRenderBaseCommand` provides progress handling by itself; it
  executes first and then renders, so use dedicated process/progress rendering
  patterns when real-time progress output is required
- Commands are available headless (`@mittwald/cli/headless`, e.g. for the MCP
  server) unless they set `static headless = false`. Opt out when the command
  needs the local machine: local files or directories, local tools or processes
  (ssh, rsync, mysqldump, docker, an editor, a browser), the user's SSH keys, an
  interactive terminal or the local CLI context and configuration. Do not opt
  out a command just because it changes or deletes resources; declare that with
  its headless hints (`readOnly`, `destructive`, `idempotent`, `openWorld`)
  instead.
- Every prompt (`addConfirmation`, `addInput`, `addSelect`) names the flag that
  replaces it, so that headless callers know which flag to pass.
