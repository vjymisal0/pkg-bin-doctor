# pkg-bin-doctor

[![npm version](https://img.shields.io/npm/v/pkg-bin-doctor.svg)](https://www.npmjs.com/package/pkg-bin-doctor)
[![npm downloads](https://img.shields.io/npm/dm/pkg-bin-doctor.svg)](https://www.npmjs.com/package/pkg-bin-doctor)
[![CI](https://github.com/vjymisal0/pkg-bin-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/vjymisal0/pkg-bin-doctor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Check `package.json` `bin` entries before publishing a Node CLI package.

It catches the boring mistakes that make installed CLIs fail:

- missing `bin` field
- `bin` path points to a missing file, or to one outside the package folder
- `bin` path has different capitals from the file, which works on Windows and macOS but not on Linux
- `bin` entry has an empty command name
- bin file has no shebang (`#!/usr/bin/env node`)
- bin file is not executable on Unix-like systems

No dependencies.

## Usage

```sh
npx pkg-bin-doctor
```

Check another package directory:

```sh
npx pkg-bin-doctor ./path/to/package
```

## Local install

```sh
npm install --save-dev pkg-bin-doctor
npx pkg-bin-doctor
```

## Why

Small CLI packages often publish successfully but fail after install because the `bin` target is wrong or lacks a shebang. `pkg-bin-doctor` is a tiny pre-publish check for that exact problem.

## CLI

```sh
pkg-bin-doctor [package-directory]
```

It checks one package directory, the current one by default. `--help` or `-h` prints the usage.

The exit code is 0 when every entry passes. It is 1 when an entry fails, or when `package.json` is missing or cannot be read. To check several packages, run it once for each.

## Limits

- It reads the package folder, not the packed file. Run your build first.
- It checks that a file starts with a shebang, not that the program named there exists or that the script runs.
- It does not check file permissions on Windows. npm makes `bin` files executable when it installs them, so that check matters most when you run the file straight from the folder.
- It reads the `bin` field only, not `directories.bin`.

## License

MIT

## Support

[Sponsor this project on GitHub](https://github.com/sponsors/vjymisal0) or [buy me a coffee](https://buymeacoffee.com/vjymisal0).
