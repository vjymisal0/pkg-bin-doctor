# Changelog

## 0.2.0

This version finds broken entries that earlier versions passed, so a check that passed before may now fail.

- A `bin` path that leaves the package folder, such as `../demo.js`, is reported as missing. Before, it passed if the file existed on your computer.
- A path with the wrong capitals, such as `bin/Demo.js` for `bin/demo.js`, is reported as missing on Windows and macOS too, not only on Linux.
- A first line with nothing after `#!` counts as a missing shebang.
- An empty command name is an error. npm does not install such an entry.
- A second folder is an error. Before, only the first was checked and the rest were ignored.
- An unknown option is an error with its own message.
- A path with a leading slash is read from the package folder, as npm does.
- `package.json` can start with a byte order mark, as npm allows.
- Clear messages when `package.json` is missing, is not valid JSON or is not an object.
- Very large `bin` files no longer stop the check. Only the start of each file is read.
- README lists the exit codes and limits.

## 0.1.7

- README follows the package standard: default badge style, License and Support sections.

## 0.1.6

- Set the npm `author` field to Vijay Misal (https://github.com/vjymisal0).

## 0.1.3

- Expanded API documentation and documented limitations.

## 0.1.1

- Documented package metadata and release baseline.
