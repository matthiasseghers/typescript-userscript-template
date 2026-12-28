# Workflows and releases

How the template's GitHub Actions workflows fit together, how to cut a release, and how to recover when a release goes wrong.

## The three workflows

**`.github/workflows/ci.yml`** - Continuous Integration:

- Runs on every push and pull request
- Production dependency audit (`npm audit --omit=dev`, fails on high/critical vulnerabilities)
- Linting, formatting, TypeScript type checking, and script linting
- Grant and version-sync validation
- Tests with coverage thresholds
- Duplicate-code check and production build
- README link check runs separately as a non-blocking advisory job

**`.github/workflows/security.yml`** - Security Scanning:

- Runs on push/PR and weekly schedule
- Full dependency audit across development and production dependencies
- CodeQL analysis for JavaScript/TypeScript security vulnerabilities (public repositories only)
- Semgrep scanning for XSS and JavaScript-specific security issues

**`.github/workflows/release.yml`** - Release:

- Started manually from the Actions UI or with `gh workflow run`
- No tag-push trigger: release tags are created by the workflow, not used to start it
- A `verify` job first checks that the triggering commit is contained in `main` and passes the CI release gate
- Only after verification does the release job bump (if requested), tag, build, and publish
- Releases are serialized so two runs cannot race on a version commit or tag

## Versioning

`package.json` is the single source of truth for the project version. npm keeps the root version fields in `package-lock.json` synchronized, and Rollup injects the package version into the generated userscript metadata. The production build checks that the generated `@version` matches `package.json`; `meta.json` contains userscript configuration, not a separately maintained version.

## How it fits together

```
Manual Release (bump: patch/minor/major)
  → verify triggering commit on main
  → run CI checks (including production audit and coverage)
  → npm version updates package.json + package-lock.json
  → commit to main (push is rejected if main moved)
  → create vX.Y.Z tag
  → build from tag and publish GitHub Release

Manual Release (bump: none[, tag: vX.Y.Z])
  → verify the triggering main commit
  → check out the selected existing tag
  → build that tag and create/update its GitHub Release
```

A re-release of an old tag verifies the triggering commit on `main`, then builds the selected historical tag. **The historical tag's own code is not re-run through the verify job.** The tag must exist and its `package.json` version must match the tag.

## Creating a Release

1. Open the **Actions** tab in your repository.
2. Select the **Release** workflow and click **Run workflow**.
3. Select **main** as the branch.
4. Choose the bump type:
   - **patch**: increments the patch component (for example, 0.1.0 → 0.1.1)
   - **minor**: increments the minor component (for example, 0.1.0 → 0.2.0)
   - **major**: increments the major component (for example, 0.1.0 → 1.0.0)
   - **none**: re-release an existing tag; leave **tag** empty for the latest tag, or enter a specific tag such as `v0.1.0`
5. Click **Run workflow**.

The verify job runs first. It checks the triggering commit against `main`, installs dependencies, audits production dependencies, runs lint/format/type/grant/duplicate checks, runs tests with coverage, and builds the userscript (including the generated-version check). Any failure stops the release.

The release job also validates that `package.json`'s `repository.url` points to the current repository. For a new version, it uses `npm version` to update `package.json` and `package-lock.json`, commits the bump, and pushes with `git push origin HEAD:main`. If `main` moved after verification, Git rejects the non-fast-forward push rather than overwriting newer work; run the workflow again from the updated `main`.

## CLI

Start a normal release:

```bash
gh workflow run release.yml -f bump=patch
```

Re-release a specific existing tag:

```bash
gh workflow run release.yml -f bump=none -f tag=v0.1.0
```

Manually pushing a tag does not trigger a release; tags are created by the workflow. There is no local-publish path: releases are built in CI from a tagged state, keeping the published artifact reproducible.

After publication, the latest userscript asset is available at `https://github.com/<user>/<repo>/releases/latest/download/userscript.user.js`.

## Re-releasing or recovering a failed release

For a new release, the workflow pushes the version commit and tag before dependency installation, building, and GitHub Release creation. If a later step fails, the commit and tag may already exist even though no GitHub Release was published. Fix the underlying problem, then run **Actions → Release → Run workflow** with `bump: none` (optionally specifying the tag) to publish the existing tag; do not bump the version again.

## Removing CI/CD

Simply delete the `.github/workflows/` folder if you don't need it.
