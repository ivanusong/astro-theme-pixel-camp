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

const USAGE = 'Usage: npm run new -- "Title" [slug] [--file]';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function loadEnvFiles() {
  for (const name of ['.env.local', '.env']) {
    const envPath = join(projectRoot, name);
    if (!existsSync(envPath)) continue;
    if (typeof process.loadEnvFile === 'function') {
      try {
        process.loadEnvFile(envPath);
      } catch {}
    }
  }
}

function normalizeSlug(input) {
  return input
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim()
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .pop()
    ?.replace(/^["'`]+|["'`]+$/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') ?? '';
}

async function generateSlugWithLlm(title) {
  const apiKey = process.env.PIXEL_CAMP_LLM_API_KEY || process.env.OPENAI_API_KEY;
  const customBaseUrl = process.env.PIXEL_CAMP_LLM_BASE_URL;
  const baseUrl = (customBaseUrl || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = process.env.PIXEL_CAMP_LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini';

  if (!apiKey && !customBaseUrl) return null;

  const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              'Convert the given blog post title into a concise English URL slug. Translate to English if needed. Output ONLY the slug using lowercase letters, numbers, and hyphens (2-5 words, e.g. getting-started-astro). No quotes, no explanation.',
          },
          { role: 'user', content: title },
        ],
      }),
    });
  } catch (error) {
    fail(`Failed to request LLM (${endpoint}): ${error.message}`);
  }

  if (!res.ok) {
    const body = (await res.text().catch(() => '')).slice(0, 200);
    fail(`LLM request failed (${res.status}): ${body || res.statusText}`);
  }

  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content;
  const slug = typeof raw === 'string' ? normalizeSlug(raw) : '';
  if (!SLUG_RE.test(slug)) {
    fail(`LLM returned an invalid slug: ${JSON.stringify(raw ?? '')}`);
  }
  return slug;
}

const argv = process.argv.slice(2);
const hasFile = argv.includes('--file');
const hasBundle = argv.includes('--bundle');
if (hasFile && hasBundle) fail('Cannot use --file and --bundle together');
const bundle = !hasFile;
const args = argv.filter(arg => arg !== '--file' && arg !== '--bundle');

if (args.includes('--help') || args.includes('-h')) {
  console.log(USAGE);
  process.exit(0);
}

const unknown = args.find(arg => arg.startsWith('-'));
if (unknown) fail(`Unknown argument: ${unknown}`);

if (args.length < 1 || args.length > 2) {
  fail(USAGE);
}

const [rawTitle, rawSlug] = args;
const title = rawTitle.trim();
if (!title) fail('Title cannot be empty');

let slug;
if (rawSlug !== undefined) {
  slug = rawSlug.trim().toLowerCase();
  if (!SLUG_RE.test(slug)) {
    fail('slug must use lowercase letters, numbers and hyphens, e.g. getting-started');
  }
} else {
  loadEnvFiles();
  const llmSlug = await generateSlugWithLlm(title);
  if (llmSlug) {
    slug = llmSlug;
    console.log(`Generated slug: ${slug}`);
  } else if (/^[\x20-\x7E]+$/.test(title) && SLUG_RE.test(normalizeSlug(title))) {
    slug = normalizeSlug(title);
  } else {
    fail(
      'Slug is required unless an LLM is configured (set PIXEL_CAMP_LLM_API_KEY or OPENAI_API_KEY, optionally *_BASE_URL and *_MODEL).'
    );
  }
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
