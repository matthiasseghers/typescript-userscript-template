#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const { version } = readJson('package.json');
const metadata = readJson('meta.json');
const output = readFileSync(path.join(root, 'dist', 'userscript.user.js'), 'utf8');

if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version ?? '')) {
  throw new Error('package.json must contain a valid x.y.z version.');
}
if (Object.hasOwn(metadata, 'version')) {
  throw new Error('Remove version from meta.json; package.json is the single source of truth.');
}
const versionLine = new RegExp('^\\s*//\\s*@version\\s+' + version.replaceAll('.', '\\\\.') + '\\s*
console.log('Built userscript version matches package.json (' + version + ').');
);
if (!output.split(/\r?\n/).some((line) => versionLine.test(line))) {
  throw new Error('Built userscript @version does not match package.json (' + version + ').');
}
console.log('Built userscript version matches package.json (' + version + ').');
