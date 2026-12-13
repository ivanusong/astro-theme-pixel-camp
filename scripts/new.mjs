import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const projectRoot = resolve(import.meta.dir, '..');
const blogDir = join(projectRoot, 'src/content/blog');
const display = path => relative(projectRoot, path);

function fail(message) {
  console.error(message);
  process.exit(1);
}

const argv = process.argv.slice(2);
const bundle = argv.includes('--bundle');
const args = argv.filter(arg => arg !== '--bundle');

if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: bun run new "Title" slug [--bundle]');
  process.exit(0);
}

const unknown = args.find(arg => arg.startsWith('-'));
if (unknown) fail(`Unknown argument: ${unknown}`);

if (args.length !== 2) {
  fail('Usage: bun run new "Title" slug [--bundle]');
}

const [rawTitle, rawSlug] = args;
const title = rawTitle.trim();
const slug = rawSlug.trim().toLowerCase();

if (!title) fail('Title cannot be empty');
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  fail('slug must use lowercase letters, numbers and hyphens, e.g. getting-started');
}

// Entries from different dates can share a URL.
if (existsSync(blogDir)) {
  for (const path of new Bun.Glob('**/*.{md,mdx}').scanSync(blogDir)) {
    const text = await Bun.file(join(blogDir, path)).text();
    const header = text.match(/^---\r?\n([\s\S]*?)^---\s*$/m);
    const id = (header && Bun.YAML.parse(header[1])?.slug) ?? path.replace(/(\/index)?\.mdx?$/, '');
    if (id === slug) fail(`Slug already used by: ${path}`);
  }
}

const now = new Date();
const year = String(now.getFullYear());
const month = String(now.getMonth() + 1).padStart(2, '0');
const day = String(now.getDate()).padStart(2, '0');
const date = `${year}-${month}-${day}`;
const base = join(blogDir, year, `${month}-${day}-${slug}`);
const target = bundle ? join(base, 'index.md') : `${base}.md`;

if (existsSync(`${base}.md`)) fail(`File already exists: ${display(`${base}.md`)}`);
if (existsSync(base)) fail(`Directory already exists: ${display(base)}`);

mkdirSync(bundle ? base : join(blogDir, year), { recursive: true });

const frontmatter = `---
title: ${JSON.stringify(title)}
description: ''
pubDate: ${date}
slug: ${slug}
draft: true
---

`;

try {
  writeFileSync(target, frontmatter, { flag: 'wx' });
} catch (error) {
  if (error.code === 'EEXIST') fail(`Already exists: ${display(target)}`);
  throw error;
}

console.log(`Created ${display(target)}`);
