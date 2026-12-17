import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(root, 'src', 'app', 'core', 'app-release.ts'), 'utf8');
const problems = [];

const block = source.match(/export const APP_RELEASE = \{([\s\S]*?)\} as const/);
if (!block) {
  problems.push('APP_RELEASE is missing from src/app/core/app-release.ts');
} else {
  const body = block[1];
  if (/^\s*version\s*:/m.test(body)) {
    problems.push('APP_RELEASE stores major, minor, and patch. Do not add a version string.');
  }
  const major = numberField(body, 'major');
  const minor = numberField(body, 'minor');
  const patch = numberField(body, 'patch');
  const versionDate = stringField(body, 'versionDate');
  if (versionDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(versionDate)) {
    problems.push(`APP_RELEASE.versionDate must be YYYY-MM-DD, found ${versionDate}`);
  }
  if (major !== null && minor !== null && patch !== null && versionDate !== null) {
    const version = `${major}.${minor}.${patch}`;
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
    if (pkg.version !== version) {
      problems.push(`package.json version is ${pkg.version}; APP_RELEASE is ${version}`);
    }
    if (lock.version !== version) {
      problems.push(`package-lock.json version is ${lock.version}; APP_RELEASE is ${version}`);
    }
    if (lock.packages?.['']?.version !== version) {
      problems.push(`package-lock.json packages[""].version is ${lock.packages?.['']?.version}; APP_RELEASE is ${version}`);
    }
    const notes = source.match(/export const APP_RELEASES[\s\S]*?=\s*\[/);
    const first = notes
      ? source.slice(notes.index).match(/\{\s*major:\s*(\d+),\s*minor:\s*(\d+),\s*patch:\s*(\d+),\s*versionDate:\s*'([^']+)'/)
      : null;
    if (!first) {
      problems.push('APP_RELEASES[0] must start with major, minor, patch, and versionDate');
    } else if (first[1] !== String(major) || first[2] !== String(minor) || first[3] !== String(patch) || first[4] !== versionDate) {
      problems.push(`APP_RELEASES[0] is ${first[1]}.${first[2]}.${first[3]} ${first[4]}; APP_RELEASE is ${version} ${versionDate}`);
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}

console.log(`release ok ${readVersion(source)}`);

function numberField(body, name) {
  const match = body.match(new RegExp(`\\b${name}:\\s*(\\d+)`));
  if (!match) {
    problems.push(`APP_RELEASE.${name} is missing`);
    return null;
  }
  return Number(match[1]);
}

function stringField(body, name) {
  const match = body.match(new RegExp(`\\b${name}:\\s*'([^']*)'`));
  if (!match) {
    problems.push(`APP_RELEASE.${name} is missing`);
    return null;
  }
  return match[1];
}

function readVersion(text) {
  const match = text.match(/export const APP_RELEASE = \{([\s\S]*?)\} as const/);
  if (!match) return '';
  const major = match[1].match(/\bmajor:\s*(\d+)/)?.[1];
  const minor = match[1].match(/\bminor:\s*(\d+)/)?.[1];
  const patch = match[1].match(/\bpatch:\s*(\d+)/)?.[1];
  return `${major}.${minor}.${patch}`;
}
