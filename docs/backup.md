`mw backup`
===========

Manage backups of your projects

* [`mw backup contents BACKUP-ID`](#mw-backup-contents-backup-id)
* [`mw backup create`](#mw-backup-create)
* [`mw backup database-dump list BACKUP-ID`](#mw-backup-database-dump-list-backup-id)
* [`mw backup delete BACKUP-ID`](#mw-backup-delete-backup-id)
* [`mw backup download BACKUP-ID`](#mw-backup-download-backup-id)
* [`mw backup get BACKUP-ID`](#mw-backup-get-backup-id)
* [`mw backup list`](#mw-backup-list)
* [`mw backup restore BACKUP-ID`](#mw-backup-restore-backup-id)
* [`mw backup schedule create`](#mw-backup-schedule-create)
* [`mw backup schedule delete BACKUP-SCHEDULE-ID`](#mw-backup-schedule-delete-backup-schedule-id)
* [`mw backup schedule list`](#mw-backup-schedule-list)
* [`mw backup schedule update BACKUP-SCHEDULE-ID`](#mw-backup-schedule-update-backup-schedule-id)
* [`mw backup update BACKUP-ID`](#mw-backup-update-backup-id)

## `mw backup contents BACKUP-ID`

List the files and directories in a backup

```
USAGE
  $ mw backup contents BACKUP-ID -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header] [--no-truncate]
    [--no-relative-dates] [--csv-separator ,|;] [--directory <value>]

ARGUMENTS
  BACKUP-ID  ID of a backup.

FLAGS
  -o, --output=<option>         (required) [default: txt] output in a more machine friendly format
                                <options: txt|json|yaml|csv|tsv>
  -x, --extended                show extended information
      --csv-separator=<option>  [default: ,] separator for CSV output (only relevant for CSV output)
                                <options: ,|;>
      --directory=<value>       absolute path of the directory inside the backup to list
      --no-header               hide table header
      --no-relative-dates       show dates in absolute format, not relative (only relevant for txt output)
      --no-truncate             do not truncate output (only relevant for txt output)

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  List the files and directories in a backup

  Use the listed paths with "mw backup restore --path" to restore them.

EXAMPLES
  List the root directory of a backup

    $ mw backup contents <backup-id>

  List a subdirectory of a backup

    $ mw backup contents <backup-id> --directory /html

FLAG DESCRIPTIONS
  --directory=<value>  absolute path of the directory inside the backup to list

    If omitted, the root directory of the backup is listed.
```


## `mw backup create`

Create a new backup of a project

```
USAGE
  $ mw backup create --expires <value> [--token <value>] [-q] [-p <value>] [--description <value>] [-w]
    [--wait-timeout <value>]

FLAGS
  -p, --project-id=<value>    ID or short ID of a project; this flag is optional if a default project is set in the
                              context
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --description=<value>   a description for the backup.
      --expires=<value>       (required) an interval after which the backup expires (examples: 30m, 30d, 1y).
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

ALIASES
  $ mw project backup create

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```


## `mw backup database-dump list BACKUP-ID`

List the database dumps in a backup

```
USAGE
  $ mw backup database-dump list BACKUP-ID -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header] [--no-truncate]
    [--no-relative-dates] [--csv-separator ,|;]

ARGUMENTS
  BACKUP-ID  ID of a backup.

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
  List the database dumps in a backup

  Use the listed names with "mw backup restore --database" to restore a dump.
```


## `mw backup delete BACKUP-ID`

Delete a backup

```
USAGE
  $ mw backup delete BACKUP-ID [--token <value>] [-q] [-f]

ARGUMENTS
  BACKUP-ID  ID of a backup.

FLAGS
  -f, --force  do not ask for confirmation
  -q, --quiet  suppress process output and only display a machine-readable summary

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Delete a backup

ALIASES
  $ mw project backup delete

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```


## `mw backup download BACKUP-ID`

Download a backup to your local disk

```
USAGE
  $ mw backup download BACKUP-ID [--token <value>] [-q] [--format tar|zip] [--password <value> | --generate-password
    | --prompt-password] [--resume --output <value>]

ARGUMENTS
  BACKUP-ID  ID of a backup.

FLAGS
  -q, --quiet              suppress process output and only display a machine-readable summary
      --format=<option>    [default: tar] the file format to download the backup in.
                           <options: tar|zip>
      --generate-password  generate a random password to encrypt the backup with.
      --output=<value>     the file to write the backup to; if omitted, the filename will be determined by the server.
      --password=<value>   the password to encrypt the backup with.
      --prompt-password    prompt for a password to encrypt the backup with.
      --resume             resume a previously interrupted download.

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Download a backup to your local disk

ALIASES
  $ mw project backup download

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --generate-password  generate a random password to encrypt the backup with.

    CAUTION: this is not stored anywhere.

  --password=<value>  the password to encrypt the backup with.

    CAUTION #1: this is not stored anywhere.
    CAUTION #2: it is dangerous to use this option, as the password might be stored in your shell history.

  --prompt-password  prompt for a password to encrypt the backup with.

    CAUTION: this is not stored anywhere.
```


## `mw backup get BACKUP-ID`

Show details of a backup.

```
USAGE
  $ mw backup get BACKUP-ID [--token <value>] [-o txt|json]

ARGUMENTS
  BACKUP-ID  ID of a backup.

FLAGS
  -o, --output=<option>  [default: txt] The output format to use; use 'txt' for a human readable text representation,
                         and 'json' for a machine-readable JSON representation.
                         <options: txt|json>

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Show details of a backup.

ALIASES
  $ mw project backup get
```


## `mw backup list`

List Backups for a given Project.

```
USAGE
  $ mw backup list -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header] [--no-truncate]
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
  List Backups for a given Project.

ALIASES
  $ mw project backup list

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.
```


## `mw backup restore BACKUP-ID`

Restore files or databases from a backup

```
USAGE
  $ mw backup restore BACKUP-ID [--token <value>] [-q] [--target-path <value> --path <value>...] [--clear-target ]
    [--database <value>...] [-f] [-w] [--wait-timeout <value>]

ARGUMENTS
  BACKUP-ID  ID of a backup.

FLAGS
  -f, --force                 do not ask for confirmation
  -q, --quiet                 suppress process output and only display a machine-readable summary
  -w, --wait                  wait for the resource to be ready.
      --clear-target          delete existing files in the target directory first
      --database=<value>...   database dump to restore, as <dump>=<database> or <dump> (can be given multiple times)
      --path=<value>...       absolute path of a file or directory inside the backup
      --target-path=<value>   directory to restore the paths into
      --wait-timeout=<value>  [default: 600s] the duration to wait for the resource to be ready (common units like 'ms',
                              's', 'm' are accepted).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Restore files or databases from a backup

  Use "mw backup contents" to find the paths inside a backup, and "mw backup database-dump list" to find the names of
  its database dumps. At least one --path or --database is required.

  Restoring overwrites existing data, so the command shows what it is going to restore and asks for confirmation. Use
  --force to skip the confirmation; it is required in quiet mode and when the command does not run in an interactive
  terminal.

  The restore runs in the background; use --wait to wait until it has completed.

EXAMPLES
  Restore a directory to its original location and wait for the restore to complete

    $ mw backup restore <backup-id> --path /html/wordpress/wp-content/uploads --wait

  Restore a database dump into a database

    $ mw backup restore <backup-id> --database <dump>=mysql_abc123 --wait

  Restore a directory into another, empty directory without confirmation

    $ mw backup restore <backup-id> --path /html/wordpress --target-path /html/wordpress-staging --clear-target \
      --force

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --clear-target  delete existing files in the target directory first

    Without this flag, existing files in the target directory are kept, and overwritten where the backup contains a file
    with the same path.

  --database=<value>...  database dump to restore, as <dump>=<database> or <dump> (can be given multiple times)

    <dump> is the name of a database dump in the backup. <database> is the ID of the database to restore it into, or its
    name if the database belongs to the backup's project; it may be another database than the one the dump was taken
    from. If the dump is named after a database of the backup's project, you can omit =<database> to restore the dump
    into that database.

  --path=<value>...  absolute path of a file or directory inside the backup

    Can be given multiple times. Without --target-path, each path is restored to its original location.

  --target-path=<value>  directory to restore the paths into

    If omitted, each path is restored to its original location.
```


## `mw backup schedule create`

Create a new backup schedule

```
USAGE
  $ mw backup schedule create --schedule <value> --ttl <value> [--token <value>] [-p <value>] [-q] [--description
  <value>]

FLAGS
  -p, --project-id=<value>   ID or short ID of a project; this flag is optional if a default project is set in the
                             context
  -q, --quiet                suppress process output and only display a machine-readable summary
      --description=<value>  Set the description for the backup schedule.
      --schedule=<value>     (required) Set the interval at which the backup should be scheduled.
      --ttl=<value>          (required) Define the backup retention period in days for backups created.

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.

  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --description=<value>  Set the description for the backup schedule.

    Set the description for the given backup schedule to be displayed in mStudio and with the list command.

  --schedule=<value>  Set the interval at which the backup should be scheduled.

    Must be specified as a cron schedule expression. Cannot be scheduled more often than once per hour. Defines the
    interval at which the backup creation will be executed.

  --ttl=<value>  Define the backup retention period in days for backups created.

    Must be specified as an amount of days between 7 and 400 in the format [amount]d - e.g. '7d' for 7 days. This will
    define the number of days the backup will be kept.
```


## `mw backup schedule delete BACKUP-SCHEDULE-ID`

Delete a backup schedule

```
USAGE
  $ mw backup schedule delete BACKUP-SCHEDULE-ID [--token <value>] [-q] [-f]

ARGUMENTS
  BACKUP-SCHEDULE-ID  ID of schedule to delete

FLAGS
  -f, --force  do not ask for confirmation
  -q, --quiet  suppress process output and only display a machine-readable summary

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Delete a backup schedule

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```


## `mw backup schedule list`

List backup schedules belonging to a given project.

```
USAGE
  $ mw backup schedule list -o txt|json|yaml|csv|tsv [--token <value>] [-x] [--no-header] [--no-truncate]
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
  List backup schedules belonging to a given project.

ALIASES
  $ mw project backupschedule list

FLAG DESCRIPTIONS
  -p, --project-id=<value>  ID or short ID of a project; this flag is optional if a default project is set in the context

    May contain a short ID or a full ID of a project; you can also use the "mw context set --project-id=<VALUE>" command
    to persistently set a default project for all commands that accept this flag.
```


## `mw backup schedule update BACKUP-SCHEDULE-ID`

Update an existing backup schedule

```
USAGE
  $ mw backup schedule update BACKUP-SCHEDULE-ID [--token <value>] [-q] [--description <value>] [--schedule <value>] [--ttl
    <value>]

ARGUMENTS
  BACKUP-SCHEDULE-ID  Define the backup schedule that is to be updated

FLAGS
  -q, --quiet                suppress process output and only display a machine-readable summary
      --description=<value>  Set the description for the backup schedule.
      --schedule=<value>     Set the interval at which the backup should be scheduled.
      --ttl=<value>          Define the backup retention period in days for backups created.

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Update an existing backup schedule

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.

  --description=<value>  Set the description for the backup schedule.

    Set the description for the given backup schedule to be displayed in mStudio and with the list command.

  --schedule=<value>  Set the interval at which the backup should be scheduled.

    Must be specified as a cron schedule expression. Cannot be scheduled more often than once per hour. Defines the
    interval at which the backup creation will be executed.

  --ttl=<value>  Define the backup retention period in days for backups created.

    Must be specified as an amount of days between 7 and 400 in the format [amount]d - e.g. '7d' for 7 days. This will
    define the number of days the backup will be kept.
```


## `mw backup update BACKUP-ID`

Change the description or expiration of a backup

```
USAGE
  $ mw backup update BACKUP-ID [--token <value>] [-q] [--description <value>] [--expires <value>]

ARGUMENTS
  BACKUP-ID  ID of a backup.

FLAGS
  -q, --quiet                suppress process output and only display a machine-readable summary
      --description=<value>  a new description for the backup.
      --expires=<value>      an interval after which the backup expires (examples: 30m, 30d, 1y).

AUTHENTICATION FLAGS
  --token=<value>  API token to use for authentication (overrides environment and config file). NOTE: watch out that
                   tokens passed via this flag might be logged in your shell history.

DESCRIPTION
  Change the description or expiration of a backup

  At least one of --description and --expires must be given. The expiration time may be at most one year in the future.

EXAMPLES
  Keep a backup for 90 days and label it

    $ mw backup update <backup-id> --expires 90d --description "Before WordPress 7.2 update"

  Change only the description of a backup

    $ mw backup update <backup-id> --description "Last good state"

FLAG DESCRIPTIONS
  -q, --quiet  suppress process output and only display a machine-readable summary

    This flag controls if you want to see the process output or only a summary. When using mw non-interactively (e.g. in
    scripts), you can use this flag to easily get the IDs of created resources for further processing.
```

