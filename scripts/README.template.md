# {{name}}

{{description}}

## Installation

Install from [GitHub Releases](https://github.com/{{userRepo}}/releases/latest):

```
https://github.com/{{userRepo}}/releases/latest/download/userscript.user.js
```

## Configuration

Edit `meta.json` to configure your userscript metadata before your first release. The version is maintained in `package.json` and injected during the build:

- **name** — display name shown in your userscript manager
- **match** — URL patterns where the script runs (e.g. `https://example.com/*`)
- **grant** — GM APIs your script uses (e.g. `GM_setValue`, `GM_xmlhttpRequest`)

## Development

```bash
npm run dev          # Watch mode with sourcemaps
npm run build        # Production build
npm run type-check   # TypeScript type checking
npm test             # Run tests (CI enforces 80% coverage)
npm run validate     # All checks (run before pushing)
npm run lint         # Lint src and test files
```

## Documentation

This project ships with guides under `docs/`:

- [docs/DEVELOPING.md](docs/DEVELOPING.md) — writing and building your userscript
- [docs/CI-CD.md](docs/CI-CD.md) — workflows, releases, and recovery
- [docs/UPDATING.md](docs/UPDATING.md) — adopting template updates
- [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) — common problems and fixes

## Checking GM API Grants

Run `npm run check-grants` after adding any new `GM_*` or `GM.*` API calls. It scans your source files and warns if a grant is missing from `meta.json`, or if a declared grant is unused.

## CI/CD & Releases

This project is in **userscript mode**, set automatically by the setup wizard through `package.json`'s `projectMode` property. You do not choose a release mode.

1. Go to **Actions → Release → Run workflow** and select a patch, minor, or major version bump.
2. Leave the existing-tag field empty for a new release. The workflow bumps `package.json` and `package-lock.json`, creates the version commit and tag, builds the userscript, and publishes the GitHub Release.
3. To recover an incomplete release, enter its existing tag in the recovery field. The workflow does not bump the version or move the tag; it only creates or completes the release and adds a missing userscript asset.

Pushing a `v*` tag also starts the same release pipeline. Ordinary branch pushes do not publish releases. The workflow reports the detected mode in its run summary. See [docs/CI-CD.md](docs/CI-CD.md) for the full release and recovery behaviour.

Your version starts at `0.1.0`. If you kept the `templateProvenance` record during setup, `package.json` notes which template version this project started from — see the template repository's README for how to adopt template updates.

## License

MIT