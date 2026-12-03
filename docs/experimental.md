`mw experimental`
=================

Experimental features, which are not considered stable yet and might change without a major version bump

* [`mw experimental deploy`](#mw-experimental-deploy)

## `mw experimental deploy`

Deprecated: use "mw zerodeploy run" from the zerodeploy plugin instead.

```
USAGE
  $ mw experimental deploy

DESCRIPTION
  Deprecated: use "mw zerodeploy run" from the zerodeploy plugin instead.

  This command has moved to the zerodeploy plugin and no longer deploys anything. To build the application in the
  current directory and deploy it as a container, install the plugin with "mw plugins install zerodeploy" and use "mw
  zerodeploy run" instead; it accepts the same flags.

  The command exits with a non-zero exit code, so that scripts that still use it fail instead of silently skipping the
  deployment.
```

