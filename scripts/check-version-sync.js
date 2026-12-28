#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { resolveProjectRoot, versionPattern } from './version-utils.js';

const args = process.argv.slice(2);
const usage = 'Usage: node scripts/check-version-sync.js [--root <dir>]';
const root = resolveProjectRoot(args, 0);

if (!root) {
  console.error(usage);
  process.exit(1);
}

const read = (file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const lock = read('package-lock.json');
const versions = {
  'meta.json': read('meta.json').version,
  'package.json': read('package.json').version,
  'package-lock.json': lock.version,
  'package-lock.json (root package)': lock.packages?.['']?.version,
};

const invalid = Object.entries(versions).filter(
  ([, version]) => typeof version !== 'string' || !versionPattern.test(version)
);
if (invalid.length > 0) {
  console.error('Missing or invalid version fields:');
  for (const [file, version] of invalid) console.error('  ' + file + ': ' + String(version));
  process.exit(1);
}

const distinct = new Set(Object.values(versions));
if (distinct.size !== 1) {
  console.error('Version mismatch:');
  for (const [file, version] of Object.entries(versions)) {
    console.error('  ' + file + ': ' + version);
  }
  console.error('Use the Release workflow or scripts/set-version.js.');
  process.exit(1);
}

console.log('Versions in sync (' + [...distinct][0] + ')');
