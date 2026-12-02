import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const cli = resolve('skills/cracktrofy/scripts/cracktrofy.mjs');
const scratch = resolve('.scratch');
mkdirSync(scratch, { recursive: true });

function fixture(t) {
  const repo = mkdtempSync(join(scratch, 'core-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  execFileSync('git', ['init', '-q', repo]);
  writeFileSync(join(repo, 'README.md'), '# Observatory\n\nRead small signals from local files.\n');
  writeFileSync(join(repo, 'package.json'), '{"name":"observatory","version":"1.0.0","scripts":{"postinstall":"DO NOT RUN"}}\n');
  execFileSync('git', ['-C', repo, 'add', '.']);
  return repo;
}
function run(repo, command, ...args) {
  return spawnSync(process.execPath, [cli, command, '--repo', repo, ...args], { encoding: 'utf8' });
}
function ok(result) {
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
}
const read = (repo, file) => readFileSync(join(repo, 'cracktro', file), 'utf8');
const readJson = (repo, file) => JSON.parse(read(repo, file));
function data(repo) {
  const context = { window: {} };
  vm.runInNewContext(read(repo, 'data.js'), context);
  return JSON.parse(JSON.stringify(context.window.CracktrofyData));
}
const digest = value => createHash('sha256').update(value).digest('hex');
function bytes(repo) {
  return readdirSync(join(repo, 'cracktro')).map(file => [file, digest(read(repo, file))]);
}

test('generation is offline and refresh is byte-identical, including curated input', t => {
  const repo = fixture(t);
  ok(run(repo, 'init'));
  const initial = bytes(repo);
  ok(run(repo, 'refresh'));
  ok(run(repo, 'check'));
  assert.deepEqual(bytes(repo), initial);
  const snapshot = readJson(repo, 'snapshot.json');
  assert.equal(snapshot.inventory.trackedFiles, 2);
  assert.equal(snapshot.sources[0].sha256, digest(readFileSync(join(repo, 'README.md'))));
  assert.equal(data(repo).slides[0].id, 'opening');
  assert.equal(data(repo).title, 'Observatory');
  assert.equal(snapshot.sources[1].summary, 'Declared version: 1.0.0');
  assert.equal(read(repo, 'snapshot.json').includes('postinstall'), false);
  assert.match(read(repo, 'NOTICE'), /Copyright GitHub, Inc\./);
  assert.doesNotMatch(read(repo, 'data.js'), /DO NOT RUN/);
});

test('source changes refresh facts and flag citations without altering curated story or stable IDs', t => {
  const repo = fixture(t);
  ok(run(repo, 'init'));
  const snapshot = readJson(repo, 'snapshot.json');
  const deck = readJson(repo, 'deck.json');
  deck.slides[0].body = 'A carefully curated claim.';
  deck.slides[0].notes = 'Keep this reasoning.';
  deck.slides[0].evidence = [{ path: 'README.md', sha256: snapshot.sources[0].sha256 }];
  writeFileSync(join(repo, 'cracktro/deck.json'), JSON.stringify(deck));
  ok(run(repo, 'refresh'));
  const curated = read(repo, 'deck.json');
  const ids = data(repo).slides.map(slide => slide.id);
  writeFileSync(join(repo, 'README.md'), '# A renamed heading\n\nA changed source paragraph.\n');
  const stale = run(repo, 'check');
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /Stale generated files/);
  ok(run(repo, 'refresh'));
  assert.equal(read(repo, 'deck.json'), curated);
  assert.deepEqual(data(repo).slides.map(slide => slide.id), ids);
  assert.equal(data(repo).slides[0].evidence[0].stale, true);
  assert.equal(data(repo).slides[1].body, 'A changed source paragraph.');
  ok(run(repo, 'check'));
});

test('growth updates inventory and selected documents add stable source slides', t => {
  const repo = fixture(t);
  ok(run(repo, 'init'));
  const first = readJson(repo, 'snapshot.json').inventory;
  mkdirSync(join(repo, 'docs'));
  writeFileSync(join(repo, 'docs/design.md'), '# Design\n\nA new source document.\n');
  execFileSync('git', ['-C', repo, 'add', 'docs/design.md', 'cracktro']);
  const deck = readJson(repo, 'deck.json');
  deck.sources.push('docs/design.md');
  writeFileSync(join(repo, 'cracktro/deck.json'), JSON.stringify(deck));
  ok(run(repo, 'refresh'));
  const next = readJson(repo, 'snapshot.json');
  assert.equal(next.inventory.trackedFiles, first.trackedFiles + 1);
  assert.notEqual(next.inventory.pathsSha256, first.pathsSha256);
  assert.ok(data(repo).slides.some(slide => slide.title === 'Design'));
  ok(run(repo, 'refresh'));
  ok(run(repo, 'check'));
});

test('rejects collisions and unsafe paths without overwriting existing output', t => {
  const repo = fixture(t);
  ok(run(repo, 'init'));
  const before = bytes(repo);
  assert.equal(run(repo, 'init').status, 1);
  for (const path of ['../escape', '/absolute', '.git/talk', 'docs/../../escape', 'a\\b']) {
    assert.equal(run(repo, 'init', '--out', path).status, 1);
  }
  symlinkSync(join(repo, 'README.md'), join(repo, 'linked.md'));
  assert.equal(run(repo, 'init', '--out', 'other', '--source', 'linked.md').status, 1);
  symlinkSync(join(repo, 'README.md'), join(repo, 'cracktro/data.tmp'));
  rmSync(join(repo, 'cracktro/data.js'));
  symlinkSync(join(repo, 'README.md'), join(repo, 'cracktro/data.js'));
  assert.equal(run(repo, 'refresh').status, 1);
  assert.equal(readFileSync(join(repo, 'README.md'), 'utf8'), '# Observatory\n\nRead small signals from local files.\n');
  assert.deepEqual(bytes(repo).filter(([file]) => !['data.js', 'data.tmp'].includes(file)), before.filter(([file]) => file !== 'data.js'));
});

test('rejects invalid schemas, duplicate IDs, missing/binary/large sources before writing', t => {
  const repo = fixture(t);
  ok(run(repo, 'init'));
  const valid = readJson(repo, 'deck.json');
  for (const change of [
    deck => { deck.schemaVersion = 2; },
    deck => { deck.slides[1].id = 'opening'; },
    deck => { deck.slides[0].id = 123; },
    deck => { delete deck.slides[0].id; },
    deck => { deck.slides[0].title = ' '; },
    deck => { deck.slides[0].id = 'repository-inventory'; },
    deck => { deck.sources.push('missing.md'); },
    deck => { deck.sources.push('cracktro/snapshot.json'); },
    deck => { deck.slides[0].body = 42; }
  ]) {
    const deck = structuredClone(valid);
    change(deck);
    writeFileSync(join(repo, 'cracktro/deck.json'), JSON.stringify(deck));
    const before = read(repo, 'data.js');
    assert.equal(run(repo, 'refresh').status, 1);
    assert.equal(read(repo, 'data.js'), before);
  }
  for (const [file, content] of [['large.md', 'a'.repeat(131073)], ['binary.md', 'a\0b'], ['invalid.md', Buffer.from([255])]]) {
    writeFileSync(join(repo, file), content);
    const result = run(repo, 'init', '--out', 'invalid-output', '--source', file);
    assert.equal(result.status, 1);
    assert.equal(existsSync(join(repo, 'invalid-output')), false);
  }
});

test('supports explicit sources, alternate output and text-only hostile content', t => {
  const repo = fixture(t);
  writeFileSync(join(repo, 'read me.md'), '# <script>oops</script>\n\n<img src=x onerror=alert(1)> plain\n');
  ok(run(repo, 'init', '--out', 'docs/talk', '--source', 'read me.md'));
  ok(run(repo, 'check', '--out', 'docs/talk'));
  const script = readFileSync(join(repo, 'docs/talk/data.js'), 'utf8');
  assert.doesNotMatch(script, /<script>|<img/);
  assert.match(script, /\\u003c/);
  const context = { window: {} };
  vm.runInNewContext(script, context);
  assert.equal(context.window.CracktrofyData.slides[1].title, '<script>oops</script>');
});

test('manifest metadata matches while keeping host-specific schemas separate', () => {
  const copilot = JSON.parse(readFileSync('plugin.json', 'utf8'));
  const claude = JSON.parse(readFileSync('.claude-plugin/plugin.json', 'utf8'));
  assert.equal(copilot.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  for (const key of ['name', 'version', 'description', 'license']) assert.equal(copilot[key], claude[key]);
  assert.equal('skills' in copilot, false);
  assert.match(readFileSync('skills/cracktrofy/SKILL.md', 'utf8'), /^---\nname: cracktrofy\n/);
});

test('all foreground tokens meet WCAG AA text contrast on their actual flat backgrounds', () => {
  const css = readFileSync('skills/cracktrofy/assets/theme.css', 'utf8');
  const tokens = Object.fromEntries([...css.matchAll(/--([\w-]+): (#[a-f0-9]{6});/g)].map(([, name, value]) => [name, value]));
  const luminance = hex => {
    const [r, g, b] = hex.slice(1).match(/../g).map(value => {
      const channel = parseInt(value, 16) / 255;
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
    });
    return .2126 * r + .7152 * g + .0722 * b;
  };
  for (const [foreground, background] of [['paper', 'ink'], ['muted', 'ink'], ['acid', 'ink'], ['paper', 'panel'], ['muted', 'panel'], ['acid', 'panel'], ['ink', 'acid']]) {
    const pair = [luminance(tokens[foreground]), luminance(tokens[background])].sort((a, b) => b - a);
    assert.ok((pair[0] + .05) / (pair[1] + .05) >= 4.5, `${foreground} on ${background}`);
  }
});
