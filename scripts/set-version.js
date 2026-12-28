#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { resolveProjectRoot, versionPattern } from './version-utils.js';

const args = process.argv.slice(2);
const usage = 'Usage: node scripts/set-version.js <x.y.z> [--root <dir>]';
const root = resolveProjectRoot(args, 1);
const [version] = args;

if (!root || !versionPattern.test(version ?? '')) {
  console.error(usage);
  console.error('Version must use x.y.z numeric form without leading zeroes.');
  process.exit(1);
}

const readJson = (file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const meta = readJson('meta.json');
const pkg = readJson('package.json');
const lock = readJson('package-lock.json');

if (!lock.packages?.['']) {
  console.error('package-lock.json is missing its root package entry.');
  process.exit(1);
}

meta.version = version;
pkg.version = version;
lock.version = version;
lock.packages[''].version = version;

for (const [file, value] of [
  ['meta.json', meta],
  ['package.json', pkg],
  ['package-lock.json', lock],
]) {
  writeFileSync(path.join(root, file), JSON.stringify(value, null, 2) + '\n', 'utf8');
  console.log('Updated ' + file + ' to ' + version);
}
