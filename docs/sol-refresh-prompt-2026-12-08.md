# Local Sol refresh prompt

Date: 2026-12-08

Use this prompt to repeat the local-only refresh. It does not depend on GitHub
Actions or GitHub releases.

Current local baseline: complete package v1.0.2. Select the highest available
complete semantic version when repeating this prompt; do not hard-code that
baseline. The GitHub workflow is disabled, and public release packaging is
deferred. See [refresh status and validation](./sol-catalog-data.md#refreshing-snapshots).

> Perform a **local-only Sol refresh**.
>
> - Use the latest complete package in
>   `D:\at-template\artifacts\solid-train\seed` as the baseline. Preserve all
>   preceding packages; never overwrite a version.
> - Fetch current MPC/JPL data and report substantive changes. If unchanged,
>   do not create a package.
> - Create the next unused patch version as a **complete package**, named
>   `seed-package-v<major.minor.patch>.zip`. Replace only Sol celestial
>   definitions and changed source snapshots; preserve all other components
>   byte-for-byte, including markets within the Sol component.
> - Preserve existing celestial IDs when source names change. Stop for
>   unexpected removals or compatibility issues.
> - Build in `D:\at-template\artifacts\solid-train\seed-staging`. Validate
>   checksums, complete package components, model schemas, and relevant tests.
> - After successful validation, copy atomically to the active seed directory
>   without overwriting an existing file, and verify its checksum.
> - Report the changes, output path, checksum, and one newly added comet ID if
>   available.
> - Do not upload, publish, start/restart the server, or write to MongoDB.
>   Warn that the package becomes eligible for application on the next startup.
> - Update the source snapshot documentation and record the package comparison
>   and validation results. Distinguish offline checks from any later
>   owner-reported startup results.

This is a prompt-driven process, not a single-command local tool. Offline
validation does not establish that applying the package to a particular
database will succeed; startup performs its own database preflight checks.
