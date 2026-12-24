import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { helpText } from '../src/helptext.js';
import { assertNoHostPath, packageRoot } from './helpers.js';

test('public README is accurate and does not leak host paths', () => {
  const readme = readFileSync(join(packageRoot, 'README.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(readme, /# adstxtguard/);
  assert.match(readme, /> \*\*English \| \[\u7e41\u9ad4\u4e2d\u6587\]\(README\.zh-TW\.md\)\*\*/);
  assert.match(readme, /node bin\/adstxtguard\.js --help/);
  assert.match(readme, /--demo/);
  assert.match(readme, /--json/);
  assert.match(readme, /examples\/good/);
  assert.match(readme, /examples\/bad/);
  assert.match(readme, /MIT/);
  assert.match(readme, /pnpm install --frozen-lockfile --ignore-scripts/);
  assert.match(readme, /typecheck/);
  assert.match(readme, /build:prod/);
  assert.match(readme, /test:e2e/);
  assert.match(readme, /SECURITY\.md/);
  assert.match(readme, /CHANGELOG\.md/);
  assert.match(readme, /exit code 2/i);
  assert.match(readme, /escrow or on-chain custody/i);
  assert.match(readme, /advertising crawler/i);
  assertNoHostPath(readme, 'README.md');
});

test('SECURITY.md and CHANGELOG.md are accurate and do not leak host paths', () => {
  for (const name of ['SECURITY.md', 'CHANGELOG.md']) {
    const path = join(packageRoot, name);
    assert.equal(existsSync(path), true, `missing ${name}`);
    const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
    assert.match(text, /1\.0\.0/);
    assert.match(text, /apexhive\.hq@proton\.me/);
    assertNoHostPath(text, name);
  }
});

test('README CLI fence is 1:1 with --help output', () => {
  const readme = readFileSync(join(packageRoot, 'README.md'), 'utf8').replace(/\r\n/g, '\n');
  const start = readme.indexOf('## CLI');
  assert.ok(start >= 0);
  const fenceStart = readme.indexOf('```\n', start);
  const fenceEnd = readme.indexOf('\n```', fenceStart + 4);
  assert.ok(fenceStart >= 0 && fenceEnd > fenceStart);
  const fence = readme.slice(fenceStart + 4, fenceEnd);
  assert.equal(fence, helpText().replace(/\n$/, ''));
});
