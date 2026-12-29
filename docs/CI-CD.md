# Workflows and releases

This guide explains the CI and security workflows, how releases are created, how template and userscript releases differ, and how to recover an incomplete release.

## The three workflows

**`.github/workflows/ci.yml`** — Continuous Integration:

- Runs on every push and pull request.
- Audits production dependencies.
- Runs linting, formatting, TypeScript type checking, and script linting.
- Checks userscript grants and duplicate code.
- Runs tests with coverage thresholds and builds the userscript.
- Checks the generated userscript version against `package.json`.

**`.github/workflows/security.yml`** — Security Scanning:

- Runs on pushes, pull requests, and a weekly schedule.
- Audits development and production dependencies.
- Runs CodeQL and Semgrep security analysis.

**`.github/workflows/release.yml`** — Release:

- Runs manually for a new version or recovery, and automatically when a `v*` version tag is pushed.
- Detects the project mode from `package.json`; mode is never a user-selectable release input.
- Uses one shared validation and publication pipeline for manual releases, tag pushes, and recovery.
- Allows different version tags to release concurrently. New manual version bumps from `main` are serialized with each other to prevent competing version commits.

Ordinary branch pushes, including pushes to `main`, run CI but do not publish a release.

The template repository also has **`.github/workflows/setup-wizard-check.yml`**, a template-only workflow that runs the real setup wizard in a disposable checkout and validates the generated userscript project. The setup wizard removes this workflow from generated repositories, so adopters only retain the three workflows described above.

## Project mode

The `projectMode` property in `package.json` determines what a release publishes:

| `projectMode` | Release contents |
|---|---|
| `template` | A GitHub Release for the template source. No userscript metadata checks or userscript build are run, and no userscript asset is added. |
| `userscript` | A GitHub Release with the built `userscript.user.js` asset. |

The template repository starts with `"projectMode": "template"`. The setup wizard changes it to `"userscript"` when it turns a template copy into a userscript project. There is no release-time conversion or mode selector.

The GitHub **Run workflow** dialog cannot display a dynamically calculated, read-only value from `package.json`. To avoid duplicating configuration, the workflow does not ask for a mode. Its input description explains that mode is detected automatically, and the run summary prominently reports the actual mode and the configuration source before validation and publication.

Older tags created before `projectMode` existed are treated as `userscript` tags. This preserves the behaviour of the historical release workflow, which built and attached a userscript. New commits must define `projectMode` explicitly as `template` or `userscript`.

## Versioning

`package.json` is the single source of truth for the project version. npm updates the corresponding root version fields in `package-lock.json`, and Rollup injects the package version into the generated userscript metadata. The production build checks that the generated `@version` matches `package.json`. `meta.json` contains userscript metadata configuration, not a separately maintained version.

Template and generated userscript repositories have independent versions and Git tag histories. Running setup resets the generated userscript project's version to `0.1.0` and switches its mode to `userscript`.

## Release flow

The release workflow has three entry paths that converge on the same validation and publication steps:

```mermaid
flowchart TD
    A[Manual run from main] --> B[Choose patch / minor / major]
    B --> C[Update package.json and package-lock.json]
    C --> D[Commit version bump and create tag]
    E[Push an existing version tag] --> F[Validate that tag]
    G[Manual recovery with an existing tag] --> F
    D --> H[Shared release pipeline]
    F --> H
    H --> I[Read projectMode from tagged commit]
    I --> J[Run checks and tests]
    J --> K{Project mode?}
    K -->|template| L[Create template GitHub Release]
    K -->|userscript| M[Build userscript, then create or complete release]
    M --> N[Attach missing userscript asset]
```

### 1. Create a new release manually

1. Open the **Actions** tab.
2. Select **Release** and click **Run workflow**.
3. Select `main` as the workflow branch.
4. Choose the version bump:
   - **patch**: `0.1.0 → 0.1.1`
   - **minor**: `0.1.0 → 0.2.0`
   - **major**: `0.1.0 → 1.0.0`
5. Leave the existing-tag field empty and run the workflow.

The workflow reads the current `projectMode` and version from `main`, updates `package.json` and `package-lock.json` with `npm version`, commits the version bump, and creates the matching `vX.Y.Z` tag. It pushes the branch commit and tag atomically: if `main` moved or the tag already exists remotely, neither ref is updated. It then continues through the shared release pipeline in the same run.

The workflow-created tag uses `GITHUB_TOKEN`, which does not start another Actions workflow. The current run therefore performs the release itself; it does not depend on a second tag-push run.

### 2. Release a tag by pushing it

A pushed version tag starts the same release workflow:

```bash
git push origin v1.2.3
```

The workflow checks out that tag, verifies that its version matches `package.json`, reads `projectMode` from the tagged commit, and runs the shared pipeline. It never changes the version or moves the tag.

Pushing an ordinary branch commit does not publish a release. Historical tags created before this tag-push trigger was added should be recovered with the manual existing-tag input; pushing an old tag does not retroactively add a trigger to the workflow file stored in that tag.

### 3. Recover or complete an existing tag

To recover an incomplete release:

1. Open **Actions → Release → Run workflow** from `main`.
2. Leave the bump dropdown at its default; it is ignored when an existing tag is supplied.
3. Enter the existing tag (for example, `v1.2.3`) in the **Existing tag to recover** field.
4. Run the workflow.

The workflow fetches the exact remote tag, checks it out, and never creates, moves, or changes the tag. A failed fetch stops the run; it never falls back to a possibly stale local tag. It then checks the corresponding GitHub Release:

- If no GitHub Release exists, it creates one.
- If a userscript release exists but its `userscript.user.js` asset is missing, it attaches the missing asset.
- If that asset already exists, it leaves it untouched.
- If the release is a draft, it publishes it after completing any missing asset step.
- If the release is already complete, it makes no changes.

A recovery run does not bump the version. It rebuilds from the tagged commit, not from current `main`. Template releases do not build a userscript; userscript releases do.

A tag must exist and point to a commit contained in `main`. If a GitHub Release appears to exist without a corresponding tag, stop and investigate rather than guessing which commit should be released.

### What the workflow validates

All release paths validate the tag format and ensure the tag version matches `package.json` at that tag. They also require the tagged commit to be contained in `main`, install the dependencies from that commit, and run the release checks and tests. Only `userscript` mode reads `meta.json` for grant validation and builds the userscript; its generated `@version` is checked against `package.json`. Template mode does not read userscript metadata.

For new releases, the workflow also prevents a package version that is behind the latest existing version tag. The detected mode and whether it came from `package.json` or the legacy fallback are shown in the run summary. Invalid or missing mode values on new commits fail safely; the workflow never guesses between template and userscript mode.

## CLI

Start a new patch release from `main`:

```bash
gh workflow run release.yml --ref main -f bump=patch
```

Recover an existing tag:

```bash
gh workflow run release.yml --ref main -f bump=patch -f tag=v1.2.3
```

Push a tag to start its release automatically:

```bash
git push origin v1.2.3
```

## Parallel releases

Different tags can be processed concurrently because each run checks out and builds from its own immutable tag. Runs for the same tag are grouped to prevent duplicate work. Manual new-version runs from `main` are grouped together because they update the same version line and must not race.

## Removing CI/CD

Delete the `.github/workflows/` folder if you do not need GitHub Actions.
