import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, chmod, truncate, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const cli = path.resolve('bin/pkg-bin-doctor.js');

async function fixture(binFile) {
  const dir = await mkdtemp(path.join(tmpdir(), 'pkg-bin-doctor-'));
  await mkdir(path.join(dir, 'bin'));
  await writeFile(path.join(dir, 'package.json'), JSON.stringify({ bin: { demo: 'bin/demo.js' } }));
  await writeFile(path.join(dir, 'bin/demo.js'), binFile);
  await chmod(path.join(dir, 'bin/demo.js'), 0o755);
  return dir;
}

test('prints help', () => {
  const result = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Usage: pkg-bin-doctor/);
});

test('passes when bin target exists and has a shebang', async () => {
  const dir = await fixture('#!/usr/bin/env node\nconsole.log("ok")\n');
  const result = spawnSync(process.execPath, [cli, dir], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /1 bin entry OK/);
});

test('fails when bin target has no shebang', async () => {
  const dir = await fixture('console.log("no shebang")\n');
  const result = spawnSync(process.execPath, [cli, dir], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /missing a shebang/);
});

/** Writes the given files in a new folder and runs the command on it. */
async function check(files, ...args) {
  const dir = await mkdtemp(path.join(tmpdir(), 'pkg-bin-doctor-'));
  const root = path.join(dir, 'package');
  await mkdir(root);
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content));
    await chmod(file, 0o755);
  }
  return spawnSync(process.execPath, [cli, root, ...args], { encoding: 'utf8' });
}
const SCRIPT = '#!/usr/bin/env node\nconsole.log("ok")\n';

test('fails when the bin path leaves the package folder', async () => {
  // The file exists on this computer, but it can never be part of the package.
  const result = await check({ 'package.json': { bin: { demo: '../demo.js' } }, '../demo.js': SCRIPT });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /bin "demo" points to missing file: \.\.\/demo\.js/);
});

test('reads a path with a leading slash from the package folder, as npm does', async () => {
  const result = await check({ 'package.json': { bin: { demo: '/bin/demo.js' } }, 'bin/demo.js': SCRIPT });
  assert.equal(result.status, 0, result.stderr);
});

test('fails when only the capitals of the path differ, on every system', async () => {
  const result = await check({ 'package.json': { bin: { demo: './bin/Demo.js' } }, 'bin/demo.js': SCRIPT });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /bin "demo" points to missing file: \.\/bin\/Demo\.js/);
});

test('fails when nothing follows #!', async () => {
  for (const first of ['#!', '#!  ', '#!\r']) {
    const result = await check({ 'package.json': { bin: 'demo.js' }, 'demo.js': `${first}\nconsole.log("ok")\n` });
    assert.equal(result.status, 1, JSON.stringify(first));
    assert.match(result.stderr, /missing a shebang/);
  }
});

test('fails when a bin entry has no command name', async () => {
  const result = await check({ 'package.json': { bin: { '': 'demo.js' } }, 'demo.js': SCRIPT });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /bin "" has no command name/);
});

test('reads package.json with a byte order mark', async () => {
  const result = await check({ 'package.json': `\uFEFF${JSON.stringify({ bin: 'demo.js' })}`, 'demo.js': SCRIPT });
  assert.equal(result.status, 0, result.stderr);
});

test('explains a package.json it cannot use', async () => {
  for (const [files, message] of [
    [{}, /no package\.json found in .*package\n$/],
    [{ 'package.json': '{ "bin": ' }, /package\.json is not valid JSON: /],
    [{ 'package.json': 'null' }, /package\.json must contain an object/],
  ]) {
    const result = await check(files);
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
    assert.doesNotMatch(result.stderr, /ENOENT|Cannot read properties/);
  }
});

test('refuses a second folder instead of ignoring it', async () => {
  const result = await check({ 'package.json': { bin: 'demo.js' }, 'demo.js': SCRIPT }, 'other-package');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /expected one package directory, got 2/);
});

test('refuses an unknown option', () => {
  const result = spawnSync(process.execPath, [cli, '--strict'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /unknown option: --strict/);
});

test('reads only the start of a very large bin file, then checks the rest', async () => {
  const dir = await fixture(SCRIPT);
  await truncate(path.join(dir, 'bin/demo.js'), 600 * 1024 * 1024);
  const result = spawnSync(process.execPath, [cli, dir], { encoding: 'utf8' });
  await rm(dir, { recursive: true });
  assert.equal(result.status, 0, result.stderr);
});
