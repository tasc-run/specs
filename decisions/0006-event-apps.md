# 0006 · Event apps and private state

**Status** · Experimental in the browser and local ESP32-S3 QEMU, 24 December 2026.

## Context

The [Notes interface](0003-bundled-notes.md) exposes a shared document. A countdown needs elapsed time and a private record. It should work with either Core and keep its progress when a different guest implementation replaces it. The app should have no way to read a note.

## Decision

Add `tasc.events.v1` to the [v1 package format](../rfcs/0002-app-package.md#binary-layout). The host supplies events, a state word and a native view. The guest chooses the next state and describes what to display. Core resolves [device capabilities](0005-device-capabilities.md) separately from the owner's permission to persist data.

The first component is a countdown. The [SDK examples](https://github.com/tasc-run/core/tree/main/experiments/timer-wasm) implement Timer in Rust and Go. Both declare `display`, `storage` and `timer` as required, with `keyboard` and `touch` optional. The host supplies elapsed seconds independently of display refresh. No wall clock, background alarm or network connection is required.

### Calls and rendering

The guest exports `memory` and two functions. All parameters and results are Wasm i32 interpreted as unsigned values. Call `_initialize() -> ()` once first if exported. The sole optional import is `tasc.feature(i32) -> i32`. Reject Notes imports, WASI and imported memory.

1. Call `tasc_event(event, value, state) -> next`. The host supplies the saved word or zero at first use. The guest owns the encoding.
2. Call `tasc_view(next, field) -> value` for fields 0, 1 and 2. They mean remaining seconds, duration in seconds and running flag.
3. Validate the entire view before accepting the result. Duration must be 1–3,600 seconds, remaining time must be between zero and duration, and running must be 0 or 1. Running requires positive remaining time and a declared, available timer service. Restore and suspend return a stopped view.

| Event | Value | Timer behavior |
| --- | --- | --- |
| 0 · Restore | 0 | Normalize state and pause. Zero starts at 25 minutes. |
| 1 · Toggle | 0 | Start, pause or restart a finished countdown. |
| 2 · Reset | 0 | Restore the selected duration and pause. |
| 3 · Previous, 4 · Next | 0 | While stopped, cycle through 1, 5, 15, 25 and 45 minutes. |
| 5 · Tick | Elapsed whole seconds | Count down while running and stop at zero, even after a delayed tick. |
| 6 · Suspend | 0 | Preserve remaining time and pause. |

The native renderer owns fonts, focus and control geometry. This experiment provides one countdown view. General component composition and a TSX compiler are future work.

### State and permissions

Only the host can read or commit the private 32-bit word. `data.read` is mandatory. A read-only guest can run and change its in-memory state. Restarting restores the last confirmed value. Saving requires both a `data.write` request and an owner grant for the release. A Timer grant has no effect on Notes.

When writes are allowed, checkpoint changes on user actions, suspension and completion. Skip intermediate running ticks to limit flash writes. A sudden loss of power can lose time since the last checkpoint. A restarted Timer always resumes paused. A failed commit or unconfirmed readback must block further writes until recovery.

Firmware keeps the word in the event app's slot record alongside its ID, package digest and grant. The [App Manager](0004-local-app-manager.md) stages and validates an update against the **saved** state. Keep the ID and ABI, increase the revision and start the replacement read-only. The replacement must understand the previous encoding. Removing the app discards its private record. The separate shared note survives. There is no secure erase guarantee.

### Portability and trust

The same package bytes run under both Rust and TinyGo Core. The [browser adapter](https://github.com/tasc-run/core/blob/main/simulator/core/events.ts) executes only the two pinned Timer releases. It compares the header and module digest against the reviewed pin and trailer, then instantiates the guest with browser WebAssembly. Both releases use the same local storage key, `tasc.app.timer.v1`, with write access tied to the package digest. Selecting a release in this preview is separate from installing a revision on firmware. Browser storage and QEMU flash do not synchronize.

The [firmware interpreter](https://github.com/tasc-run/core/blob/main/firmware/main/notes_vm.c) runs a separate event VM with a 64 KiB linear memory limit, a 256-element table limit and a shared budget of one million interpreter gas units per event and its three view calls. Browser execution has no equivalent instruction budget. Application-level record separation does not protect data from the local device owner. Only run trusted packages. Publisher authentication and isolation for arbitrary third-party code remain open.

## Verification

- From Core, run `node --test test/timer-package.test.ts`. Check the package layout, common transitions, state restoration in both language directions and rejection of Notes permissions and imports.
- From Workspace, run `pnpm firmware:test`. Install Rust Timer, allow writes, pause partway through a countdown, restart and update the same ID to Go. Verify the saved time, reset write access, private state separation and unchanged Notes data on both cores.
- In [System Core](https://sim.tasc.run/core/), compare the same releases and disable the timer service in the browser lab. Confirm that availability follows the session. Battery, GNSS, link and refresh scenarios are synthetic. Virtual cartridge insertion and ejection belong to the separate [Cartridges prototype](https://sim.tasc.run/).
- Test physical input, timing, power, e-paper and removable media on the [reference board](https://github.com/tasc-run/core/issues/1) when available. Hardware and real cartridge handling remain unverified.
