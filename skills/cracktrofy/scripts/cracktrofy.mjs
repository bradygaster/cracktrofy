#!/usr/bin/env node
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const assets = resolve(dirname(fileURLToPath(import.meta.url)), '../assets');
const hash = value => createHash('sha256').update(value).digest('hex');
const json = value => `${JSON.stringify(value, null, 2)}\n`;
const fail = message => { throw new Error(message); };
const text = (value, label, max = 12000) => {
  if (typeof value !== 'string' || value.length > max) fail(`Invalid ${label} (text, max ${max} characters).`);
};

function localPath(root, path) {
  if (typeof path !== 'string' || !path || isAbsolute(path) || path.includes('\\') ||
      path.split('/').some(part => !part || part === '.' || part === '..' || part === '.git' || part === 'node_modules')) {
    fail(`Expected a repository-relative path without traversal: ${path}`);
  }
  const target = resolve(root, path);
  let cursor = root;
  for (const part of path.split('/')) {
    cursor = join(cursor, part);
    try {
      if (lstatSync(cursor).isSymbolicLink()) fail(`Symlinks are not supported: ${path}`);
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }
  }
  return target;
}

function readSource(repo, path) {
  const file = localPath(repo, path);
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.size > 131072) fail(`Source must be a regular UTF-8 file <=128 KiB: ${path}`);
  const bytes = readFileSync(file);
  const content = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  if (content.includes('\0')) fail(`Binary source is not supported: ${path}`);
  let title = content.match(/^#\s+(.+)$/m)?.[1]?.trim() || path;
  let summary = '';
  if (path === 'package.json') {
    const pkg = JSON.parse(content);
    title = typeof pkg.name === 'string' ? pkg.name : path;
    summary = [typeof pkg.description === 'string' ? pkg.description : '',
      typeof pkg.version === 'string' ? `Declared version: ${pkg.version}` : ''].filter(Boolean).join('\n');
  } else {
    summary = content.replace(/```[\s\S]*?```/g, '').split(/\n\s*\n/)
      .map(block => block.trim()).find(block => block && !/^[#<!|]/.test(block)) || '';
  }
  return { path, sha256: hash(bytes), bytes: bytes.length, title: title.slice(0, 180),
    summary: summary.slice(0, 700), id: `source-${hash(path).slice(0, 16)}` };
}

function validateDeck(deck) {
  if (deck.schemaVersion !== 1) fail('Unsupported deck schemaVersion (expected 1).');
  text(deck.title, 'deck title', 180);
  if (!deck.title.trim()) fail('Deck title cannot be empty.');
  if (!Array.isArray(deck.sources) || deck.sources.length > 40 || new Set(deck.sources).size !== deck.sources.length) {
    fail('sources must be a unique array with at most 40 paths.');
  }
  if (!Array.isArray(deck.slides) || !deck.slides.length || deck.slides.length > 100) fail('Expected 1-100 curated slides.');
  const ids = new Set(['repository-inventory']);
  for (const source of deck.sources) {
    text(source, 'source path', 500);
    ids.add(`source-${hash(source).slice(0, 16)}`);
  }
  for (const slide of deck.slides) {
    if (typeof slide.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slide.id) || ids.has(slide.id)) fail(`Duplicate or invalid slide ID: ${slide.id}`);
    ids.add(slide.id);
    if (slide.kind !== 'story') fail(`Unknown slide kind: ${slide.kind}`);
    text(slide.title, 'slide title', 180);
    if (!slide.title.trim()) fail('Slide title cannot be empty.');
    text(slide.body, 'slide body');
    if (slide.notes !== undefined) text(slide.notes, 'speaker notes');
    if (slide.evidence !== undefined) {
      if (!Array.isArray(slide.evidence)) fail('evidence must be an array.');
      for (const entry of slide.evidence) {
        if (!entry || !deck.sources.includes(entry.path) || !/^[a-f0-9]{64}$/.test(entry.sha256)) {
          fail('Each evidence entry needs a selected source path and SHA-256.');
        }
      }
    }
  }
}

function collect(repo, out, deck) {
  const files = execFileSync('git', ['-C', repo, 'ls-files', '-z', '--cached'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    .split('\0').filter(Boolean).filter(path => path !== out && !path.startsWith(`${out}/`)).sort();
  const counts = new Map();
  for (const path of files) {
    const extension = extname(path).toLowerCase() || '(no extension)';
    counts.set(extension, (counts.get(extension) || 0) + 1);
  }
  return {
    schemaVersion: 1,
    collectorVersion: '0.1.0',
    sources: deck.sources.map(path => {
      if (path === out || path.startsWith(`${out}/`)) fail('Sources cannot be inside the generated output.');
      return readSource(repo, path);
    }),
    inventory: {
      method: 'git ls-files --cached; excludes presentation output; includes indexed paths even if deleted in worktree',
      trackedFiles: files.length,
      pathsSha256: hash(files.join('\0')),
      extensions: [...counts].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([extension, count]) => ({ extension, count }))
    }
  };
}

function render(deck, snapshot) {
  const sources = new Map(snapshot.sources.map(source => [source.path, source]));
  const story = deck.slides.map(slide => ({
    ...slide, label: 'Curated story',
    evidence: (slide.evidence || []).map(entry => ({
      ...entry, stale: sources.get(entry.path).sha256 !== entry.sha256
    }))
  }));
  const generated = snapshot.sources.map(source => ({
    id: source.id, kind: 'source', label: 'Source excerpt', title: source.title,
    body: source.summary || 'No prose excerpt found. Review the source document.',
    notes: `Extracted deterministically from ${source.path}. This is an excerpt, not an agent-written summary.`,
    evidence: [{ path: source.path, sha256: source.sha256, stale: false }]
  }));
  generated.push({
    id: 'repository-inventory', kind: 'inventory', label: 'Repository pulse',
    title: 'The shape of the source.',
    body: `${snapshot.inventory.trackedFiles} tracked paths`,
    notes: `${snapshot.inventory.method}. Counts describe indexed paths, not code quality or adoption. Path-list SHA-256: ${snapshot.inventory.pathsSha256}`,
    extensions: snapshot.inventory.extensions, evidence: []
  });
  return { title: deck.title, slides: [story[0], ...generated, ...story.slice(1)] };
}

function outputFiles(deck, snapshot) {
  const data = JSON.stringify(render(deck, snapshot)).replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return new Map([
    ['snapshot.json', json(snapshot)],
    ['data.js', `// Generated by Cracktrofy. Edit deck.json, then refresh.\nwindow.CracktrofyData = ${data};\n`],
    ...['index.html', 'style.css', 'theme.css', 'runtime.js', 'LICENSE', 'NOTICE'].map(file => [file, readFileSync(join(assets, file), 'utf8')])
  ]);
}

function writeChanged(file, content) {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return false;
  const temp = `${file}.${randomUUID()}.tmp`;
  writeFileSync(temp, content, { flag: 'wx' });
  renameSync(temp, file);
  return true;
}

export function main(args = process.argv.slice(2)) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    repo: { type: 'string', default: '.' }, out: { type: 'string', default: 'cracktro' },
    source: { type: 'string', multiple: true }, help: { type: 'boolean', short: 'h' }
  } });
  if (values.help) {
    console.log('cracktrofy <init|refresh|check> [--repo DIR] [--out RELATIVE_DIR] [--source RELATIVE_FILE ...]\n--source is init-only. Edit deck.json sources to change refresh inputs.');
    return;
  }
  const [command] = positionals;
  if (positionals.length !== 1 || !['init', 'refresh', 'check'].includes(command)) fail('Expected init, refresh, or check. Use --help.');
  if (command !== 'init' && values.source) fail('--source is init-only; edit deck.json sources instead.');
  const repo = realpathSync(resolve(values.repo));
  const gitRoot = realpathSync(execFileSync('git', ['-C', repo, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim());
  if (repo !== gitRoot) fail('--repo must name the Git repository root.');
  const out = values.out;
  const output = localPath(repo, out);
  const deckFile = localPath(repo, `${out}/deck.json`);
  let deck;
  if (command === 'init') {
    if (existsSync(output)) fail(`Output already exists: ${out}. Choose another --out, or refresh an existing deck.`);
    const sources = values.source || ['README.md', ...(existsSync(join(repo, 'package.json')) ? ['package.json'] : [])];
    deck = { schemaVersion: 1, title: sources.length ? readSource(repo, sources[0]).title : 'Repository transmission', sources, slides: [
      { id: 'opening', kind: 'story', title: 'Every repository has a signal.',
        body: 'A source-backed tour of what is here, and what comes next.',
        notes: 'Curate this opening for your audience. Source excerpts and inventory follow.', evidence: [] },
      { id: 'next', kind: 'story', title: 'Keep the story moving.',
        body: 'Curate deck.json. Refresh when the source changes. Share only after review.',
        notes: 'Illustrative authoring guidance, not a claim about this repository.', evidence: [] }
    ] };
  } else {
    deck = JSON.parse(readFileSync(deckFile, 'utf8'));
  }
  validateDeck(deck);
  const snapshot = collect(repo, out, deck);
  const files = outputFiles(deck, snapshot);
  // Preflight every destination before making any changes.
  for (const file of files.keys()) {
    const target = localPath(repo, `${out}/${file}`);
    if (existsSync(target) && !lstatSync(target).isFile()) fail(`Output is not a regular file: ${file}`);
    if (deck.sources.includes(`${out}/${file}`)) fail('An output cannot also be a source.');
  }
  if (command === 'check') {
    const stale = [...files].filter(([file, content]) => !existsSync(join(output, file)) || readFileSync(join(output, file), 'utf8') !== content);
    if (stale.length) fail(`Stale generated files: ${stale.map(([file]) => file).join(', ')}. Run refresh.`);
    console.log('Generated files are current.');
    return;
  }
  mkdirSync(output, { recursive: true });
  if (command === 'init') writeChanged(deckFile, json(deck));
  let changed = 0;
  for (const [file, content] of files) if (writeChanged(join(output, file), content)) changed++;
  console.log(`${command}: ${changed} generated files changed in ${relative(repo, output).split(sep).join('/')}.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(`Cracktrofy: ${error.message}`); process.exitCode = 1; }
}
