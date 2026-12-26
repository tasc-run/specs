# Tasc Find · Relay interoperability kit

The [current relay kit](https://github.com/tasc-run/find/tree/main/find) lives in **[tasc-run/find](https://github.com/tasc-run/find)**. Use that repository for new implementations, issues and contributions.

[Try the relay](https://find.tasc.run/#relay) · [Read the protocol](https://github.com/tasc-run/find/blob/main/docs/find-network.md) · [Choose hardware by region](https://find.tasc.run/guide/)

## Run locally

To run the current tests from a fresh checkout with Node.js 22.23.4 or newer, use

```sh
git clone https://github.com/tasc-run/find.git
cd find
node --test find/relay.test.ts
```

## Replay the vectors

Existing Specs integrations can still use the [frozen vectors](vectors.json) and run `node --test find/relay.test.ts` from the Specs root. The [relay](relay.ts), [tests](relay.test.ts) and vectors remain at the [original snapshot](https://github.com/tasc-run/specs/tree/7d606c4fc5126da79a6803ae0ac5178ef9496bd6/find) to preserve existing URLs and commands.

## What must agree

New protocol changes and interoperability checks belong in the [maintained kit](https://github.com/tasc-run/find/tree/main/find#what-must-agree). The frozen code and tests use [Apache 2.0](../LICENSE). The documentation and vectors use [CC BY 4.0](../LICENSES/CC-BY-4.0.txt).
