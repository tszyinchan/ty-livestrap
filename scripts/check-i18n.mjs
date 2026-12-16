import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'i18n');
const targets = ['zh-TW', 'zh-HK', 'zh-CN'];
const paramPattern = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

const source = flatten(readJson('en'));
const problems = [];

for (const lang of targets) {
  const translated = flatten(readJson(lang));
  for (const key of source.keys()) {
    if (!translated.has(key)) problems.push(`${lang}: missing ${key}`);
  }
  for (const key of translated.keys()) {
    if (!source.has(key)) problems.push(`${lang}: extra ${key}`);
  }
  for (const [key, value] of source) {
    if (!translated.has(key)) continue;
    const other = translated.get(key);
    if (!sameParams(paramsOf(value), paramsOf(other))) {
      problems.push(
        `${lang}: params ${key} en=[${paramsOf(value).join(', ')}] ${lang}=[${paramsOf(other).join(', ')}]`,
      );
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}

console.log(`i18n ok: ${source.size} keys in en, ${targets.join(', ')}`);

function readJson(lang) {
  return JSON.parse(readFileSync(join(root, `${lang}.json`), 'utf8'));
}

function flatten(value, prefix = '', out = new Map()) {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out);
    }
    return out;
  }
  if (typeof value !== 'string') {
    throw new Error(`${prefix || '(root)'} is not a string`);
  }
  out.set(prefix, value);
  return out;
}

function paramsOf(text) {
  return [...String(text).matchAll(paramPattern)].map((match) => match[1]);
}

function sameParams(left, right) {
  if (left.length !== right.length) return false;
  const a = [...left].sort();
  const b = [...right].sort();
  return a.every((name, index) => name === b[index]);
}
