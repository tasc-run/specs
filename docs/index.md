# Specifications and protocols

[Tasc Find](https://find.tasc.run/) is an open protocol experiment for LoRa networks. Read the [packet format](https://github.com/tasc-run/find/blob/main/docs/find-network.md) and [test a relay](https://github.com/tasc-run/find/tree/main/find) without Tasc OS. Begin with the [international repeater guide](https://find.tasc.run/guide/) for the bench, solar node and gateway. Then choose the installation region.

[Europe](https://find.tasc.run/europe/) · [Americas](https://find.tasc.run/americas/) · [Asia and Oceania](https://find.tasc.run/asia-pacific/) · [Guida in italiano](https://find.tasc.run/it/)

Early development — establishing the foundations.

The [interaction study](interaction.md) records the current touch and keyboard paths and the next checks for a physical device. See the [milestones](roadmap.md#milestones) for the distinction between browser, emulator and hardware evidence.

[Location and safety](location.md) explains who can receive a Find Me message, when a dedicated distress beacon is needed and how to [try a local separation alert](https://sim.tasc.run/core/?app=finder) and what real device recovery would require.

## System and applications

[System Core](https://sim.tasc.run/core/) runs the [Rust or TinyGo system](../decisions/0002-selectable-core.md) in a browser. In [local QEMU](https://lab.tasc.run/) the same two implementations use shared drivers and compatible storage. The [device profile](../decisions/0005-device-capabilities.md) combines board features, driver readiness and policy. Apps can query features independently of their permissions.

The [app package draft](../rfcs/0002-app-package.md) defines a binary `.tasc` file and requested permissions. In QEMU, [App Manager](../decisions/0004-local-app-manager.md) installs, updates and removes trusted packages without rebuilding the firmware. [Bundled Notes](../decisions/0003-bundled-notes.md) uses a separate document interface. The browser offers selected packages and simulated hardware. Compare the Rust and Go [Timer releases](https://github.com/tasc-run/core/tree/main/experiments/timer-wasm) on either Core.

[Calendar and device time](../decisions/0008-calendar.md) covers local time, simulated GPS and reminders. [Organizer](../decisions/0009-organizer.md) adds recurring appointments, alarms, tasks and category permissions. Try [Calendar](https://sim.tasc.run/core/?app=calendar), [Clock](https://sim.tasc.run/core/?app=clock) and [Tasks](https://sim.tasc.run/core/?app=tasks) against the same 32 records.

## Declarative UI

[Core’s screen templates](https://github.com/tasc-run/core/tree/main/src/ui) define system screens, the Notes editor, Timer, Organizer sheets and reminder overlays in TSX. The build turns these declarations into a C header for the native renderer. The browser simulator runs the same renderer as WebAssembly. The public website uses Astro.

[Event apps](../decisions/0006-event-apps.md) can use a countdown or a [compiled button grid](../decisions/0006-event-apps.md#button-grid-view). The [experimental SDK](https://ui.tasc.run/#sdk) accepts a fixed TSX structure. The app supplies labels, values and actions. Core handles focus, input and rendering. Compare [Calculator’s HTML controls and native display](https://ui.tasc.run/) with [the same app in System Core](https://sim.tasc.run/core/?app=calculator). Try the [shared Notes controls](https://docs.tasc.run/#note-preview) to see how text size affects layout.

## Local and portable storage

The [v0 manifest](../rfcs/0001-cartridge-manifest.md) lists symbolic app IDs. The [portable cartridge proposal](../rfcs/0003-portable-cartridges.md) goes further. In the [two-device lab](https://sim.tasc.run/core/#cartridge-lab), a [virtual image](../decisions/0010-virtual-cartridges.md) can carry Organizer packages, a note, an agenda and attachments. Installed apps can open [Calculator history](../decisions/0011-portable-sqlite.md) or a [Contacts database](../decisions/0012-portable-contacts.md) on the cartridge. Ejecting restores local data. Use synthetic data only. Physical media and third-party isolation remain open.

- [Calculator](https://sim.tasc.run/core/?app=calculator) keeps ten completed operations. On local firmware, [SQL2](../decisions/0007-private-sqlite.md) supports typed queries, up to four tables and additive migrations. The 32-byte clipboard is volatile.
- [Contacts](https://sim.tasc.run/core/?app=contacts) searches and edits up to 64 records on four pages. [Ledger](https://sim.tasc.run/core/?app=ledger) uses eight pages for 256 entries. [SQL3](../decisions/0007-private-sqlite.md#sql3-paged-descriptor) exposes 2–64 logical pages through a 512-byte private window.
- The [capacity test](https://github.com/tasc-run/core/tree/main/examples/ledger/capacity) exercises 2,048 entries across 64 pages. The [firmware storage format](../decisions/0007-private-sqlite.md#format-4-storage-reference) maps 1 KiB blocks into a private file of up to 64 KiB. In QEMU, choose **Enable saving** after each install or update to persist new entries.

## Work locally

With Node.js 22.23.4 or newer, run `node --test` from this repository. The tests check fixture integrity and coverage of the documented rules. To test a consumer, clone [Core](https://github.com/tasc-run/core) alongside this checkout and run `node ../core/src/inspect.mjs --vectors cartridges/vectors.json`.

Change the RFC and [test vectors](../cartridges/vectors.json) together. See the [RFC process](../rfcs/README.md) and [host-first decision](../decisions/0001-host-first.md).
