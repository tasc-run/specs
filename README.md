<img align="right" width="76" height="76" alt="" src="https://raw.githubusercontent.com/tasc-run/workspace/main/design-system/identity/specs.svg">

# Tasc / Specs

Open specifications, protocol proposals, conformance examples and architecture decisions for Tasc.

[Project page](https://specs.tasc.run/) · [Documentation](docs/index.md) · [Roadmap](https://github.com/orgs/tasc-run/projects/1) · [Discussions](https://github.com/tasc-run/.github/discussions) · [Contributing](https://github.com/tasc-run/.github/blob/main/CONTRIBUTING.md)

## Project status

**Early development — establishing the foundations.**

The [portable SQLite decision](decisions/0011-portable-sqlite.md) describes how the same Calculator history travels between devices without moving local data. [Paged SQLite on virtual cartridges](decisions/0012-portable-contacts.md) extends this to 64 Contacts entries.

The [cartridge manifest](rfcs/0001-cartridge-manifest.md) and [app package format](rfcs/0002-app-package.md) are drafts. The [App Manager experiment](decisions/0004-local-app-manager.md) covers local installation, updates, removal and Notes permissions in QEMU. The [event experiment](decisions/0006-event-apps.md) covers a native countdown, [Calculator’s button grid](https://ui.tasc.run/), release-specific write access, [private SQLite history](decisions/0007-private-sqlite.md), [Ledger’s paged tables](decisions/0007-private-sqlite.md#sql3-paged-descriptor) and a volatile clipboard. The [storage contract](decisions/0007-private-sqlite.md#flash-layout-and-migration) specifies the 64 KiB file limit, block map and migration of legacy databases. The [driver contract](decisions/0005-device-capabilities.md) covers panel modes, input and service availability.

## Development

Use Node.js 22.23.4 or later. No package installation is required.

```sh
node --test cartridges/vectors.test.ts
```

See the [development guide](docs/index.md) for examples and limitations.

## Across Tasc

[Core](https://github.com/tasc-run/core) · [Registry](https://github.com/tasc-run/registry) · [Link](https://github.com/tasc-run/link) · [Gateway](https://github.com/tasc-run/gateway) · [Workspace](https://github.com/tasc-run/workspace) · [Web](https://github.com/tasc-run/web) · [Community](https://github.com/tasc-run/.github)

[Security reporting](https://github.com/tasc-run/.github/blob/main/SECURITY.md) · [Governance](https://github.com/tasc-run/.github/blob/main/GOVERNANCE.md) · [RFCs](https://github.com/tasc-run/specs/tree/main/rfcs)

## License

Original specifications, RFCs, decision records, documentation and the
[conformance vectors](cartridges/vectors.json) are under
[CC BY 4.0](LICENSES/CC-BY-4.0.txt). Original executable tests and code examples,
including those in specifications, are under [Apache 2.0](LICENSE).

The Tasc name, logos, illustrations and other visual assets are reserved under
the [brand policy](https://github.com/tasc-run/.github/blob/main/BRAND.md).
Third-party material, including fonts and dependencies, retains its own terms.
