#!/usr/bin/env node

/**
 * Gates `npm audit` results: fails on any high/critical vulnerability that is
 * that is not covered by a current, documented exception.
 *
 * Usage: npm audit --audit-level=high --json > npm-audit.json && node scripts/audit-gate.js
 */

import fs from 'fs';

const REPORT = 'npm-audit.json';

let raw;
try {
  raw = fs.readFileSync(REPORT, 'utf8');
} catch {
  console.error(`npm audit gate: cannot read ${REPORT} — fail closed.`);
  process.exit(1);
}

let report;
try {
  report = JSON.parse(raw);
} catch {
  console.error(`npm audit gate: ${REPORT} is not valid JSON — fail closed.`);
  process.exit(1);
}

if (!report || typeof report !== 'object' || !report.vulnerabilities) {
  console.error(`npm audit gate: ${REPORT} has no vulnerabilities data — fail closed.`);
  process.exit(1);
}

const vulnerabilities = report.vulnerabilities;

const findings = Object.values(vulnerabilities).filter((vuln) => {
  const severity = String(vuln.severity ?? '').toLowerCase();
  return severity === 'high' || severity === 'critical';
});

if (findings.length > 0) {
  for (const vuln of findings) {
    const sources = (vuln.via ?? [])
      .map((entry) => (typeof entry === 'string' ? entry : (entry.url ?? entry.name ?? 'unknown')))
      .join(', ');
    console.error(`${vuln.name}: ${vuln.severity} — ${sources}`);
  }
  process.exit(1);
}

console.log('npm audit: no unignored high/critical vulnerabilities');
