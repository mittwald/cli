# Contributor's guide

This document contains information for contributors to the mittwald CLI. It
contains information on how to contribute code to the CLI, as well as some
general guidelines for the CLI's development. If you are looking for information
on how to use the CLI, please refer to the [README](../README.md).

## General considerations

### Which features should be added to the CLI?

There is no hard rule for this, but the following guidelines should be followed.

Features that should (usually) be added to the CLI:

- Features that are used by developers in the regular lifecycle of a project
  (including setup and teardown)
- Features that might commonly be used in a CI/CD pipeline
- Features that otherwise make sense to be scripted or otherwise automated

Features that would (usually) not be added to the CLI:

- Features that by design depend on a graphical interface (avatar upload, ...)
- Features that a typical user would only use once or twice (registration, ...)
- Features that are obviously easier to use through the web interface (e.g.
  conversation or contract handling)

### Core CLI or plugin?

The CLI supports [oclif plugins](https://oclif.io/docs/plugins), which users
install with `mw plugins install <name>`. Consider implementing a feature as a
plugin instead of adding it to the CLI itself if it:

- is still experimental, and its flags or behaviour are likely to change
  incompatibly,
- depends on additional local tooling (like Docker or a specific build tool), or
- is only relevant for a small subset of users.

Plugins maintained by mittwald are published in the `@mittwald` NPM scope as
`@mittwald/plugin-<name>`; this naming scheme allows users to install them with
the short name (`mw plugins install <name>`). See
[mittwald/cli-plugin-zerodeploy](https://github.com/mittwald/cli-plugin-zerodeploy)
for an example.

Plugins may depend on `@mittwald/cli` and import its base commands, flags and
rendering components from the following entry points:

| Entry point               | Source                                         | Contents                                    |
| ------------------------- | ---------------------------------------------- | ------------------------------------------- |
| `@mittwald/cli`           | [`src/index.ts`](src/index.ts)                 | Base commands, common types, error handling |
| `@mittwald/cli/flags`     | [`src/api/flags.ts`](src/api/flags.ts)         | Resource ID flags, wait/SSH/container flags |
| `@mittwald/cli/headless`  | [`src/api/headless.ts`](src/api/headless.ts)   | Run commands in-process                     |
| `@mittwald/cli/rendering` | [`src/api/rendering.ts`](src/api/rendering.ts) | Process renderer and React (Ink) components |
| `@mittwald/cli/resources` | [`src/api/resources.ts`](src/api/resources.ts) | Helpers for API resources                   |

Headless runs every command that provides a public `headlessResult()` method and
does not set `static headless = false`; the base classes provide it for list,
get, exec and delete commands, and commands that need local processes, files or
SSH opt out. Hidden commands and user and dev plugins are not available.

`listHeadlessCommands()` lists available flags, including headless requirements
and static flag relationships. For example, conversation commands require
`--message`, and creating a mail address requires exactly one of `--password`,
`--random-password`, or `--forward-to`, even with an interaction handler. Flags
that access the host, such as `--message-from` and `--env-file`, are omitted and
rejected as unknown when passed to `invokeCommand()`.

List commands resolve with the data `--output json` shows, which some commands
enrich with related objects (for example `app list`); get commands resolve with
the API object. `ExecRenderBaseCommand` commands resolve with their internal
`exec()` result, and commands with their own `headlessResult()` resolve with
what that method documents. Only get results follow the API as is. The shapes of
all other results may change in any release and are not covered by semantic
versioning.

Interactive input on the host (an editor, a file or stdin) is rejected with
`HeadlessInteractionError`; pass flags instead. Without an `interaction`
handler, every confirmation, input and selection rejects with
`HeadlessInteractionError` naming the replacing flag. With a handler, the
renderer passes the question and `{ replacedBy, mask }` to `confirm`, `input` or
`select`, and a confirmation the handler declines rejects with
`HeadlessConfirmationDeclinedError`. API failures reject with
`HeadlessApiError`, which has `status`, `code`, `message` and `body`, or carry
it as the `cause` of a command's own error; they never expose the axios error.
Transport failures of the HTTP/2 logs request (a stream reset before any data, a
refused connection) reject with the Node error. With `onRequest`, redirects are
not followed, so every request that leaves the process went through it.

Headless takes the API token and user agent from the caller, ignores the
`--token` flag, the token file, `MITTWALD_API_TOKEN`, `MITTWALD_API_BASE_URL`
and the context (context files and the working directory), reads the environment
only once per process when command metadata is loaded and by axios for HTTP
proxy settings, and never fills flags from environment variables. The
`onRequest` callback is synchronous; throwing from it stops the request, and a
promise-returning callback is rejected before the request is sent.

```typescript
import { ExecRenderBaseCommand } from "@mittwald/cli";
import { projectFlags } from "@mittwald/cli/flags";
import { Success } from "@mittwald/cli/rendering";
```

These entry points are the public API of the CLI for plugins; the `exports`
field in `package.json` prevents imports of any other module. Their exports are
covered by semantic versioning, so removing or incompatibly changing one is a
breaking change. If a plugin needs something that is not exported yet, add it to
the matching entry point.

To develop a plugin against a local checkout of the CLI, link it into your
development build:

```shell
$ yarn compile
$ ./bin/run.js plugins link ../path/to/plugin
```

## Developer's handbook

### Development environment

For a development environment for this CLI, you need:

- Node.JS (>=22.12.0)
- Yarn
- 7zip + NSIS (for Windows builds)
- Docker (for building the Docker image) and
  [bats](https://bats-core.readthedocs.io) (for testing it)

When you are using an IDE that supports [devcontainers](https://containers.dev),
you can use the provided devcontainer configuration to get a development
environment with all required tools.

### Dependency Management

This project uses [Yarn](https://yarnpkg.com/) for dependency management. The
lockfile (`yarn.lock`) is automatically managed by
[Dependabot](https://docs.github.com/en/code-security/dependabot) and should not
be modified manually. See [`.github/dependabot.yml`](.github/dependabot.yml) for
the configuration that drives automated dependency updates.

When you modify `package.json` (e.g., adding or updating a dependency), you must
regenerate the lockfile:

```bash
yarn install
```

If you see CI failures with "lockfile would have been modified", your branch's
lockfile is out of sync with master. This happens when Dependabot has merged
updates to the lockfile after your branch was created. Solution: rebase your
branch onto master:

```bash
git fetch origin master
git rebase origin/master
yarn install
git push -f
```

**Edge case:** If master's lockfile is actually broken (rare), you have two
options:

1. **Wait it out** (preferred): The next Dependabot run will regenerate the
   lockfile correctly. This typically resolves within 24 hours.
2. **Manually fix** (risky): Only if you're certain about dependency resolution.
   Regenerate `yarn.lock` locally, review changes carefully, and push. Only take
   this approach if you fully understand the dependency tree and can verify the
   changes are correct.

### Implementation notes for typical commands

#### Documentation & examples

Every command should have a short description and a long description. The short
description should be a single sentence that describes the purpose of the
command. The long description should be a more detailed description of the
command and explain the purpose, usage and inner workings of the command as
necessary.

Also make use of the `examples` property to provide usage examples for the
command. These examples will be displayed as part of the command's help output.
Examples are useful to demonstrate the usage of flags and arguments, especially
for more complex commands.

#### List commands

List commands should be implemented by inheriting the `ListBaseCommand` and
implementing the abstract `getData` and `mapData` methods. Typically, you will
also want to override the `getColumns` method.

Some implementation hints regarding the table output:

- The first two columns should be the ID and Short ID columns (the latter only
  if the resource has a short ID). Make sure to set the `minWidth` property for
  both columns, as these values are not useful to the user if they are
  truncated.
- If a resource has a short ID, and the short ID can be used in place of the
  regular ID, the columns should present the short ID as the regular ID; in this
  case, the regular ID should be hidden behind the `--extended` flag.
- The last column should be the "created at" column, if the resource has a
  creation date.
- Add other columns as needed. Use the `extended` option to hide columns that
  are not relevant for the user in the default output.

You can re-use the most common column definitions, by invoking
`super.getColumns`, and extracting the columns you need from the result:

```js
const { id, shortId, createdAt } = super.getColumns(row);

return {
  id,
  shortId,
  // ... other columns
  createdAt,
};
```

Every list command should support the `--output=txt|csv|json|yaml` flags to
control the output format. This is automatically supported when inheriting from
`ListBaseCommand`.

#### Detail commands

Any kind of command that displays a single resource should inherit from
`RenderBaseCommand`. This class provides the `render` method that can be used to
render the resource in a text format. The `render` method should return a React
node that renders the resource.

Some implementation notes:

- Use the `<SingleResult>` component to render the individual attributes of the
  resource. Add multiple instances of the `<SingleResult>` component to render
  multiple sections of data for a single resource.
- Use the `<RenderJson>` component to render a JSON representation of the
  resource, if the `--output` flag is set to `json`. Currently, this needs to be
  implemented within the `render` method.

#### Mutating commands

Mutating commands (like `create`, `update` or any more specialized commands)
should inherit from the `ExecRenderBaseCommand`, which can be used to visualize
the progress of long-running processes.

The `ExecRenderBaseCommand` requires you to define a result data type, which
will be printed to stdout when the command completes successfully and JSON
output is required.

Some implementation notes:

- Use the `ProcessRenderer` class (to be instantiated with the
  `makeProcessRenderer` function) to render the progress of the process; the
  class also offers an option to prompt additional/missing input data from the
  user.
- Wrap each long-running operation (API calls, especially when you need to poll
  the results) into its own separate process step.

#### Delete commands

Implement delete commands by inheriting from the `DeleteBaseCommand`. This class
will automatically prompt the user if they want to delete the resource, and will
also handle the case where the user aborts the deletion.

### Contexts

Oftentimes, commands are executed in the context of a certain resource, like an
organization, a project or a server. For the most common of these contexts, we
provide functions to retrieve the respective context. These functions are:

- `withProjectId`
- `withOrganizationId`
- `withServerId`
- `withAppInstallationId`
- `withStackId`
- possibly more to come

Using these functions typically requires providing an argument or a flag to the
respective command that can be used to specify the respective context ID, when
it can not be retrieved by any other means:

```ts
import { projectFlags } from "./flags";
import { ExtendedBaseCommand } from "./ExtendedBaseCommand";

class MyCommand extends ExtendedBaseCommand<typeof MyCommand> {
  static flags = {
    ...projectFlags,
  };
}
```

### Inputs/Outputs

Use flags and arguments to model inputs. Follow the following guidelines when
defining flags and arguments.

#### Flags vs arguments

- Use flags for optional inputs
- Use arguments for required inputs; commands that affect an existing resource
  should accept that resource's ID as the first argument.

#### Naming conventions

Both flags and arguments should be named in `kebab-case`.

#### Use specialized unit data types when possible

When defining flags or arguments, use specialized unit data types when possible.
Currently, the following specialized unit data types are available for defining
flags:

- `ByteQuantity.flag` can be used to define flags that accept byte quantities
  (e.g. `--size=1G` or `--size=1024M`)
- `Duration.relativeFlag` and `Duration.absoluteFlag` can be used to define
  flags that accept durations (e.g. `--timeout=1h` or `--timeout=3600s`). The
  difference between the two types is that `relativeFlag` will map to a
  `Duration` type, whereas `absoluteFlag` will map to a `Date` type (with the
  specified duration added to the current date).

## Contributing

### Running your changes locally

To run the CLI with your changes, you have multiple options:

- Run the dev runnable in your console:
  ```shell
  > bin/dev.js
  # example
  > bin/dev.js context get
  ```
  This is slow, since it complies TypeScript code on the fly with `tsx`.
- Run the prebuilt js runnable in your console:
  ```shell
  > bin/run.js
  # example
  > bin/run.js context get
  ```
  Faster than `dev` but `yarn compile` must be called manually first and after
  each change.

### Creating a pull request

- If feasible, create unit tests for your changes. Run them with
  `yarn test:unit`.
- If you change the Docker image, build it as `mittwald/cli:testing` and run
  `bats docker/test` (set `MW_IMAGE` to test another tag).
- Make sure the code is formatted and fulfills linter rules. Run `yarn format`
  to autoformat code and `yarn lint` to run linter.
- Generate docs and readme changes using `yarn generate:readme`.
- Create a pull request. Explain your changes; ideally, you should link to a
  ticket.
