# Specs contributors

Specs contributors write proposals and examples that let independent implementations agree on the same behavior.

<!-- tasc:credits -->

## Commit contributors

[@frnwtr](https://github.com/frnwtr)

[GitHub contributors](https://github.com/tasc-run/specs/graphs/contributors) · [Request credit for testing, design or review](https://github.com/tasc-run/.github/blob/main/CONTRIBUTING.md#recognition)

<!-- /tasc:credits -->

## First contribution

Read the identifier rule in [RFC 0001](rfcs/0001-cartridge-manifest.md). Try adding a negative case to [the cartridge vectors](cartridges/vectors.json) for an ID that starts with a digit. Begin with the smallest accepted manifest, change only its ID to `1a`, give the case a unique name and set `rule` to `identifier` and `accept` to `false`.

From the repository root with Node.js 22.23.4 or newer, run

```sh
node --test cartridges/vectors.test.ts
```

Expect the RFC example and rule coverage checks to pass. They check the vector set itself. The [Core validator](https://github.com/tasc-run/core/blob/main/src/manifest.ts) implements the rules. Propose changes to the rules through an [RFC](rfcs/).

## Share your work

Prefer a design question? [Specs #1](https://github.com/tasc-run/specs/issues/1) asks what the user should see when one or all of a cartridge’s applications are missing. A sketch or a worked example is enough to join the discussion.

Search [Specs issues](https://github.com/tasc-run/specs/issues) before opening one. Fork the repository, create a branch and send a focused pull request linking the issue or RFC. Include the command you ran and what you observed.

[All Tasc contributors](https://tasc.run/contributors/) · [Contribution guide](https://github.com/tasc-run/.github/blob/main/CONTRIBUTING.md) · [Report a vulnerability privately](https://github.com/tasc-run/.github/blob/main/SECURITY.md)
