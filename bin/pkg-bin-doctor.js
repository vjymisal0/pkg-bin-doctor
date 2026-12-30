#!/usr/bin/env node
import { access, open, readFile, realpath, stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`Usage: pkg-bin-doctor [package-directory]\n\nChecks package.json bin entries for missing files, missing shebangs, and non-executable files.`);
  process.exit(0);
}

const args = process.argv.slice(2);
const target = path.resolve(args[0] || '.');
const packagePath = path.join(target, 'package.json');

function normalizeBin(bin) {
  if (!bin) return [];
  if (typeof bin === 'string') return [['bin', bin]];
  if (typeof bin === 'object' && !Array.isArray(bin)) return Object.entries(bin);
  throw new Error('package.json "bin" must be a string or object');
}

async function readPackage() {
  const text = await readFile(packagePath, 'utf8').catch((error) => {
    throw error.code === 'ENOENT' ? new Error(`no package.json found in ${target}`) : error;
  });
  let packageJson;
  try {
    // npm accepts a byte order mark, JSON.parse does not.
    packageJson = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    throw new Error(`package.json is not valid JSON: ${error.message}`);
  }
  if (packageJson === null || typeof packageJson !== 'object') throw new Error('package.json must contain an object');
  return packageJson;
}

/** The first line, without loading a large file. */
async function readFirstLine(file) {
  const handle = await open(file);
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(4096), 0, 4096, 0);
    return buffer.toString('utf8', 0, bytesRead).split(/\r?\n/, 1)[0];
  } finally {
    await handle.close();
  }
}

/** Windows and macOS open bin/Demo.js when the file is bin/demo.js. Linux does not. */
async function sameCapitals(file) {
  const written = path.relative(target, file);
  const actual = path.relative(await realpath(target), await realpath(file));
  return written === actual || written.toLowerCase() !== actual.toLowerCase();
}

function fail(message) {
  console.error(`pkg-bin-doctor: ${message}`);
  process.exitCode = 1;
}

try {
  const option = args.find((arg) => arg.startsWith('-'));
  if (option) throw new Error(`unknown option: ${option}`);
  if (args.length > 1) throw new Error(`expected one package directory, got ${args.length}`);

  const packageJson = await readPackage();
  const bins = normalizeBin(packageJson.bin);

  if (bins.length === 0) {
    fail('no package.json "bin" entries found');
  }

  for (const [command, relativeFile] of bins) {
    if (path.join('/', command).length === 1) {
      fail(`bin "${command}" has no command name`);
      continue;
    }

    if (typeof relativeFile !== 'string' || relativeFile.trim() === '') {
      fail(`bin "${command}" must point to a file path`);
      continue;
    }

    // Like npm, never look outside the package: "../demo.js" and "/demo.js" both mean "demo.js" here.
    const file = path.resolve(target, `.${path.join('/', relativeFile)}`);
    const details = await stat(file).catch(() => null);
    if (!details?.isFile() || !(await sameCapitals(file))) {
      fail(`bin "${command}" points to missing file: ${relativeFile}`);
      continue;
    }

    if (!/^#!\s*\S/.test(await readFirstLine(file))) {
      fail(`bin "${command}" is missing a shebang: ${relativeFile}`);
    }

    if (process.platform !== 'win32') {
      try {
        await access(file, constants.X_OK);
      } catch {
        fail(`bin "${command}" is not executable: ${relativeFile}`);
      }
    }
  }

  if (!process.exitCode) {
    console.log(`pkg-bin-doctor: ${bins.length} bin entr${bins.length === 1 ? 'y' : 'ies'} OK`);
  }
} catch (error) {
  fail(error.message);
}
