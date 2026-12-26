<img align="right" width="76" height="76" alt="" src="https://raw.githubusercontent.com/tasc-run/workspace/main/design-system/identity/specs.svg">

# Tasc / Specs

Open specifications, protocol proposals, conformance examples and architecture decisions for Tasc.

[Project page](https://specs.tasc.run/) · [Documentation](docs/index.md) · [Roadmap](https://github.com/orgs/tasc-run/projects/1) · [Discussions](https://github.com/tasc-run/.github/discussions) · [Contributing](https://github.com/tasc-run/.github/blob/main/CONTRIBUTING.md) · [Contributors](CONTRIBUTORS.md)

## Project status

**Early development — establishing the foundations.**

The [roadmap](docs/roadmap.md) separates experiments you can run today from planned hardware, connectivity and app support. The [cartridge manifest](rfcs/0001-cartridge-manifest.md), [app package format](rfcs/0002-app-package.md) and [portable cartridge proposal](rfcs/0003-portable-cartridges.md) are drafts.

- **Modular system.** [Switch Core](https://sim.tasc.run/core/) between Rust and TinyGo independently of the app language. The [driver contract](decisions/0005-device-capabilities.md) covers panel modes, input and service availability. In [local QEMU](https://lab.tasc.run/), [App Manager](decisions/0004-local-app-manager.md) can install, update and remove trusted packages without rebuilding firmware.
- **Declarative UI.** [Core](https://github.com/tasc-run/core/tree/main/src/ui) compiles TSX screen templates for the system and built-in app views. Installable grid apps use a smaller TSX vocabulary. [Compare Calculator’s web controls with native pixels](https://ui.tasc.run/). The [event interface](decisions/0006-event-apps.md) supports a native countdown, a compiled button grid, release-specific write access and a volatile clipboard. [Organizer](decisions/0009-organizer.md) adds shared scheduling and reminders.
- **Offline data.** [Move a virtual cartridge](https://sim.tasc.run/core/#cartridge-lab) between simulated devices. [Calculator history](decisions/0011-portable-sqlite.md) and [up to 64 Contacts entries](decisions/0012-portable-contacts.md) can travel independently of device data. The [local SQLite contract](decisions/0007-private-sqlite.md) covers Ledger’s paged tables, the 64 KiB file limit, block map and migration of legacy databases.
- **[Tasc Find](https://find.tasc.run/).** [Test a standalone relay](https://github.com/tasc-run/find/tree/main/find) without Tasc OS. [Set up two virtual repeaters](https://find.tasc.run/guide/) and choose hardware by country of operation. The [regional guides](https://find.tasc.run/guide/#choose-where-the-radio-will-operate) include regulator references. Physical radio support is pending.

## Development

Use Node.js 22.23.4 or later. No package installation is required.

```sh
node --test cartridges/vectors.test.ts
```

See the [development guide](docs/index.md) for examples and limitations.

## Across Tasc

[Core](https://github.com/tasc-run/core) · [Registry](https://github.com/tasc-run/registry) · [Link](https://github.com/tasc-run/link) · [Gateway](https://github.com/tasc-run/gateway) · [Tasc Find](https://github.com/tasc-run/find) · [Workspace](https://github.com/tasc-run/workspace) · [Web](https://github.com/tasc-run/web) · [Community](https://github.com/tasc-run/.github)

[Security reporting](https://github.com/tasc-run/.github/blob/main/SECURITY.md) · [Governance](https://github.com/tasc-run/.github/blob/main/GOVERNANCE.md) · [RFCs](https://github.com/tasc-run/specs/tree/main/rfcs)

## License

Original specifications, RFCs, decision records, documentation and the
[conformance vectors](cartridges/vectors.json) are under
[CC BY 4.0](LICENSES/CC-BY-4.0.txt). Original executable tests and code examples,
including those in specifications, are under [Apache 2.0](LICENSE).

The Tasc name, logos, illustrations and other visual assets are reserved under
the [brand policy](https://github.com/tasc-run/.github/blob/main/BRAND.md).
Third-party material, including fonts and dependencies, retains its own terms.
