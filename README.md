# pkg-bin-doctor

[![npm version](https://img.shields.io/npm/v/pkg-bin-doctor.svg)](https://www.npmjs.com/package/pkg-bin-doctor)
[![npm downloads](https://img.shields.io/npm/dm/pkg-bin-doctor.svg)](https://www.npmjs.com/package/pkg-bin-doctor)
[![CI](https://github.com/vjymisal0/pkg-bin-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/vjymisal0/pkg-bin-doctor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Check `package.json` `bin` entries before publishing a Node CLI package.

It catches the boring mistakes that make installed CLIs fail:

- missing `bin` field
- `bin` path points to a missing file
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

## License

MIT

## API

The `pkg-bin-doctor` CLI checks that package `bin` entries point to executable files with valid shebangs.

```sh
npx pkg-bin-doctor .
```

## Support

[Sponsor this project on GitHub](https://github.com/sponsors/vjymisal0) or [buy me a coffee](https://buymeacoffee.com/vjymisal0).
