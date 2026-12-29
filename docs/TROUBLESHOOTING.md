# Common problems and fixes

### Build fails with "Cannot find module"
- Run `npm install` to ensure all dependencies are installed.
- If the lockfile is out of sync, run `npm install` and commit the resulting `package-lock.json`.

### Linting errors about GM_ functions
- TypeScript handles GM_ type checking via `@types/tampermonkey`.
- Add GM functions you use to `meta.json` grants.
- Run `npm run check-grants` to validate.

### Userscript not working in browser
- Check that all GM functions are listed in `meta.json` grants.
- Verify the `@match` pattern matches your target URLs.
- Check browser console for errors.

### TypeScript errors
- Ensure `@types/tampermonkey` is installed: `npm install --save-dev @types/tampermonkey`.
- Run `npm run type-check` to see all type errors.
- Check that your `tsconfig.json` is properly configured.

### Format/lint errors before commit
- Run `npm run validate` to check everything at once.
- Use `npm run lint:fix` and `npm run format` to auto-fix issues.

### Release failed
- **Before a tag exists:** fix the underlying issue and start a new release from **Actions → Release → Run workflow** on `main). Choose patch, minor, or major. If the version commit was already pushed and the tag exists, do not bump again.
- **After a tag exists:** recover it by running **Actions → Release → Run workflow** from `main) and entering the exact existing tag in **Existing tag to recover**. The workflow rebuilds that tagged commit, never moves the tag, creates a missing GitHub Release, adds only a missing userscript asset, and publishes an existing draft.
- The bump dropdown is ignored when an existing tag is supplied. Do not select a new bump for recovery.
- Check that the tag's version matches `package.json` at that tag and that the tagged commit is contained in `main`.
- If a GitHub Release exists but its tag is missing, stop and investigate; do not recreate or guess the tag.
- Template-mode releases publish source only. Userscript-mode releases build and attach `userscript.user.js`.
