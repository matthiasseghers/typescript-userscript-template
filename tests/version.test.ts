/// <reference types="node" />
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const setVersionScript = path.join(root, 'scripts', 'set-version.js');
const checkVersionScript = path.join(root, 'scripts', 'check-version-sync.js');

let tempRoot: string;

function writeFixtures() {
  writeFileSync(path.join(tempRoot, 'meta.json'), JSON.stringify({ version: '0.1.0' }, null, 2));
  writeFileSync(
    path.join(tempRoot, 'package.json'),
    JSON.stringify({ name: 'fixture', version: '0.1.0' }, null, 2)
  );
  writeFileSync(
    path.join(tempRoot, 'package-lock.json'),
    JSON.stringify(
      {
        name: 'fixture',
        version: '0.1.0',
        lockfileVersion: 3,
        packages: { '': { name: 'fixture', version: '0.1.0' } },
      },
      null,
      2
    )
  );
}

function run(script: string, ...args: string[]) {
  return execFileSync(process.execPath, [script, ...args, '--root', tempRoot], {
    encoding: 'utf8',
  });
}

function readJson(file: string) {
  return JSON.parse(readFileSync(path.join(tempRoot, file), 'utf8'));
}

describe('version scripts', () => {
  beforeEach(() => {
    tempRoot = mkdtempSync(path.join(os.tmpdir(), 'version-scripts-'));
    writeFixtures();
  });

  afterEach(() => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('updates all version fields together', () => {
    run(setVersionScript, '0.2.0');

    expect(readJson('meta.json').version).toBe('0.2.0');
    expect(readJson('package.json').version).toBe('0.2.0');
    expect(readJson('package-lock.json').version).toBe('0.2.0');
    expect(readJson('package-lock.json').packages[''].version).toBe('0.2.0');
  });

  it('accepts synchronized version files', () => {
    expect(run(checkVersionScript)).toContain('Versions in sync (0.1.0)');
  });

  it('rejects mismatched version fields', () => {
    const pkg = readJson('package.json');
    pkg.version = '0.2.0';
    writeFileSync(path.join(tempRoot, 'package.json'), JSON.stringify(pkg));

    expect(() => run(checkVersionScript)).toThrow();
  });

  it('rejects missing version fields', () => {
    const pkg = readJson('package.json');
    delete pkg.version;
    writeFileSync(path.join(tempRoot, 'package.json'), JSON.stringify(pkg));

    expect(() => run(checkVersionScript)).toThrow();
  });

  it('rejects invalid versions without modifying the files', () => {
    expect(() => run(setVersionScript, '01.2.3')).toThrow();
    expect(readJson('meta.json').version).toBe('0.1.0');
    expect(readJson('package.json').version).toBe('0.1.0');
    expect(readJson('package-lock.json').version).toBe('0.1.0');
  });
});
