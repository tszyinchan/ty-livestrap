import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const legalDir = join(root, 'src', 'app', 'features', 'legal');

const notices = {
  en: 'Translations are provided for convenience. If there is any inconsistency, the English version prevails.',
  'zh-Hant': '本譯本僅供參考。如譯本與英文版本有任何不一致，以英文版本為準。',
  'zh-Hans': '本译本仅供参考。如译本与英文版本有任何不一致，以英文版本为准。',
};

const pages = ['terms', 'privacy'];
const langs = ['en', 'zh-Hant', 'zh-Hans'];
const problems = [];

const scratch = mkdtempSync(join(tmpdir(), 'livestrap-legal-'));

try {
  const catalog = readFileSync(join(legalDir, 'legal-catalog.ts'), 'utf8');
  const legalUpdated = catalog.match(/export const LEGAL_UPDATED = '(\d{4}-\d{2}-\d{2})'/);
  if (!legalUpdated) {
    problems.push('LEGAL_UPDATED must be a YYYY-MM-DD string in legal-catalog.ts');
  }

  const loaded = {};
  for (const page of pages) {
    loaded[page] = {};
    for (const lang of langs) {
      loaded[page][lang] = await loadDocument(page, lang);
    }
  }

  for (const page of pages) {
    for (const lang of langs) {
      checkShape(page, lang, loaded[page][lang]);
    }
    align(page, 'zh-Hant', loaded[page]['zh-Hant'], loaded[page].en);
    align(page, 'zh-Hans', loaded[page]['zh-Hans'], loaded[page].en);
  }

  if (problems.length > 0) {
    for (const problem of problems) console.error(problem);
    process.exit(1);
  }

  for (const page of pages) {
    const doc = loaded[page].en;
    const headings = doc.sections.filter((section) => section.heading !== null).length;
    const paragraphs = doc.sections.map((section) => section.paragraphs.length).join(',');
    console.log(
      `${page}: sections=${doc.sections.length} headings=${headings} paragraphs=[${paragraphs}] lists=0`,
    );
  }
  console.log('legal ok');
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

function checkShape(page, lang, doc) {
  if (!doc || !Array.isArray(doc.sections)) {
    problems.push(`${page} ${lang}: not a legal document`);
    return;
  }
  if (doc.notice !== notices[lang]) problems.push(`${page} ${lang}: notice text differs`);
  walkStrings(doc, (value) => {
    if (value.includes('[CONFIRM]')) problems.push(`${page} ${lang}: contains [CONFIRM]`);
  });
  const seen = new Set();
  for (const section of doc.sections) {
    if (!section.id) problems.push(`${page} ${lang}: section is missing an id`);
    if (seen.has(section.id)) problems.push(`${page} ${lang}: duplicate section ${section.id}`);
    seen.add(section.id);
    if (section.heading !== null && typeof section.heading !== 'string') {
      problems.push(`${page}: section ${section.id} heading is not text in ${lang}`);
    }
    if (section.heading === '') problems.push(`${page}: section ${section.id} has an empty heading in ${lang}`);
    if (!Array.isArray(section.paragraphs) || section.paragraphs.length === 0) {
      problems.push(`${page}: section ${section.id || '(missing id)'} has no paragraphs in ${lang}`);
    }
  }
}

function align(page, lang, translated, english) {
  if (!translated?.sections || !english?.sections) return;
  if (translated.sections.length !== english.sections.length) {
    problems.push(
      `${page}: section count ${lang}=${translated.sections.length} en=${english.sections.length}`,
    );
  }
  const headingCount = (doc) => doc.sections.filter((section) => section.heading !== null).length;
  if (headingCount(translated) !== headingCount(english)) {
    problems.push(
      `${page}: heading count ${lang}=${headingCount(translated)} en=${headingCount(english)}`,
    );
  }
  const count = Math.max(translated.sections.length, english.sections.length);
  for (let index = 0; index < count; index += 1) {
    const left = translated.sections[index];
    const right = english.sections[index];
    const name = left?.id ?? right?.id ?? String(index + 1);
    if (!left || !right) {
      problems.push(`${page}: section ${name} missing in ${left ? 'en' : lang}`);
      continue;
    }
    if (left.id !== right.id) {
      problems.push(`${page}: section ${left.id} is ${right.id} in en`);
    }
    const leftHeading = left.heading !== null;
    const rightHeading = right.heading !== null;
    if (leftHeading !== rightHeading) {
      problems.push(`${page}: section ${right.id} heading mismatch in ${lang}`);
    }
    if (left.paragraphs.length !== right.paragraphs.length) {
      problems.push(
        `${page}: section ${right.id} paragraph count ${lang}=${left.paragraphs.length} en=${right.paragraphs.length}`,
      );
    }
    const paragraphs = Math.max(left.paragraphs.length, right.paragraphs.length);
    for (let paragraph = 0; paragraph < paragraphs; paragraph += 1) {
      const a = linksOf(left.paragraphs[paragraph]);
      const b = linksOf(right.paragraphs[paragraph]);
      if (!sameList(a, b)) {
        problems.push(
          `${page}: section ${right.id} paragraph ${paragraph + 1} links ${lang}=[${a.join(', ')}] en=[${b.join(', ')}]`,
        );
      }
    }
  }
}

function linksOf(paragraph) {
  if (!paragraph?.runs) return ['(missing)'];
  const links = [];
  for (const run of paragraph.runs) {
    if (run.kind === 'host') links.push(`host:${run.text}`);
    else if (run.kind === 'route') links.push(`route:${run.path}`);
    else if (run.kind === 'mail') links.push(`mail:${run.address}`);
    else if (run.kind !== 'text') links.push(`unknown:${String(run.kind)}`);
  }
  return links;
}

function sameList(left, right) {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

function walkStrings(value, visit) {
  if (typeof value === 'string') {
    visit(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) walkStrings(item, visit);
    return;
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) walkStrings(item, visit);
  }
}

async function loadDocument(page, lang) {
  const sourceName = join('content', `${page}.${lang}.ts`);
  emit(join(legalDir, 'legal-document.model.ts'), join(scratch, 'legal-document.model.mjs'));
  const emitted = emit(join(legalDir, sourceName), join(scratch, 'content', `${page}.${lang}.mjs`));
  const module = await import(pathToFileURL(emitted).href);
  const exportName = {
    'terms:en': 'termsEn',
    'terms:zh-Hant': 'termsZhHant',
    'terms:zh-Hans': 'termsZhHans',
    'privacy:en': 'privacyEn',
    'privacy:zh-Hant': 'privacyZhHant',
    'privacy:zh-Hans': 'privacyZhHans',
  }[`${page}:${lang}`];
  return module[exportName];
}

function emit(sourceFile, outFile) {
  const source = readFileSync(sourceFile, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      verbatimModuleSyntax: false,
    },
    fileName: sourceFile,
  }).outputText.replaceAll("from '../legal-document.model'", "from '../legal-document.model.mjs'");
  mkdirFor(outFile);
  writeFileSync(outFile, output);
  return outFile;
}

function mkdirFor(file) {
  mkdirSync(dirname(file), { recursive: true });
}
