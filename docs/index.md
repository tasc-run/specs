# Specifications and protocols

Early development — establishing the foundations.

The [interaction study](interaction.md) records the current touch and keyboard paths and the next checks for a physical device. See the [milestones](roadmap.md#milestones) for the distinction between browser, emulator and hardware evidence.

The [device profile](../decisions/0005-device-capabilities.md) covers output, input and power policy. Try [the shared controls](https://docs.tasc.run/#note-preview) and compare them with **Settings → Device** in [System Core](https://sim.tasc.run/core/).

The first [draft RFC](../rfcs/0001-cartridge-manifest.md) explores an offline list of application IDs. It is an experiment, not a stable file format. The [roadmap](roadmap.md) separates host checks from hardware work.

[Calendar and device time](../decisions/0008-calendar.md) specifies how Rust and TinyGo handle local time, simulated GPS, one-time appointments and pending reminders. [Try Calendar](https://sim.tasc.run/core/?app=calendar).

## Work locally

With Node.js 22.23.4 or newer, run `node --test` from this repository. The tests check fixture integrity and coverage of the documented rules. To test a consumer, clone [Core](https://github.com/tasc-run/core) alongside this checkout and run `node ../core/src/inspect.mjs --vectors cartridges/vectors.json`.

Change the RFC and [test vectors](../cartridges/vectors.json) together. See the [RFC process](../rfcs/README.md) and [host-first decision](../decisions/0001-host-first.md).

The [selectable Core decision](../decisions/0002-selectable-core.md) describes the shared driver interface, storage compatibility and tests for Rust and TinyGo in QEMU. The [Notes experiment](../decisions/0003-bundled-notes.md) defines how both cores execute bundled Rust and Go WebAssembly apps.

The [device profile decision](../decisions/0005-device-capabilities.md) explains how Core resolves features from the board, driver readiness and policy. Apps can query declared features independently of their permissions.

The [app package draft](../rfcs/0002-app-package.md) describes the binary `.tasc` format and per-app permissions. The [local App Manager](../decisions/0004-local-app-manager.md) handles trusted Notes, Timer and Calculator releases on both cores in QEMU. The original manifest draft handles symbolic IDs. The [virtual image](../decisions/0010-virtual-cartridges.md) can also carry packages, [Calculator history](../decisions/0011-portable-sqlite.md) and a [paged Contacts database](../decisions/0012-portable-contacts.md).

The [event app decision](../decisions/0006-event-apps.md) defines a countdown and a [button grid](../decisions/0006-event-apps.md#button-grid-view), a 512-byte private window, a 32-byte RAM clipboard and release-specific write grants. Compare the same [Rust and Go Timer packages](https://github.com/tasc-run/core/tree/main/experiments/timer-wasm) in [System Core](https://sim.tasc.run/core/) and local QEMU. Try [Calculator](https://ui.tasc.run/) in the component catalog or [open it in System Core](https://sim.tasc.run/core/?app=calculator). Calculator keeps ten operations locally in the browser. The firmware stores them in a [per-app SQLite database](../decisions/0007-private-sqlite.md). SQL2 adds typed queries, up to four tables and versioned migrations that append tables. [SQL3](../decisions/0007-private-sqlite.md#sql3-paged-descriptor) supports 2–64 logical pages through the same 512-byte window. [Try Contacts](https://sim.tasc.run/core/?app=contacts) to search and edit up to 64 synthetic records on four pages. [Try Ledger](https://sim.tasc.run/core/?app=ledger) with 256 sample entries on eight pages. The separate [capacity test](https://github.com/tasc-run/core/tree/main/examples/ledger/capacity) exercises 2,048 entries across 64 pages. The [firmware storage format](../decisions/0007-private-sqlite.md#format-4-storage-reference) maps 1 KiB blocks into a private file of up to 64 KiB. In QEMU, choose **Enable saving** after every install or update to persist new entries. The browser lab simulates device conditions. Physical timing, removable media and third-party isolation remain open.
