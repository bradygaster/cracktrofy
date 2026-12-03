import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { main } from '../skills/cracktrofy/scripts/cracktrofy.mjs';

const scratch = resolve('.scratch');
mkdirSync(scratch, { recursive: true });
const fixture = mkdtempSync(join(scratch, 'demo-'));
try {
  for (const file of ['README.md', 'design.md']) cpSync(resolve('examples/observatory', file), join(fixture, file));
  execFileSync('git', ['init', '-q', fixture]);
  execFileSync('git', ['-C', fixture, 'add', 'README.md', 'design.md']);
  main(['init', '--repo', fixture, '--source', 'README.md', '--source', 'design.md']);
  cpSync(resolve('examples/observatory/story.json'), join(fixture, 'cracktro/deck.json'));
  main(['refresh', '--repo', fixture]);
  main(['check', '--repo', fixture]);
  rmSync(resolve('demo'), { recursive: true, force: true });
  cpSync(join(fixture, 'cracktro'), resolve('demo'), { recursive: true });
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
