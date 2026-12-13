#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const projectRoot = process.cwd();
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
  console.log('Usage: npm run new -- "Title" slug [--bundle]');
  process.exit(0);
}

const unknown = args.find(arg => arg.startsWith('-'));
if (unknown) fail(`Unknown argument: ${unknown}`);

if (args.length !== 2) {
  fail('Usage: npm run new -- "Title" slug [--bundle]');
}

const [rawTitle, rawSlug] = args;
const title = rawTitle.trim();
const slug = rawSlug.trim().toLowerCase();

if (!title) fail('Title cannot be empty');
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  fail('slug must use lowercase letters, numbers and hyphens, e.g. getting-started');
}

function extractSlug(frontmatter) {
  const match = frontmatter.match(/^slug:\s*(.+?)\s*$/m);
  if (!match) return undefined;
  let value = match[1];
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  } else {
    value = value.replace(/\s+#.*$/, '').trim();
  }
  return value || undefined;
}

// Entries from different dates can share a URL.
if (existsSync(blogDir)) {
  for (const entry of readdirSync(blogDir, { recursive: true })) {
    const relPath = String(entry).replaceAll('\\', '/');
    if (!/\.mdx?$/i.test(relPath)) continue;
    const fullPath = join(blogDir, relPath);
    if (!statSync(fullPath).isFile()) continue;
    const text = readFileSync(fullPath, 'utf8');
    const header = text.match(/^---\r?\n([\s\S]*?)^---\s*$/m);
    const id = (header && extractSlug(header[1])) ?? relPath.replace(/(\/index)?\.mdx?$/i, '');
    if (id === slug) fail(`Slug already used by: ${relPath}`);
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
