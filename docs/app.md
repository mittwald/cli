`mw app`
========

Manage apps, and app installations in your projects

* [`mw app auto-update disable [INSTALLATION-ID]`](#mw-app-auto-update-disable-installation-id)
* [`mw app auto-update enable [INSTALLATION-ID]`](#mw-app-auto-update-enable-installation-id)
* [`mw app copy [INSTALLATION-ID]`](#mw-app-copy-installation-id)
* [`mw app create node`](#mw-app-create-node)
* [`mw app create php`](#mw-app-create-php)
* [`mw app create php-worker`](#mw-app-create-php-worker)
* [`mw app create python`](#mw-app-create-python)
* [`mw app create static`](#mw-app-create-static)
* [`mw app database link [INSTALLATION-ID]`](#mw-app-database-link-installation-id)
* [`mw app database replace [INSTALLATION-ID]`](#mw-app-database-replace-installation-id)
* [`mw app database unlink [INSTALLATION-ID]`](#mw-app-database-unlink-installation-id)
* [`mw app dependency list`](#mw-app-dependency-list)
* [`mw app dependency update [INSTALLATION-ID]`](#mw-app-dependency-update-installation-id)
* [`mw app dependency versions SYSTEMSOFTWARE`](#mw-app-dependency-versions-systemsoftware)
* [`mw app download [INSTALLATION-ID]`](#mw-app-download-installation-id)
* [`mw app exec COMMAND`](#mw-app-exec-command)
* [`mw app get [INSTALLATION-ID]`](#mw-app-get-installation-id)
* [`mw app install contao`](#mw-app-install-contao)
* [`mw app install joomla`](#mw-app-install-joomla)
* [`mw app install matomo`](#mw-app-install-matomo)
* [`mw app install nextcloud`](#mw-app-install-nextcloud)
* [`mw app install shopware5`](#mw-app-install-shopware5)
* [`mw app install shopware6`](#mw-app-install-shopware6)
* [`mw app install typo3`](#mw-app-install-typo3)
* [`mw app install wordpress`](#mw-app-install-wordpress)
* [`mw app list`](#mw-app-list)
* [`mw app list-upgrade-candidates [INSTALLATION-ID]`](#mw-app-list-upgrade-candidates-installation-id)
* [`mw app open [INSTALLATION-ID]`](#mw-app-open-installation-id)
* [`mw app ssh [INSTALLATION-ID]`](#mw-app-ssh-installation-id)
* [`mw app staging create [INSTALLATION-ID]`](#mw-app-staging-create-installation-id)
* [`mw app staging detach [INSTALLATION-ID]`](#mw-app-staging-detach-installation-id)
* [`mw app staging list`](#mw-app-staging-list)
* [`mw app staging promote [INSTALLATION-ID]`](#mw-app-staging-promote-installation-id)
* [`mw app uninstall [INSTALLATION-ID]`](#mw-app-uninstall-installation-id)
* [`mw app update [INSTALLATION-ID]`](#mw-app-update-installation-id)
* [`mw app upgrade [INSTALLATION-ID]`](#mw-app-upgrade-installation-id)
* [`mw app upload [INSTALLATION-ID]`](#mw-app-upload-installation-id)
* [`mw app version-info APP VERSION`](#mw-app-version-info-app-version)
* [`mw app versions [APP]`](#mw-app-versions-app)

## `mw app auto-update disable [INSTALLATION-ID]`

Deactivate automatic updates for an app installation

```
USAGE
  $ mw app auto-update disable [INSTALLATION-ID] [--token <value>] [-q] [-p <value>] [--all] [-f]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -f, --force               do not ask for confirmation (only used with --all).
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the
                            context
  -q, --quiet               suppress process output and only display a machine-readable summary
      --all                 deactivate automatic updates for all app installations in the project

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

EXAMPLES
  Deactivate automatic updates for an app installation

    $ mw app auto-update disable a-XXXXXX

  Deactivate automatic updates for all app installations in a project

    $ mw app auto-update disable --all --force

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```


## `mw app auto-update enable [INSTALLATION-ID]`

Activate automatic updates for an app installation

```
USAGE
  $ mw app auto-update enable [INSTALLATION-ID] [--token <value>] [-q] [-p <value>] [--all | -w] [-f] [--create-backup]
    [--wait-timeout <value>]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -f, --force                 do not ask for confirmation.
  -p, --project-id=<value>    ID or short ID of a project; this flag is optional if a default project is set in the
                              context
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --all                   activate automatic updates for all app installations in the project
      --[no-]create-backup    create a project backup before installing a pending update.
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Activate automatic updates for an app installation

  Automatic updates install new versions of an app within an update range that mittwald defines per app version (for
  example, patch updates only). They run after the daily backup of the project. Plugins, themes and extensions are not
  updated.

  If an update within the update range is already pending, activating automatic updates installs it right away and
  without a preceding backup. In that case, this command asks for confirmation (use --force to skip it) and creates a
  project backup first (use --no-create-backup to skip it).

  This command also activates automatic updates again after they were stopped because an update failed.

EXAMPLES
  Activate automatic updates for an app installation

    $ mw app auto-update enable a-XXXXXX

  Activate automatic updates for all app installations in a project

    $ mw app auto-update enable --all

  Activate automatic updates without a backup and without confirmation

    $ mw app auto-update enable a-XXXXXX --no-create-backup --force

FLAG DESCRIPTIONS
  -f, --force  do not ask for confirmation.

    When an update within the update range is pending, activating automatic updates installs it right away; this flag
    skips the confirmation for that.

  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --all  activate automatic updates for all app installations in the project

    Activates automatic updates for every app installation in the project that supports them and does not have them
    activated yet. The affected app installations and pending updates are listed before a single confirmation; if at
    least one update is pending, a single project backup is created before the first activation.

  --[no-]create-backup  create a project backup before installing a pending update.

    When an update within the update range is pending, activating automatic updates installs it right away and without
    the daily backup that precedes regular automatic updates. Unless this flag is negated, a project backup (kept for 7
    days) is created and awaited before automatic updates are activated. If no update is pending, no backup is created.
```


## `mw app copy [INSTALLATION-ID]`

Copy an app within a project

```
USAGE
  $ mw app copy [INSTALLATION-ID] --description <value> [--token <value>] [-q] [--install-path <value>]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -q, --quiet                 suppress process output and only display a machine-readable summary
      --description=<value>   (required) set a description for the new app installation
      --install-path=<value>  set the installation path for the new app installation; if omitted, this will default to
                              an autogenerated directory name

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Copy an app within a project

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```


## `mw app create node`

Creates new custom Node.js installation.

```
USAGE
  $ mw app create node [--token <value>] [-p <value>] [-q] [--site-title <value>] [--entrypoint <value>] [--set
    <value>...] [-w] [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context        update the CLI context to use the newly created app installation
  -p, --project-id=<value>    ID or short ID of a project; this flag is optional if a default project is set in the
                              context
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --entrypoint=<value>    [default: yarn start] the command that should be used to start your custom Node.js
                              application.
      --install-path=<value>  the installation path of your custom Node.js application
      --set=<value>...        pin a system software (such as the custom Node.js runtime) to a specific version.
      --site-title=<value>    site title for your custom Node.js installation.
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new custom Node.js installation.

EXAMPLES
  Create a Node.js app pinned to the latest 18.x release

    $ mw app create node --set node=~18

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --entrypoint=<value>  the command that should be used to start your custom Node.js application.

    This is the command that should be used to start your application; the app is required to run in the foreground, and
    to listen on the port specified by the PORT environment variable.

  --install-path=<value>  the installation path of your custom Node.js application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --set=<value>...  pin a system software (such as the custom Node.js runtime) to a specific version.

    The format is <dependency>=<version>, where <dependency> is the name of the system software (use the "mw app
    dependency list" command to get a list of available dependencies) and <version> is a semver constraint.
    If unspecified, the newest available version of each system software is used. This flag may be specified multiple
    times to pin multiple dependencies.

  --site-title=<value>  site title for your custom Node.js installation.

    The site title for this custom Node.js installation. It is also the title shown in the app overview in the mStudio
    and the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished
```


## `mw app create php`

Creates new custom PHP installation.

```
USAGE
  $ mw app create php --document-root <value> [--token <value>] [-p <value>] [-q] [--site-title <value>] [--set
    <value>...] [-w] [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context         update the CLI context to use the newly created app installation
  -p, --project-id=<value>     ID or short ID of a project; this flag is optional if a default project is set in the
                               context
  -q, --quiet                  suppress process output and only display a machine-readable summary
  -w, --wait                   wait for the resource to be ready.
      --document-root=<value>  (required) [default: /] the document root from which your custom PHP will be served
                               (relative to the installation path)
      --install-path=<value>   the installation path of your custom PHP application
      --set=<value>...         pin a system software (such as the custom PHP runtime) to a specific version.
      --site-title=<value>     site title for your custom PHP installation.
      --wait-timeout=<value>   [default: 600s] the duration to wait for the resource to be ready (common units like
                               'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new custom PHP installation.

EXAMPLES
  Create a PHP app pinned to the latest PHP 8.3 release

    $ mw app create php --document-root /public --set php=~8.3

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --document-root=<value>

    the document root from which your custom PHP will be served (relative to the installation path)

    This is the document root from which the files of your application will be served by the web server. This directory
    is specified relative to the installation path.

  --install-path=<value>  the installation path of your custom PHP application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --set=<value>...  pin a system software (such as the custom PHP runtime) to a specific version.

    The format is <dependency>=<version>, where <dependency> is the name of the system software (use the "mw app
    dependency list" command to get a list of available dependencies) and <version> is a semver constraint.
    If unspecified, the newest available version of each system software is used. This flag may be specified multiple
    times to pin multiple dependencies.

  --site-title=<value>  site title for your custom PHP installation.

    The site title for this custom PHP installation. It is also the title shown in the app overview in the mStudio and
    the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished
```


## `mw app create php-worker`

Creates new PHP worker installation.

```
USAGE
  $ mw app create php-worker [--token <value>] [-p <value>] [-q] [--entrypoint <value>] [--site-title <value>] [--set
    <value>...] [-w] [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context        update the CLI context to use the newly created app installation
  -p, --project-id=<value>    ID or short ID of a project; this flag is optional if a default project is set in the
                              context
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --entrypoint=<value>    the command that should be used to start your PHP worker application.
      --install-path=<value>  the installation path of your PHP worker application
      --set=<value>...        pin a system software (such as the PHP worker runtime) to a specific version.
      --site-title=<value>    site title for your PHP worker installation.
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new PHP worker installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --entrypoint=<value>  the command that should be used to start your PHP worker application.

    This is the command that should be used to start your application; the app is required to run in the foreground, and
    to listen on the port specified by the PORT environment variable.

  --install-path=<value>  the installation path of your PHP worker application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --set=<value>...  pin a system software (such as the PHP worker runtime) to a specific version.

    The format is <dependency>=<version>, where <dependency> is the name of the system software (use the "mw app
    dependency list" command to get a list of available dependencies) and <version> is a semver constraint.
    If unspecified, the newest available version of each system software is used. This flag may be specified multiple
    times to pin multiple dependencies.

  --site-title=<value>  site title for your PHP worker installation.

    The site title for this PHP worker installation. It is also the title shown in the app overview in the mStudio and
    the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished
```


## `mw app create python`

Creates new custom python site installation.

```
USAGE
  $ mw app create python [--token <value>] [-p <value>] [-q] [--site-title <value>] [--entrypoint <value>] [--set
    <value>...] [-w] [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context        update the CLI context to use the newly created app installation
  -p, --project-id=<value>    ID or short ID of a project; this flag is optional if a default project is set in the
                              context
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --entrypoint=<value>    the command that should be used to start your custom python site application.
      --install-path=<value>  the installation path of your custom python site application
      --set=<value>...        pin a system software (such as the custom python site runtime) to a specific version.
      --site-title=<value>    site title for your custom python site installation.
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new custom python site installation.

EXAMPLES
  Create a Python app pinned to the latest 3.11 release

    $ mw app create python --set python=~3.11

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --entrypoint=<value>  the command that should be used to start your custom python site application.

    This is the command that should be used to start your application; the app is required to run in the foreground, and
    to listen on the port specified by the PORT environment variable.

  --install-path=<value>  the installation path of your custom python site application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --set=<value>...  pin a system software (such as the custom python site runtime) to a specific version.

    The format is <dependency>=<version>, where <dependency> is the name of the system software (use the "mw app
    dependency list" command to get a list of available dependencies) and <version> is a semver constraint.
    If unspecified, the newest available version of each system software is used. This flag may be specified multiple
    times to pin multiple dependencies.

  --site-title=<value>  site title for your custom python site installation.

    The site title for this custom python site installation. It is also the title shown in the app overview in the
    mStudio and the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished
```


## `mw app create static`

Creates new custom static site installation.

```
USAGE
  $ mw app create static --document-root <value> [--token <value>] [-p <value>] [-q] [--site-title <value>] [-w]
    [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context         update the CLI context to use the newly created app installation
  -p, --project-id=<value>     ID or short ID of a project; this flag is optional if a default project is set in the
                               context
  -q, --quiet                  suppress process output and only display a machine-readable summary
  -w, --wait                   wait for the resource to be ready.
      --document-root=<value>  (required) [default: /] the document root from which your custom static site will be
                               served (relative to the installation path)
      --install-path=<value>   the installation path of your custom static site application
      --site-title=<value>     site title for your custom static site installation.
      --wait-timeout=<value>   [default: 600s] the duration to wait for the resource to be ready (common units like
                               'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new custom static site installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --document-root=<value>

    the document root from which your custom static site will be served (relative to the installation path)

    This is the document root from which the files of your application will be served by the web server. This directory
    is specified relative to the installation path.

  --install-path=<value>  the installation path of your custom static site application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --site-title=<value>  site title for your custom static site installation.

    The site title for this custom static site installation. It is also the title shown in the app overview in the
    mStudio and the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished
```


## `mw app database link [INSTALLATION-ID]`

Link a database to an app installation.

```
USAGE
  $ mw app database link [INSTALLATION-ID] --database-id <value> --purpose primary|cache|custom --admin-user-id <value>
    [--token <value>] [-q]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -q, --quiet                  suppress process output and only display a machine-readable summary
      --admin-user-id=<value>  (required) the ID of the database user to link as the administrative user.
      --database-id=<value>    (required) the ID or name of the database to link to the app installation.
      --purpose=<option>       (required) [default: primary] the purpose the database serves for the app installation.
                               <options: primary|cache|custom>

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Link a database to an app installation.

  Creates a linkage between an app installation and an existing database, so the app can use it for the given purpose.

EXAMPLES
  Link a database as the primary database of an app

    $ mw app database link a-XXXXXX --database-id my-database --admin-user-id dbu-XXXXXX

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-user-id=<value>  the ID of the database user to link as the administrative user.

    The ID of the database user that should be used as the administrative ('admin') user for the linked database.

  --database-id=<value>  the ID or name of the database to link to the app installation.

    The ID (UUID) or name of an existing database that should be linked to the app installation. When a name is given,
    it is resolved against the databases of the app installation's project.

  --purpose=primary|cache|custom  the purpose the database serves for the app installation.

    Describes how the app installation uses the linked database. Must be one of 'primary', 'cache' or 'custom'.
```


## `mw app database replace [INSTALLATION-ID]`

Replace the database linked to an app installation.

```
USAGE
  $ mw app database replace [INSTALLATION-ID] --new-database-id <value> --admin-user-id <value> [--token <value>] [-q]
    [--purpose primary|cache|custom]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -q, --quiet                    suppress process output and only display a machine-readable summary
      --admin-user-id=<value>    (required) the ID of the database user to link as the administrative user.
      --new-database-id=<value>  (required) the ID or name of the database to link instead.
      --purpose=<option>         the purpose of the linked database to act on.
                                 <options: primary|cache|custom>

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Replace the database linked to an app installation.

  Replaces the database that is currently linked to an app installation with another one, keeping the same purpose. The
  currently linked database is determined automatically.

EXAMPLES
  Replace the linked database of an app installation

    $ mw app database replace a-XXXXXX --new-database-id my-new-database --admin-user-id dbu-XXXXXX

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-user-id=<value>  the ID of the database user to link as the administrative user.

    The ID of the database user that should be used as the administrative ('admin') user for the linked database.

  --new-database-id=<value>  the ID or name of the database to link instead.

    The ID (UUID) or name of the database that should replace the currently linked database. When a name is given, it is
    resolved against the databases of the app installation's project.

  --purpose=primary|cache|custom  the purpose of the linked database to act on.

    Selects which linked database to act on by its purpose ('primary', 'cache' or 'custom'). Only needed when the app
    installation has more than one linked database.
```


## `mw app database unlink [INSTALLATION-ID]`

Unlink a database from an app installation.

```
USAGE
  $ mw app database unlink [INSTALLATION-ID] [--token <value>] [-q] [-f] [--purpose primary|cache|custom]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -f, --force             do not ask for confirmation
  -q, --quiet             suppress process output and only display a machine-readable summary
      --purpose=<option>  the purpose of the linked database to act on.
                          <options: primary|cache|custom>

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Unlink a database from an app installation.

  Removes the linkage between an app installation and its database. The currently linked database is determined
  automatically; the database itself is not deleted.

EXAMPLES
  Unlink the database from an app installation

    $ mw app database unlink a-XXXXXX

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --purpose=primary|cache|custom  the purpose of the linked database to act on.

    Selects which linked database to act on by its purpose ('primary', 'cache' or 'custom'). Only needed when the app
    installation has more than one linked database.
```


## `mw app dependency list`

Get all available dependencies

```
USAGE
  $ mw app dependency list -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header] [--no-truncate]
    [--no-relative-dates] [--csv-separator ,|;]

FLAGS
  -o, --output=<option>         (required) [default: txt] output in a more machine friendly format
                                <options: txt|json|yaml|csv|tsv>
  -x, --extended                show extended information
      --csv-separator=<option>  [default: ,] separator for CSV output (only relevant for CSV output)
                                <options: ,|;>
      --no-header               hide table header
      --no-relative-dates       show dates in absolute format, not relative (only relevant for txt output)
      --no-truncate             do not truncate output (only relevant for txt output)

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Get all available dependencies
```


## `mw app dependency update [INSTALLATION-ID]`

Update the dependencies of an app

```
USAGE
  $ mw app dependency update [INSTALLATION-ID] --set <value>... [--token <value>] [-q] [--update-policy
    none|inheritedFromApp|patchLevel|all]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -q, --quiet                   suppress process output and only display a machine-readable summary
      --set=<value>...          (required) set a dependency to a specific version
      --update-policy=<option>  (deprecated) set the update policy for the configured dependencies
                                <options: none|inheritedFromApp|patchLevel|all>

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

EXAMPLES
  Update Node.js version to newest available from the 18.x branch

    $ mw app dependency update $APP_ID --set node=~18

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --set=<value>...  set a dependency to a specific version

    The format is <dependency>=<version>, where <dependency> is the name of the dependency (use the "mw app dependency
    list" command to get a list of available dependencies) and <version> is a semver constraint.

    This flag may be specified multiple times to update multiple dependencies.

  --update-policy=none|inheritedFromApp|patchLevel|all

    (deprecated) set the update policy for the configured dependencies

    The update policy is deprecated and has no effect; its value is ignored. Use the "mw app auto-update" commands to
    manage automatic updates of an app.
```


## `mw app dependency versions SYSTEMSOFTWARE`

Get all available versions of a particular dependency

```
USAGE
  $ mw app dependency versions SYSTEMSOFTWARE -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header] [--no-truncate]
    [--no-relative-dates] [--csv-separator ,|;]

ARGUMENTS
  SYSTEMSOFTWARE  name of the systemsoftware for which to list versions

FLAGS
  -o, --output=<option>         (required) [default: txt] output in a more machine friendly format
                                <options: txt|json|yaml|csv|tsv>
  -x, --extended                show extended information
      --csv-separator=<option>  [default: ,] separator for CSV output (only relevant for CSV output)
                                <options: ,|;>
      --no-header               hide table header
      --no-relative-dates       show dates in absolute format, not relative (only relevant for txt output)
      --no-truncate             do not truncate output (only relevant for txt output)

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Get all available versions of a particular dependency
```


## `mw app download [INSTALLATION-ID]`

Download the filesystem of an app within a project to your local machine

```
USAGE
  $ mw app download [INSTALLATION-ID] --target <value> [--token <value>] [-q] [--ssh-user <value>]
    [--ssh-identity-file <value>] [--exclude <value>...] [--dry-run] [--delete] [--remote-sub-directory <value>]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -q, --quiet                         suppress process output and only display a machine-readable summary
      --delete                        delete local files that are not present on the server
      --dry-run                       do not actually download the app installation
      --exclude=<value>...            [default: ] exclude files matching the given pattern
      --remote-sub-directory=<value>  specify a sub-directory within the app installation to download
      --target=<value>                (required) target directory to download the app installation to

SSH CONNECTION FLAGS
  --ssh-identity-file=<value>  [env: MITTWALD_SSH_IDENTITY_FILE] the SSH identity file (private key) to use for public
                               key authentication.
  --ssh-user=<value>           [env: MITTWALD_SSH_USER] override the SSH user to connect with; if omitted, your own user
                               will be used

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Download the filesystem of an app within a project to your local machine

  This command downloads the filesystem of an app installation to your local machine via rsync.

  For this, rsync needs to be installed on your system.

  This command relies on connecting to your hosting environment via SSH. For this, it will use your systems SSH client
  under the hood, and will respect your SSH configuration in ~/.ssh/config.

  An exception to this is the 'User' configuration, which will be overridden by this command to either your
  authenticated mStudio user or the user specified with the --ssh-user flag.

  See https://linux.die.net/man/5/ssh_config for a reference on the configuration file.

  This command will also look for a file named .mw-rsync-filter in the current directory and use it as a filter file for
  rsync. Have a look at https://manpages.ubuntu.com/manpages/noble/en/man1/rsync.1.html#filter%20rules for more
  information on how to write filter rules.

EXAMPLES
  Download entire app to current working directory

    $ mw app download --target .

  Download only shared dir from a deployer-managed app

    $ mw app download --remote-sub-directory=shared --target .

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --remote-sub-directory=<value>  specify a sub-directory within the app installation to download

    This is particularly useful when you only want to download a specific sub-directory of the app installation, for
    example when you are using a deployment tool that manages the app installation directory itself, and you only want
    to download exempt files, like environment specific configuration files or user data. For example, if you want to
    download from "/html/my-app-XXXXX/config", set "--remote-sub-directory=config".

  --ssh-identity-file=<value>  the SSH identity file (private key) to use for public key authentication.

    The SSH identity file to use for the connection. This file should contain an SSH private key and will be used to
    authenticate the connection to the server.

    You can also set this value by setting the MITTWALD_SSH_IDENTITY_FILE environment variable.

  --ssh-user=<value>  override the SSH user to connect with; if omitted, your own user will be used

    This flag can be used to override the SSH user that is used for a connection; be default, your own personal user
    will be used for this.

    You can also set this value by setting the MITTWALD_SSH_USER environment variable.
```


## `mw app exec COMMAND`

Execute a command in an app installation via SSH non-interactively.

```
USAGE
  $ mw app exec COMMAND [--token <value>] [--ssh-user <value>] [--ssh-identity-file <value>] [-i <value>] [-w
    <value>] [-e <value>...] [-q]

ARGUMENTS
  COMMAND  Command to execute in the app installation

FLAGS
  -e, --env=<value>...           environment variables to set for the command (format: KEY=VALUE)
  -i, --installation-id=<value>  ID or short ID of an app installation; this flag is optional if a default app
                                 installation is set in the context
  -q, --quiet                    disable informational output, only show command results
  -w, --workdir=<value>          working directory where the command will be executed

SSH CONNECTION FLAGS
  --ssh-identity-file=<value>  [env: MITTWALD_SSH_IDENTITY_FILE] the SSH identity file (private key) to use for public
                               key authentication.
  --ssh-user=<value>           [env: MITTWALD_SSH_USER] override the SSH user to connect with; if omitted, your own user
                               will be used

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Execute a command in an app installation via SSH non-interactively.

  This command relies on connecting to your hosting environment via SSH. For this, it will use your systems SSH client
  under the hood, and will respect your SSH configuration in ~/.ssh/config.

  An exception to this is the 'User' configuration, which will be overridden by this command to either your
  authenticated mStudio user or the user specified with the --ssh-user flag.

  See https://linux.die.net/man/5/ssh_config for a reference on the configuration file.

FLAG DESCRIPTIONS
  -i, --installation-id=<value>

    ID or short ID of an app installation; this flag is optional if a default app installation is set in the context

    May contain a short ID or a full ID of an app installation; you can also use the "mw context set
    --installation-id=<VALUE>" command to persistently set a default app installation for all commands that accept this
    flag.

  --ssh-identity-file=<value>  the SSH identity file (private key) to use for public key authentication.

    The SSH identity file to use for the connection. This file should contain an SSH private key and will be used to
    authenticate the connection to the server.

    You can also set this value by setting the MITTWALD_SSH_IDENTITY_FILE environment variable.

  --ssh-user=<value>  override the SSH user to connect with; if omitted, your own user will be used

    This flag can be used to override the SSH user that is used for a connection; be default, your own personal user
    will be used for this.

    You can also set this value by setting the MITTWALD_SSH_USER environment variable.
```


## `mw app get [INSTALLATION-ID]`

Get details about an app installation

```
USAGE
  $ mw app get [INSTALLATION-ID] [--token <value>] [-o txt|json]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -o, --output=<option>  [default: txt] The output format to use; use 'txt' for a human readable text representation,
                         and 'json' for a machine-readable JSON representation.
                         <options: txt|json>

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Get details about an app installation
```


## `mw app install contao`

Creates new Contao installation.

```
USAGE
  $ mw app install contao --version <value> [--token <value>] [-p <value>] [-q] [--host <value>] [--admin-firstname
    <value>] [--admin-user <value>] [--admin-email <value>] [--admin-pass <value>] [--admin-lastname <value>]
    [--site-title <value>] [--auto-updates] [-w] [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context           update the CLI context to use the newly created app installation
  -p, --project-id=<value>       ID or short ID of a project; this flag is optional if a default project is set in the
                                 context
  -q, --quiet                    suppress process output and only display a machine-readable summary
  -w, --wait                     wait for the resource to be ready.
      --admin-email=<value>      email address of your administrator user.
      --admin-firstname=<value>  first name of your administrator user.
      --admin-lastname=<value>   Lastname of your administrator user.
      --admin-pass=<value>       password of your administrator user.
      --admin-user=<value>       Username for your administrator user.
      --auto-updates             activate automatic updates for your Contao installation.
      --host=<value>             host to initially configure your Contao installation with; needs to be created
                                 separately.
      --install-path=<value>     the installation path of your Contao application
      --site-title=<value>       site title for your Contao installation.
      --version=<value>          (required) [default: latest] version of Contao to be installed.
      --wait-timeout=<value>     [default: 600s] the duration to wait for the resource to be ready (common units like
                                 'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new Contao installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-email=<value>  email address of your administrator user.

    email address that will be used for the first administrator user that is created during the Contao installation.
    If unspecified, email address of your mStudio account will be used. This email address can be changed after the
    installation is finished.

  --admin-firstname=<value>  first name of your administrator user.

    The first name that will be used for the first administrator user that is created during the Contao installation.
    If unspecified, the first name of your mStudio user will be used. This value can be changed after the installation
    is finished.

  --admin-lastname=<value>  Lastname of your administrator user.

    The last name that will be used for the first administrator user that is created during the Contao installation.
    If unspecified, the last name of your mStudio user will be used. This value can be changed after the installation is
    finished.

  --admin-pass=<value>  password of your administrator user.

    The password that will be used for the first administrator user that is created during the Contao installation.
    The password must satisfy the platform's password-complexity policy, which may vary depending on the application; a
    password that is too weak (for example too short, or missing a mix of character types) may be rejected by the API.
    If unspecified, a random secure password will be generated and printed to stdout. This password can be changed after
    the installation is finished

  --admin-user=<value>  Username for your administrator user.

    Username of the first administrator user which will be created during the Contao installation.
    If unspecified, an adequate username will be generated.
    After the installation is finished, the username can be changed and additional administrator users can be created.

  --auto-updates  activate automatic updates for your Contao installation.

    Automatic updates install new versions of Contao within the update range that mittwald defines for the installed
    version. If you install an older version with --version and a newer version within the update range is available, it
    is installed automatically after the installation.
    New installations start with automatic updates activated if the app supports them, even if this flag is unspecified.
    If it is specified, the command fails for apps that do not support automatic updates. Use the "mw app auto-update
    disable" command to deactivate automatic updates after the installation.

  --host=<value>  host to initially configure your Contao installation with; needs to be created separately.

    Specify a host which will be used during the installation and as an initial host for the Contao configuration.
    If unspecified, the default host for the given project will be used.
    This does not change the target of the used host and can be changed later by configuring the host and your Contao
    installation.

  --install-path=<value>  the installation path of your Contao application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --site-title=<value>  site title for your Contao installation.

    The site title for this Contao installation. It is also the title shown in the app overview in the mStudio and the
    CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished

  --version=<value>  version of Contao to be installed.

    Specify the version in which your Contao will be installed.
    If unspecified, the Contao will be installed in the latest available version.
```


## `mw app install joomla`

Creates new Joomla! installation.

```
USAGE
  $ mw app install joomla --version <value> [--token <value>] [-p <value>] [-q] [--host <value>] [--admin-user <value>]
    [--admin-email <value>] [--admin-pass <value>] [--admin-firstname <value>] [--admin-lastname <value>] [--site-title
    <value>] [--auto-updates] [-w] [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context           update the CLI context to use the newly created app installation
  -p, --project-id=<value>       ID or short ID of a project; this flag is optional if a default project is set in the
                                 context
  -q, --quiet                    suppress process output and only display a machine-readable summary
  -w, --wait                     wait for the resource to be ready.
      --admin-email=<value>      email address of your administrator user.
      --admin-firstname=<value>  first name of your administrator user.
      --admin-lastname=<value>   Lastname of your administrator user.
      --admin-pass=<value>       password of your administrator user.
      --admin-user=<value>       Username for your administrator user.
      --auto-updates             activate automatic updates for your Joomla! installation.
      --host=<value>             host to initially configure your Joomla! installation with; needs to be created
                                 separately.
      --install-path=<value>     the installation path of your Joomla! application
      --site-title=<value>       site title for your Joomla! installation.
      --version=<value>          (required) [default: latest] version of Joomla! to be installed.
      --wait-timeout=<value>     [default: 600s] the duration to wait for the resource to be ready (common units like
                                 'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new Joomla! installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-email=<value>  email address of your administrator user.

    email address that will be used for the first administrator user that is created during the Joomla! installation.
    If unspecified, email address of your mStudio account will be used. This email address can be changed after the
    installation is finished.

  --admin-firstname=<value>  first name of your administrator user.

    The first name that will be used for the first administrator user that is created during the Joomla! installation.
    If unspecified, the first name of your mStudio user will be used. This value can be changed after the installation
    is finished.

  --admin-lastname=<value>  Lastname of your administrator user.

    The last name that will be used for the first administrator user that is created during the Joomla! installation.
    If unspecified, the last name of your mStudio user will be used. This value can be changed after the installation is
    finished.

  --admin-pass=<value>  password of your administrator user.

    The password that will be used for the first administrator user that is created during the Joomla! installation.
    The password must satisfy the platform's password-complexity policy, which may vary depending on the application; a
    password that is too weak (for example too short, or missing a mix of character types) may be rejected by the API.
    If unspecified, a random secure password will be generated and printed to stdout. This password can be changed after
    the installation is finished

  --admin-user=<value>  Username for your administrator user.

    Username of the first administrator user which will be created during the Joomla! installation.
    If unspecified, an adequate username will be generated.
    After the installation is finished, the username can be changed and additional administrator users can be created.

  --auto-updates  activate automatic updates for your Joomla! installation.

    Automatic updates install new versions of Joomla! within the update range that mittwald defines for the installed
    version. If you install an older version with --version and a newer version within the update range is available, it
    is installed automatically after the installation.
    New installations start with automatic updates activated if the app supports them, even if this flag is unspecified.
    If it is specified, the command fails for apps that do not support automatic updates. Use the "mw app auto-update
    disable" command to deactivate automatic updates after the installation.

  --host=<value>  host to initially configure your Joomla! installation with; needs to be created separately.

    Specify a host which will be used during the installation and as an initial host for the Joomla! configuration.
    If unspecified, the default host for the given project will be used.
    This does not change the target of the used host and can be changed later by configuring the host and your Joomla!
    installation.

  --install-path=<value>  the installation path of your Joomla! application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --site-title=<value>  site title for your Joomla! installation.

    The site title for this Joomla! installation. It is also the title shown in the app overview in the mStudio and the
    CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished

  --version=<value>  version of Joomla! to be installed.

    Specify the version in which your Joomla! will be installed.
    If unspecified, the Joomla! will be installed in the latest available version.
```


## `mw app install matomo`

Creates new Matomo installation.

```
USAGE
  $ mw app install matomo --version <value> [--token <value>] [-p <value>] [-q] [--host <value>] [--admin-user <value>]
    [--admin-email <value>] [--admin-pass <value>] [--site-title <value>] [--auto-updates] [-w] [--wait-timeout <value>]
    [--install-path <value>] [-c]

FLAGS
  -c, --update-context        update the CLI context to use the newly created app installation
  -p, --project-id=<value>    ID or short ID of a project; this flag is optional if a default project is set in the
                              context
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --admin-email=<value>   email address of your administrator user.
      --admin-pass=<value>    password of your administrator user.
      --admin-user=<value>    Username for your administrator user.
      --auto-updates          activate automatic updates for your Matomo installation.
      --host=<value>          host to initially configure your Matomo installation with; needs to be created separately.
      --install-path=<value>  the installation path of your Matomo application
      --site-title=<value>    site title for your Matomo installation.
      --version=<value>       (required) [default: latest] version of Matomo to be installed.
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new Matomo installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-email=<value>  email address of your administrator user.

    email address that will be used for the first administrator user that is created during the Matomo installation.
    If unspecified, email address of your mStudio account will be used. This email address can be changed after the
    installation is finished.

  --admin-pass=<value>  password of your administrator user.

    The password that will be used for the first administrator user that is created during the Matomo installation.
    The password must satisfy the platform's password-complexity policy, which may vary depending on the application; a
    password that is too weak (for example too short, or missing a mix of character types) may be rejected by the API.
    If unspecified, a random secure password will be generated and printed to stdout. This password can be changed after
    the installation is finished

  --admin-user=<value>  Username for your administrator user.

    Username of the first administrator user which will be created during the Matomo installation.
    If unspecified, an adequate username will be generated.
    After the installation is finished, the username can be changed and additional administrator users can be created.

  --auto-updates  activate automatic updates for your Matomo installation.

    Automatic updates install new versions of Matomo within the update range that mittwald defines for the installed
    version. If you install an older version with --version and a newer version within the update range is available, it
    is installed automatically after the installation.
    New installations start with automatic updates activated if the app supports them, even if this flag is unspecified.
    If it is specified, the command fails for apps that do not support automatic updates. Use the "mw app auto-update
    disable" command to deactivate automatic updates after the installation.

  --host=<value>  host to initially configure your Matomo installation with; needs to be created separately.

    Specify a host which will be used during the installation and as an initial host for the Matomo configuration.
    If unspecified, the default host for the given project will be used.
    This does not change the target of the used host and can be changed later by configuring the host and your Matomo
    installation.

  --install-path=<value>  the installation path of your Matomo application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --site-title=<value>  site title for your Matomo installation.

    The site title for this Matomo installation. It is also the title shown in the app overview in the mStudio and the
    CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished

  --version=<value>  version of Matomo to be installed.

    Specify the version in which your Matomo will be installed.
    If unspecified, the Matomo will be installed in the latest available version.
```


## `mw app install nextcloud`

Creates new Nextcloud installation.

```
USAGE
  $ mw app install nextcloud --version <value> [--token <value>] [-p <value>] [-q] [--host <value>] [--admin-user <value>]
    [--admin-email <value>] [--admin-pass <value>] [--site-title <value>] [--auto-updates] [-w] [--wait-timeout <value>]
    [--install-path <value>] [-c]

FLAGS
  -c, --update-context        update the CLI context to use the newly created app installation
  -p, --project-id=<value>    ID or short ID of a project; this flag is optional if a default project is set in the
                              context
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --admin-email=<value>   email address of your administrator user.
      --admin-pass=<value>    password of your administrator user.
      --admin-user=<value>    Username for your administrator user.
      --auto-updates          activate automatic updates for your Nextcloud installation.
      --host=<value>          host to initially configure your Nextcloud installation with; needs to be created
                              separately.
      --install-path=<value>  the installation path of your Nextcloud application
      --site-title=<value>    site title for your Nextcloud installation.
      --version=<value>       (required) [default: latest] version of Nextcloud to be installed.
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new Nextcloud installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-email=<value>  email address of your administrator user.

    email address that will be used for the first administrator user that is created during the Nextcloud installation.
    If unspecified, email address of your mStudio account will be used. This email address can be changed after the
    installation is finished.

  --admin-pass=<value>  password of your administrator user.

    The password that will be used for the first administrator user that is created during the Nextcloud installation.
    The password must satisfy the platform's password-complexity policy, which may vary depending on the application; a
    password that is too weak (for example too short, or missing a mix of character types) may be rejected by the API.
    If unspecified, a random secure password will be generated and printed to stdout. This password can be changed after
    the installation is finished

  --admin-user=<value>  Username for your administrator user.

    Username of the first administrator user which will be created during the Nextcloud installation.
    If unspecified, an adequate username will be generated.
    After the installation is finished, the username can be changed and additional administrator users can be created.

  --auto-updates  activate automatic updates for your Nextcloud installation.

    Automatic updates install new versions of Nextcloud within the update range that mittwald defines for the installed
    version. If you install an older version with --version and a newer version within the update range is available, it
    is installed automatically after the installation.
    New installations start with automatic updates activated if the app supports them, even if this flag is unspecified.
    If it is specified, the command fails for apps that do not support automatic updates. Use the "mw app auto-update
    disable" command to deactivate automatic updates after the installation.

  --host=<value>  host to initially configure your Nextcloud installation with; needs to be created separately.

    Specify a host which will be used during the installation and as an initial host for the Nextcloud configuration.
    If unspecified, the default host for the given project will be used.
    This does not change the target of the used host and can be changed later by configuring the host and your Nextcloud
    installation.

  --install-path=<value>  the installation path of your Nextcloud application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --site-title=<value>  site title for your Nextcloud installation.

    The site title for this Nextcloud installation. It is also the title shown in the app overview in the mStudio and
    the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished

  --version=<value>  version of Nextcloud to be installed.

    Specify the version in which your Nextcloud will be installed.
    If unspecified, the Nextcloud will be installed in the latest available version.
```


## `mw app install shopware5`

Creates new Shopware 5 installation.

```
USAGE
  $ mw app install shopware5 --version <value> [--token <value>] [-p <value>] [-q] [--host <value>] [--admin-user <value>]
    [--admin-email <value>] [--admin-pass <value>] [--admin-firstname <value>] [--admin-lastname <value>] [--site-title
    <value>] [--shop-email <value>] [--shop-lang <value>] [--shop-currency <value>] [--auto-updates] [-w]
    [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context           update the CLI context to use the newly created app installation
  -p, --project-id=<value>       ID or short ID of a project; this flag is optional if a default project is set in the
                                 context
  -q, --quiet                    suppress process output and only display a machine-readable summary
  -w, --wait                     wait for the resource to be ready.
      --admin-email=<value>      email address of your administrator user.
      --admin-firstname=<value>  first name of your administrator user.
      --admin-lastname=<value>   Lastname of your administrator user.
      --admin-pass=<value>       password of your administrator user.
      --admin-user=<value>       Username for your administrator user.
      --auto-updates             activate automatic updates for your Shopware 5 installation.
      --host=<value>             host to initially configure your Shopware 5 installation with; needs to be created
                                 separately.
      --install-path=<value>     the installation path of your Shopware 5 application
      --shop-currency=<value>    Currency your Shopware 5 will be working with.
      --shop-email=<value>       email address your Shopware 5 will be working with.
      --shop-lang=<value>        language your Shopware 5 will be working with.
      --site-title=<value>       site title for your Shopware 5 installation.
      --version=<value>          (required) [default: latest] version of Shopware 5 to be installed.
      --wait-timeout=<value>     [default: 600s] the duration to wait for the resource to be ready (common units like
                                 'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new Shopware 5 installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-email=<value>  email address of your administrator user.

    email address that will be used for the first administrator user that is created during the Shopware 5 installation.
    If unspecified, email address of your mStudio account will be used. This email address can be changed after the
    installation is finished.

  --admin-firstname=<value>  first name of your administrator user.

    The first name that will be used for the first administrator user that is created during the Shopware 5
    installation.
    If unspecified, the first name of your mStudio user will be used. This value can be changed after the installation
    is finished.

  --admin-lastname=<value>  Lastname of your administrator user.

    The last name that will be used for the first administrator user that is created during the Shopware 5 installation.
    If unspecified, the last name of your mStudio user will be used. This value can be changed after the installation is
    finished.

  --admin-pass=<value>  password of your administrator user.

    The password that will be used for the first administrator user that is created during the Shopware 5 installation.
    The password must satisfy the platform's password-complexity policy, which may vary depending on the application; a
    password that is too weak (for example too short, or missing a mix of character types) may be rejected by the API.
    If unspecified, a random secure password will be generated and printed to stdout. This password can be changed after
    the installation is finished

  --admin-user=<value>  Username for your administrator user.

    Username of the first administrator user which will be created during the Shopware 5 installation.
    If unspecified, an adequate username will be generated.
    After the installation is finished, the username can be changed and additional administrator users can be created.

  --auto-updates  activate automatic updates for your Shopware 5 installation.

    Automatic updates install new versions of Shopware 5 within the update range that mittwald defines for the installed
    version. If you install an older version with --version and a newer version within the update range is available, it
    is installed automatically after the installation.
    New installations start with automatic updates activated if the app supports them, even if this flag is unspecified.
    If it is specified, the command fails for apps that do not support automatic updates. Use the "mw app auto-update
    disable" command to deactivate automatic updates after the installation.

  --host=<value>  host to initially configure your Shopware 5 installation with; needs to be created separately.

    Specify a host which will be used during the installation and as an initial host for the Shopware 5 configuration.
    If unspecified, the default host for the given project will be used.
    This does not change the target of the used host and can be changed later by configuring the host and your Shopware
    5 installation.

  --install-path=<value>  the installation path of your Shopware 5 application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --shop-currency=<value>  Currency your Shopware 5 will be working with.

    The default currency your Shopware 5 shop communicates prices and calculates transactions with.
    If unspecified, this will default to EUR(€). The currency can be changed after the installation is finished.

  --shop-email=<value>  email address your Shopware 5 will be working with.

    The email address your Shopware 5 installation will be using for correspondence with end users.
    If unspecified, your mStudio account email will be used. This email address can be changed after the installation is
    finished.

  --shop-lang=<value>  language your Shopware 5 will be working with.

    The default language your Shopware 5 installation will be using. The front- and back end will be displayed using the
    given language.
    If unspecified, this will default to German (de_DE). The language can be changed after the installation is finished.

  --site-title=<value>  site title for your Shopware 5 installation.

    The site title for this Shopware 5 installation. It is also the title shown in the app overview in the mStudio and
    the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished

  --version=<value>  version of Shopware 5 to be installed.

    Specify the version in which your Shopware 5 will be installed.
    If unspecified, the Shopware 5 will be installed in the latest available version.
```


## `mw app install shopware6`

Creates new Shopware 6 installation.

```
USAGE
  $ mw app install shopware6 --version <value> [--token <value>] [-p <value>] [-q] [--host <value>] [--admin-user <value>]
    [--admin-email <value>] [--admin-pass <value>] [--admin-firstname <value>] [--admin-lastname <value>] [--site-title
    <value>] [--shop-email <value>] [--shop-lang <value>] [--shop-currency <value>] [--auto-updates] [-w]
    [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context           update the CLI context to use the newly created app installation
  -p, --project-id=<value>       ID or short ID of a project; this flag is optional if a default project is set in the
                                 context
  -q, --quiet                    suppress process output and only display a machine-readable summary
  -w, --wait                     wait for the resource to be ready.
      --admin-email=<value>      email address of your administrator user.
      --admin-firstname=<value>  first name of your administrator user.
      --admin-lastname=<value>   Lastname of your administrator user.
      --admin-pass=<value>       password of your administrator user.
      --admin-user=<value>       Username for your administrator user.
      --auto-updates             activate automatic updates for your Shopware 6 installation.
      --host=<value>             host to initially configure your Shopware 6 installation with; needs to be created
                                 separately.
      --install-path=<value>     the installation path of your Shopware 6 application
      --shop-currency=<value>    Currency your Shopware 6 will be working with.
      --shop-email=<value>       email address your Shopware 6 will be working with.
      --shop-lang=<value>        language your Shopware 6 will be working with.
      --site-title=<value>       site title for your Shopware 6 installation.
      --version=<value>          (required) [default: latest] version of Shopware 6 to be installed.
      --wait-timeout=<value>     [default: 600s] the duration to wait for the resource to be ready (common units like
                                 'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new Shopware 6 installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-email=<value>  email address of your administrator user.

    email address that will be used for the first administrator user that is created during the Shopware 6 installation.
    If unspecified, email address of your mStudio account will be used. This email address can be changed after the
    installation is finished.

  --admin-firstname=<value>  first name of your administrator user.

    The first name that will be used for the first administrator user that is created during the Shopware 6
    installation.
    If unspecified, the first name of your mStudio user will be used. This value can be changed after the installation
    is finished.

  --admin-lastname=<value>  Lastname of your administrator user.

    The last name that will be used for the first administrator user that is created during the Shopware 6 installation.
    If unspecified, the last name of your mStudio user will be used. This value can be changed after the installation is
    finished.

  --admin-pass=<value>  password of your administrator user.

    The password that will be used for the first administrator user that is created during the Shopware 6 installation.
    The password must satisfy the platform's password-complexity policy, which may vary depending on the application; a
    password that is too weak (for example too short, or missing a mix of character types) may be rejected by the API.
    If unspecified, a random secure password will be generated and printed to stdout. This password can be changed after
    the installation is finished

  --admin-user=<value>  Username for your administrator user.

    Username of the first administrator user which will be created during the Shopware 6 installation.
    If unspecified, an adequate username will be generated.
    After the installation is finished, the username can be changed and additional administrator users can be created.

  --auto-updates  activate automatic updates for your Shopware 6 installation.

    Automatic updates install new versions of Shopware 6 within the update range that mittwald defines for the installed
    version. If you install an older version with --version and a newer version within the update range is available, it
    is installed automatically after the installation.
    New installations start with automatic updates activated if the app supports them, even if this flag is unspecified.
    If it is specified, the command fails for apps that do not support automatic updates. Use the "mw app auto-update
    disable" command to deactivate automatic updates after the installation.

  --host=<value>  host to initially configure your Shopware 6 installation with; needs to be created separately.

    Specify a host which will be used during the installation and as an initial host for the Shopware 6 configuration.
    If unspecified, the default host for the given project will be used.
    This does not change the target of the used host and can be changed later by configuring the host and your Shopware
    6 installation.

  --install-path=<value>  the installation path of your Shopware 6 application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --shop-currency=<value>  Currency your Shopware 6 will be working with.

    The default currency your Shopware 6 shop communicates prices and calculates transactions with.
    If unspecified, this will default to EUR(€). The currency can be changed after the installation is finished.

  --shop-email=<value>  email address your Shopware 6 will be working with.

    The email address your Shopware 6 installation will be using for correspondence with end users.
    If unspecified, your mStudio account email will be used. This email address can be changed after the installation is
    finished.

  --shop-lang=<value>  language your Shopware 6 will be working with.

    The default language your Shopware 6 installation will be using. The front- and back end will be displayed using the
    given language.
    If unspecified, this will default to German (de_DE). The language can be changed after the installation is finished.

  --site-title=<value>  site title for your Shopware 6 installation.

    The site title for this Shopware 6 installation. It is also the title shown in the app overview in the mStudio and
    the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished

  --version=<value>  version of Shopware 6 to be installed.

    Specify the version in which your Shopware 6 will be installed.
    If unspecified, the Shopware 6 will be installed in the latest available version.
```


## `mw app install typo3`

Creates new TYPO3 installation.

```
USAGE
  $ mw app install typo3 --version <value> --install-mode composer|symlink [--token <value>] [-p <value>] [-q] [--host
    <value>] [--admin-user <value>] [--admin-email <value>] [--admin-pass <value>] [--site-title <value>]
    [--auto-updates] [-w] [--wait-timeout <value>] [--install-path <value>] [-c]

FLAGS
  -c, --update-context         update the CLI context to use the newly created app installation
  -p, --project-id=<value>     ID or short ID of a project; this flag is optional if a default project is set in the
                               context
  -q, --quiet                  suppress process output and only display a machine-readable summary
  -w, --wait                   wait for the resource to be ready.
      --admin-email=<value>    email address of your administrator user.
      --admin-pass=<value>     password of your administrator user.
      --admin-user=<value>     Username for your administrator user.
      --auto-updates           activate automatic updates for your TYPO3 installation.
      --host=<value>           host to initially configure your TYPO3 installation with; needs to be created separately.
      --install-mode=<option>  (required) [default: composer] The installation mode your TYPO3 will be installed with.
                               <options: composer|symlink>
      --install-path=<value>   the installation path of your TYPO3 application
      --site-title=<value>     site title for your TYPO3 installation.
      --version=<value>        (required) [default: latest] version of TYPO3 to be installed.
      --wait-timeout=<value>   [default: 600s] the duration to wait for the resource to be ready (common units like
                               'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new TYPO3 installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-email=<value>  email address of your administrator user.

    email address that will be used for the first administrator user that is created during the TYPO3 installation.
    If unspecified, email address of your mStudio account will be used. This email address can be changed after the
    installation is finished.

  --admin-pass=<value>  password of your administrator user.

    The password that will be used for the first administrator user that is created during the TYPO3 installation.
    The password must satisfy the platform's password-complexity policy, which may vary depending on the application; a
    password that is too weak (for example too short, or missing a mix of character types) may be rejected by the API.
    If unspecified, a random secure password will be generated and printed to stdout. This password can be changed after
    the installation is finished

  --admin-user=<value>  Username for your administrator user.

    Username of the first administrator user which will be created during the TYPO3 installation.
    If unspecified, an adequate username will be generated.
    After the installation is finished, the username can be changed and additional administrator users can be created.

  --auto-updates  activate automatic updates for your TYPO3 installation.

    Automatic updates install new versions of TYPO3 within the update range that mittwald defines for the installed
    version. If you install an older version with --version and a newer version within the update range is available, it
    is installed automatically after the installation.
    New installations start with automatic updates activated if the app supports them, even if this flag is unspecified.
    If it is specified, the command fails for apps that do not support automatic updates. Use the "mw app auto-update
    disable" command to deactivate automatic updates after the installation.

  --host=<value>  host to initially configure your TYPO3 installation with; needs to be created separately.

    Specify a host which will be used during the installation and as an initial host for the TYPO3 configuration.
    If unspecified, the default host for the given project will be used.
    This does not change the target of the used host and can be changed later by configuring the host and your TYPO3
    installation.

  --install-mode=composer|symlink  The installation mode your TYPO3 will be installed with.

    TYPO3 can be installed in one of two different ways: either as a composer project or in a more manual fashion using
    the source directory and the TYPO3 console install wizard.
    If unspecified, this will default to a composer-based installation. This can not be changed later.

  --install-path=<value>  the installation path of your TYPO3 application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --site-title=<value>  site title for your TYPO3 installation.

    The site title for this TYPO3 installation. It is also the title shown in the app overview in the mStudio and the
    CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished

  --version=<value>  version of TYPO3 to be installed.

    Specify the version in which your TYPO3 will be installed.
    If unspecified, the TYPO3 will be installed in the latest available version.
```


## `mw app install wordpress`

Creates new WordPress installation.

```
USAGE
  $ mw app install wordpress --version <value> [--token <value>] [-p <value>] [-q] [--host <value>] [--admin-user <value>]
    [--admin-email <value>] [--admin-pass <value>] [--site-title <value>] [--auto-updates] [-w] [--wait-timeout <value>]
    [--install-path <value>] [-c]

FLAGS
  -c, --update-context        update the CLI context to use the newly created app installation
  -p, --project-id=<value>    ID or short ID of a project; this flag is optional if a default project is set in the
                              context
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --admin-email=<value>   email address of your administrator user.
      --admin-pass=<value>    password of your administrator user.
      --admin-user=<value>    Username for your administrator user.
      --auto-updates          activate automatic updates for your WordPress installation.
      --host=<value>          host to initially configure your WordPress installation with; needs to be created
                              separately.
      --install-path=<value>  the installation path of your WordPress application
      --site-title=<value>    site title for your WordPress installation.
      --version=<value>       (required) [default: latest] version of WordPress to be installed.
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Creates new WordPress installation.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --admin-email=<value>  email address of your administrator user.

    email address that will be used for the first administrator user that is created during the WordPress installation.
    If unspecified, email address of your mStudio account will be used. This email address can be changed after the
    installation is finished.

  --admin-pass=<value>  password of your administrator user.

    The password that will be used for the first administrator user that is created during the WordPress installation.
    The password must satisfy the platform's password-complexity policy, which may vary depending on the application; a
    password that is too weak (for example too short, or missing a mix of character types) may be rejected by the API.
    If unspecified, a random secure password will be generated and printed to stdout. This password can be changed after
    the installation is finished

  --admin-user=<value>  Username for your administrator user.

    Username of the first administrator user which will be created during the WordPress installation.
    If unspecified, an adequate username will be generated.
    After the installation is finished, the username can be changed and additional administrator users can be created.

  --auto-updates  activate automatic updates for your WordPress installation.

    Automatic updates install new versions of WordPress within the update range that mittwald defines for the installed
    version. If you install an older version with --version and a newer version within the update range is available, it
    is installed automatically after the installation.
    New installations start with automatic updates activated if the app supports them, even if this flag is unspecified.
    If it is specified, the command fails for apps that do not support automatic updates. Use the "mw app auto-update
    disable" command to deactivate automatic updates after the installation.

  --host=<value>  host to initially configure your WordPress installation with; needs to be created separately.

    Specify a host which will be used during the installation and as an initial host for the WordPress configuration.
    If unspecified, the default host for the given project will be used.
    This does not change the target of the used host and can be changed later by configuring the host and your WordPress
    installation.

  --install-path=<value>  the installation path of your WordPress application

    This is the path where your application will be installed. If omitted, this will default to an
    automatically-generated path.

  --site-title=<value>  site title for your WordPress installation.

    The site title for this WordPress installation. It is also the title shown in the app overview in the mStudio and
    the CLI.
    If unspecified, the application name and the given project ID will be used. The title can be changed after the
    installation is finished

  --version=<value>  version of WordPress to be installed.

    Specify the version in which your WordPress will be installed.
    If unspecified, the WordPress will be installed in the latest available version.
```


## `mw app list`

List installed apps in a project.

```
USAGE
  $ mw app list -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header] [--no-truncate]
    [--no-relative-dates] [--csv-separator ,|;] [-p <value>] [--auto-updates-activated] [--auto-updates-supported]

FLAGS
  -o, --output=<option>              (required) [default: txt] output in a more machine friendly format
                                     <options: txt|json|yaml|csv|tsv>
  -p, --project-id=<value>           ID or short ID of a project; this flag is optional if a default project is set in
                                     the context
  -x, --extended                     show extended information
      --[no-]auto-updates-activated  only list app installations with (or, when negated, without) activated automatic
                                     updates
      --[no-]auto-updates-supported  only list app installations that support (or, when negated, do not support)
                                     automatic updates
      --csv-separator=<option>       [default: ,] separator for CSV output (only relevant for CSV output)
                                     <options: ,|;>
      --no-header                    hide table header
      --no-relative-dates            show dates in absolute format, not relative (only relevant for txt output)
      --no-truncate                  do not truncate output (only relevant for txt output)

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  List installed apps in a project.

EXAMPLES
  List app installations where automatic updates could be activated

    $ mw app list --auto-updates-supported --no-auto-updates-activated

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.
```


## `mw app list-upgrade-candidates [INSTALLATION-ID]`

List upgrade candidates for an app installation.

```
USAGE
  $ mw app list-upgrade-candidates [INSTALLATION-ID] -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header]
    [--no-truncate] [--no-relative-dates] [--csv-separator ,|;]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -o, --output=<option>         (required) [default: txt] output in a more machine friendly format
                                <options: txt|json|yaml|csv|tsv>
  -x, --extended                show extended information
      --csv-separator=<option>  [default: ,] separator for CSV output (only relevant for CSV output)
                                <options: ,|;>
      --no-header               hide table header
      --no-relative-dates       show dates in absolute format, not relative (only relevant for txt output)
      --no-truncate             do not truncate output (only relevant for txt output)

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  List upgrade candidates for an app installation.
```


## `mw app open [INSTALLATION-ID]`

Open an app installation in the browser.

```
USAGE
  $ mw app open [INSTALLATION-ID] [--token <value>] [--backend]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  --backend  open the backend of the app installation

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Open an app installation in the browser.

  This command opens an app installation in the browser. For this to work, there needs to be at least one virtual host
  linked to the app installation.

FLAG DESCRIPTIONS
  --backend  open the backend of the app installation

    If this flag is set, the backend of the app installation will be opened instead of the frontend. This flag is only
    available for some types of apps (like PHP and Node.js).
```


## `mw app ssh [INSTALLATION-ID]`

Connect to an app via SSH

```
USAGE
  $ mw app ssh [INSTALLATION-ID] [--token <value>] [--ssh-user <value>] [--ssh-identity-file <value>] [--cd]
    [--info] [--test] [--generate-intellij-config]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  --[no-]cd                   change to installation path after connecting
  --generate-intellij-config  generate IntelliJ IDEA SSH and deployment configuration files
  --info                      only print connection information, without actually connecting
  --test                      test connection and exit

SSH CONNECTION FLAGS
  --ssh-identity-file=<value>  [env: MITTWALD_SSH_IDENTITY_FILE] the SSH identity file (private key) to use for public
                               key authentication.
  --ssh-user=<value>           [env: MITTWALD_SSH_USER] override the SSH user to connect with; if omitted, your own user
                               will be used

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Connect to an app via SSH

  Establishes an interactive SSH connection to an app installation.

  This command is a wrapper around your systems SSH client, and will respect your SSH configuration in ~/.ssh/config.

  An exception to this is the 'User' configuration, which will be overridden by this command to either your
  authenticated mStudio user or the user specified with the --ssh-user flag.

  See https://linux.die.net/man/5/ssh_config for a reference on the configuration file.

FLAG DESCRIPTIONS
  --ssh-identity-file=<value>  the SSH identity file (private key) to use for public key authentication.

    The SSH identity file to use for the connection. This file should contain an SSH private key and will be used to
    authenticate the connection to the server.

    You can also set this value by setting the MITTWALD_SSH_IDENTITY_FILE environment variable.

  --ssh-user=<value>  override the SSH user to connect with; if omitted, your own user will be used

    This flag can be used to override the SSH user that is used for a connection; be default, your own personal user
    will be used for this.

    You can also set this value by setting the MITTWALD_SSH_USER environment variable.
```


## `mw app staging create [INSTALLATION-ID]`

Create a staging installation of an app

```
USAGE
  $ mw app staging create [INSTALLATION-ID] --domain <value> [--token <value>] [-q] [-w] [--wait-timeout <value>]
    [--description <value>] [--install-path <value>] [--create-virtualhost] [-f]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -f, --force                 do not ask for confirmation
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --create-virtualhost    create a virtual host for the domain if there is none
      --description=<value>   set a description for the staging installation
      --domain=<value>        (required) domain under which the staging installation should be reachable
      --install-path=<value>  set the installation path for the staging installation; if omitted, this will default to
                              an autogenerated directory name
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Create a staging installation of an app

  A staging installation is a copy of an app installation in the same project, including its files, cronjobs and
  settings. Each linked MySQL database is copied into a new database. An app installation can have only one staging
  installation at a time.

  Use "mw app staging promote" to let the staging installation take over the role (description and domains) of its
  source installation, or "mw app staging detach" to turn it into a regular app installation.

  The staging installation is reachable under the given domain once a virtual host for this domain points to it. When
  the project has a virtual host for the domain, its root path is pointed to the staging installation (replacing its
  current target). The API does not create a virtual host by itself; use --create-virtualhost for that.

EXAMPLES
  Create a staging installation, and wait until it is ready to use

    $ mw app staging create a-abc123 --domain staging.example.com --wait

  Create a staging installation, together with a virtual host for its domain

    $ mw app staging create a-abc123 --domain staging.example.com --create-virtualhost --wait

FLAG DESCRIPTIONS
  -f, --force  do not ask for confirmation

    Confirmation is required when an existing virtual host for the domain already points to another target, which will
    be replaced. In quiet mode or when the output is not a terminal, the command cannot ask, and fails in this case
    unless --force is given.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --create-virtualhost  create a virtual host for the domain if there is none

    The virtual host is not tied to the staging installation: when the staging installation is promoted or uninstalled,
    the paths pointing to it show the default page, but the virtual host remains. Use "mw domain virtualhost delete" to
    remove it.

  --description=<value>  set a description for the staging installation

    Defaults to "Staging: " followed by the description of the source installation.

  --domain=<value>  domain under which the staging installation should be reachable

    Also used as the "host" setting of the staging installation. If no scheme is given, "https://" is assumed.
```


## `mw app staging detach [INSTALLATION-ID]`

Detach a staging installation from its source installation

```
USAGE
  $ mw app staging detach [INSTALLATION-ID] --description <value> [--token <value>] [-q] [-w] [--wait-timeout <value>]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --description=<value>   (required) set a description for the detached app installation
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Detach a staging installation from its source installation

  The staging installation becomes a regular app installation. It keeps its databases (the copies made when it was
  created), its cronjobs and its domains. The source installation is not changed.

EXAMPLES
  Turn a staging installation into a regular app installation

    $ mw app staging detach a-def456 --description "My Shop (relaunch)" --wait

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```


## `mw app staging list`

List the staging installations of a project

```
USAGE
  $ mw app staging list -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header] [--no-truncate]
    [--no-relative-dates] [--csv-separator ,|;] [-p <value>]

FLAGS
  -o, --output=<option>         (required) [default: txt] output in a more machine friendly format
                                <options: txt|json|yaml|csv|tsv>
  -p, --project-id=<value>      ID or short ID of a project; this flag is optional if a default project is set in the
                                context
  -x, --extended                show extended information
      --csv-separator=<option>  [default: ,] separator for CSV output (only relevant for CSV output)
                                <options: ,|;>
      --no-header               hide table header
      --no-relative-dates       show dates in absolute format, not relative (only relevant for txt output)
      --no-truncate             do not truncate output (only relevant for txt output)

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  List the staging installations of a project

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.
```


## `mw app staging promote [INSTALLATION-ID]`

Promote a staging installation

```
USAGE
  $ mw app staging promote [INSTALLATION-ID] [--token <value>] [-q] [-w] [--wait-timeout <value>] [-f]
    [--keep-source-databases --uninstall-source]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -f, --force                  do not ask for confirmation
  -q, --quiet                  suppress process output and only display a machine-readable summary
  -w, --wait                   wait for the resource to be ready.
      --keep-source-databases  with --uninstall-source, unlink the databases of the source installation instead of
                               deleting them
      --uninstall-source       uninstall the archived source installation after the promotion, together with its
                               databases
      --wait-timeout=<value>   [default: 600s] the duration to wait for the resource to be ready (common units like
                               'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Promote a staging installation

  The staging installation takes over the role of its source installation: it gets the source's description, its "host"
  setting and all of its domains. The source installation is renamed to "Archiv: <description>" and keeps its files and
  databases, but is no longer reachable. No data is copied; changes made to the source installation after the staging
  installation was created are not carried over.

  The given installation is usually the staging installation. If it is a source installation that has a staging
  installation, that staging installation is promoted.

  A failed promotion is not rolled back.

EXAMPLES
  Promote a staging installation, and wait until it is done

    $ mw app staging promote a-def456 --wait

  Promote a staging installation, and uninstall the archived source installation and its databases afterwards

    $ mw app staging promote a-def456 --uninstall-source

FLAG DESCRIPTIONS
  -f, --force  do not ask for confirmation

    In quiet mode or when the output is not a terminal, the command cannot ask for confirmation, and fails unless
    --force is given.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --uninstall-source  uninstall the archived source installation after the promotion, together with its databases

    Implies --wait. Primary databases are repurposed and all databases are unlinked before uninstalling, since the API
    does not uninstall an app with a linked primary database. Afterwards, the MySQL databases of the source installation
    are deleted, unless --keep-source-databases is given or they are also linked to another app installation. The
    staging installation does not need them: it uses its own copies, made when it was created.
```


## `mw app uninstall [INSTALLATION-ID]`

Uninstall an app

```
USAGE
  $ mw app uninstall [INSTALLATION-ID] [--token <value>] [-q] [-f]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -f, --force  do not ask for confirmation
  -q, --quiet  suppress process output and only display a machine-readable summary

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Uninstall an app

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```


## `mw app update [INSTALLATION-ID]`

Update properties of an app installation (use 'upgrade' to update the app version)

```
USAGE
  $ mw app update [INSTALLATION-ID] [--token <value>] [-q] [--description <value>] [--entrypoint <value>]
    [--document-root <value>] [--auto-updates] [-f] [--create-backup]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -f, --force                  do not ask for confirmation.
  -q, --quiet                  suppress process output and only display a machine-readable summary
      --[no-]auto-updates      activate or deactivate automatic updates
      --[no-]create-backup     create a project backup before installing a pending update.
      --description=<value>    update the description of the app installation
      --document-root=<value>  update the document root of the app installation
      --entrypoint=<value>     update the entrypoint of the app installation (Python and Node.js only)

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

EXAMPLES
  Activate automatic updates without confirmation

    $ mw app update a-XXXXXX --auto-updates --force

  Deactivate automatic updates

    $ mw app update a-XXXXXX --no-auto-updates

FLAG DESCRIPTIONS
  -f, --force  do not ask for confirmation.

    When an update within the update range is pending, activating automatic updates installs it right away; this flag
    skips the confirmation for that. Only takes effect together with --auto-updates.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --[no-]auto-updates  activate or deactivate automatic updates

    Activates (--auto-updates) or deactivates (--no-auto-updates) automatic updates of the app installation. If omitted,
    the setting will not be changed. When an update within the update range is pending, activating automatic updates
    installs it right away; see "mw app auto-update enable" for details.

  --[no-]create-backup  create a project backup before installing a pending update.

    When an update within the update range is pending, activating automatic updates installs it right away and without
    the daily backup that precedes regular automatic updates. Unless this flag is negated, a project backup (kept for 7
    days) is created and awaited before automatic updates are activated. If no update is pending, no backup is created.
    Only takes effect together with --auto-updates.

  --description=<value>  update the description of the app installation

    This flag updates the description of the app installation. If omitted, the description will not be changed.

  --document-root=<value>  update the document root of the app installation

    Updates the document root of the app installation. If omitted, the document root will not be changed. Note that not
    all apps support this field.

  --entrypoint=<value>  update the entrypoint of the app installation (Python and Node.js only)

    Updates the entrypoint of the app installation. If omitted, the entrypoint will not be changed. Note that this field
    is only available for some types of apps (like Python and Node.js).
```


## `mw app upgrade [INSTALLATION-ID]`

Upgrade app installation to target version

```
USAGE
  $ mw app upgrade [INSTALLATION-ID] [--token <value>] [--target-version <value>] [-f] [-p <value>] [-q] [-w]
    [--wait-timeout <value>]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -f, --force                   do not ask for confirmation.
  -p, --project-id=<value>      ID or short ID of a project; this flag is optional if a default project is set in the
                                context
  -q, --quiet                   suppress process output and only display a machine-readable summary
  -w, --wait                    wait for the resource to be ready.
      --target-version=<value>  target version to upgrade app to; if omitted, target version will be prompted
                                interactively. May also be a semantic versioning range, e.g. ^1.0.0. If set to 'latest',
                                the latest available version will be used.
      --wait-timeout=<value>    [default: 600s] the duration to wait for the resource to be ready (common units like
                                'ms', 's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Upgrade app installation to target version

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```


## `mw app upload [INSTALLATION-ID]`

Upload the filesystem of an app to a project

```
USAGE
  $ mw app upload [INSTALLATION-ID] --source <value> [--token <value>] [-q] [--ssh-user <value>]
    [--ssh-identity-file <value>] [--exclude <value>...] [--dry-run] [--delete] [--remote-sub-directory <value>]

ARGUMENTS
  [INSTALLATION-ID]  ID or short ID of an app installation; this argument is optional if a default app installation is
                     set in the context.

FLAGS
  -q, --quiet                         suppress process output and only display a machine-readable summary
      --delete                        delete remote files that are not present locally
      --dry-run                       do not actually upload the app installation
      --exclude=<value>...            [default: ] exclude files matching the given pattern
      --remote-sub-directory=<value>  specify a sub-directory within the app installation to upload
      --source=<value>                (required) source directory from which to upload the app installation

SSH CONNECTION FLAGS
  --ssh-identity-file=<value>  [env: MITTWALD_SSH_IDENTITY_FILE] the SSH identity file (private key) to use for public
                               key authentication.
  --ssh-user=<value>           [env: MITTWALD_SSH_USER] override the SSH user to connect with; if omitted, your own user
                               will be used

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Upload the filesystem of an app to a project

  Upload the filesystem of an app from your local machine to a project.

  For this, rsync needs to be installed on your system.

  CAUTION: This is a potentially destructive operation. It will overwrite files on the server with the files from your
  local machine. This is NOT a turnkey deployment solution. It is intended for development purposes only.

  This command relies on connecting to your hosting environment via SSH. For this, it will use your systems SSH client
  under the hood, and will respect your SSH configuration in ~/.ssh/config.

  An exception to this is the 'User' configuration, which will be overridden by this command to either your
  authenticated mStudio user or the user specified with the --ssh-user flag.

  See https://linux.die.net/man/5/ssh_config for a reference on the configuration file.

  This command will also look for a file named .mw-rsync-filter in the current directory and use it as a filter file for
  rsync. Have a look at https://manpages.ubuntu.com/manpages/noble/en/man1/rsync.1.html#filter%20rules for more
  information on how to write filter rules.

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --remote-sub-directory=<value>  specify a sub-directory within the app installation to upload

    This is particularly useful when you only want to upload a specific sub-directory of the app installation, for
    example when you are using a deployment tool that manages the app installation directory itself, and you only want
    to upload exempt files, like environment specific configuration files or user data. For example, if you want to
    upload to "/html/my-app-XXXXX/config", set "--remote-sub-directory=config".

  --ssh-identity-file=<value>  the SSH identity file (private key) to use for public key authentication.

    The SSH identity file to use for the connection. This file should contain an SSH private key and will be used to
    authenticate the connection to the server.

    You can also set this value by setting the MITTWALD_SSH_IDENTITY_FILE environment variable.

  --ssh-user=<value>  override the SSH user to connect with; if omitted, your own user will be used

    This flag can be used to override the SSH user that is used for a connection; be default, your own personal user
    will be used for this.

    You can also set this value by setting the MITTWALD_SSH_USER environment variable.
```


## `mw app version-info APP VERSION`

This command shows information about a specific app version. It is useful to get information about the user inputs that are required for the version to be deployed successfully.

```
USAGE
  $ mw app version-info APP VERSION [--token <value>]

ARGUMENTS
  APP      name of the app
  VERSION  version of the app

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  This command shows information about a specific app version. It is useful to get information about the user inputs
  that are required for the version to be deployed successfully.

  show information about specific app versions
```


## `mw app versions [APP]`

List supported Apps and Versions

```
USAGE
  $ mw app versions [APP] [--token <value>]

ARGUMENTS
  [APP]  name of specific app to get versions for

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  List supported Apps and Versions
```

