import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseArgs } from '../src/args.js';
import { helpText, versionText } from '../src/helptext.js';
import { runCli } from './helpers.js';

test('parseArgs: help and version take precedence, missing command is usage', () => {
  assert.equal(parseArgs(['node', 'adstxtguard', '--help']).command, 'help');
  assert.equal(parseArgs(['node', 'adstxtguard', '-h', 'check']).command, 'help');
  assert.equal(parseArgs(['node', 'adstxtguard', '--version']).command, 'version');
  const missing = parseArgs(['node', 'adstxtguard']);
  assert.equal(missing.command, 'usage');
  assert.match(String(missing.error), /missing command/);
  const unknown = parseArgs(['node', 'adstxtguard', '--no-such-flag']);
  assert.equal(unknown.command, 'usage');
  assert.match(String(unknown.error), /unknown option/);
  const check = parseArgs(['node', 'adstxtguard', 'check', './examples/good', '--json']);
  assert.equal(check.command, 'check');
  assert.equal(check.dir, './examples/good');
  assert.equal(check.json, true);
  const demoBad = parseArgs(['node', 'adstxtguard', '--demo', 'check']);
  assert.equal(demoBad.command, 'usage');
});

test('cli --help and --version match the public contract', async () => {
  const help = await runCli(['--help']);
  assert.equal(help.status, 0);
  assert.equal(help.stdout, helpText());
  const ver = await runCli(['--version']);
  assert.equal(ver.status, 0);
  assert.equal(ver.stdout.trim(), versionText());
  assert.equal(ver.stdout.trim(), '1.0.0');
});

test('cli with no command exits 2', async () => {
  const result = await runCli([]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /missing command/);
});
