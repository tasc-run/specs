# 0006 · Event apps and private state

**Status** · Experimental in the browser and local ESP32-S3 QEMU, 24 December 2026.

## Context

The [Notes interface](0003-bundled-notes.md) exposes a shared document. A countdown needs elapsed time and a private record. It should work with either Core and keep its progress when a different guest implementation replaces it. The app should have no way to read a note.

## Decision

Add `tasc.events.v1` to the [v1 package format](../rfcs/0002-app-package.md#binary-layout). The host supplies events, a state word and a native view. The guest chooses the next state and describes what to display. Core resolves [device capabilities](0005-device-capabilities.md) separately from the owner's permission to persist data.

The first component is a countdown. The [SDK examples](https://github.com/tasc-run/core/tree/main/experiments/timer-wasm) implement Timer in Rust and Go. Both declare `display`, `storage` and `timer` as required, with `keyboard` and `touch` optional. The host supplies elapsed seconds independently of display refresh. No wall clock, background alarm or network connection is required.

### Calls and rendering

Every guest exports `memory`, `tasc_event` and `tasc_view`. The optional `tasc_ui` export selects the button grid described below. Event and view parameters and results are Wasm i32 interpreted as unsigned values. Call `_initialize() -> ()` once first if exported. Guests can import `tasc.feature(i32) -> i32`. A grid guest with a compatible SQLite descriptor can also import [typed queries](0007-private-sqlite.md#typed-query-import) or [page selection](0007-private-sqlite.md#page-selection-import). Reject Notes imports, WASI and imported memory.

For a countdown without `tasc_ui`:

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

### Button grid view

The [SDK](https://github.com/tasc-run/core/tree/main/sdk) compiles a restricted TSX tree into guest data. A Stack holds a caption and value followed by one Grid of Buttons. The runtime has no JSX evaluator. The native renderer owns fonts, focus and control geometry.

For a grid, call `tasc_event(event, value, state) -> next` as above. Restore uses event 0. A button activation sends event 7 with its declared ASCII action. Directional movement wraps within the row or column and changes only host focus. After the event, read `tasc_ui() -> offset` and copy the following [144 bytes](https://github.com/tasc-run/core/blob/main/firmware/main/widget_page.h) from guest memory. Offsets below are relative to that address.

| Offset | Bytes | Meaning |
| --- | --- | --- |
| 0 | 4 | ASCII `TUI1` |
| 4 | 1 | Columns, 1–4 |
| 5 | 1 | Button count, filling 1–5 complete rows |
| 6 | 2 | Zero |
| 8 | 16 | Title, 1–15 printable ASCII characters |
| 24 | 120 | Space for 20 row-major records of six bytes each |

Each active record contains a unique action byte (33–126), a primary flag (0 or 1) and a four-byte label field holding 1–3 printable ASCII characters. NUL-terminate the title and labels and zero-fill remaining bytes. Use only the first `count` records.

Read `tasc_view(next, 3)` for the value and `tasc_view(next, 4)` for the caption. Each result is a guest offset to a NUL-terminated printable ASCII string, at most 16 and 20 characters respectively. Reject out-of-range reads, invalid geometry, duplicate actions and malformed strings before committing a staged update.

[Calculator](https://github.com/tasc-run/core/tree/main/examples/calculator) requires `display` and `storage`, with optional `keyboard` and `touch`. It requests `data.read` and `data.write`. Calculator uses TUI1. Notes retains its document interface and Timer its countdown view. Home has one active event entry. Launching Calculator replaces the Timer shortcut while leaving an installed Timer available through App Manager.

### Private data and clipboard

A TUI1 guest may export either or both of the following functions. Resolve their stable offsets in the guest’s fixed memory page before restore. Reject an out-of-bounds buffer or an overlap between the two regions. The optional buffers do not change the 144-byte layout. Firmware requires that layout to remain unchanged across actions.

- `tasc_data() -> i32` identifies 512 private bytes in addition to the state word. Restore saved bytes or zeros before event 0. Without a database descriptor, the host treats these bytes as opaque. With SQL3, restore page zero and reuse the same window for every logical page. An update must understand the saved encoding.
- `tasc_clipboard() -> i32` identifies a separate 32-byte transfer buffer. Start it empty. Use 1–31 printable ASCII bytes with trailing zero padding. Transfer text on explicit copy and paste actions only. Clear the transfer buffer afterwards. The volatile device clipboard is excluded from status and saved records.

The following events take zero as the value argument. Events 8–11 require the private buffer. Events 12–13 require the clipboard buffer.

| Event | Calculator behavior |
| --- | --- |
| 8 · Older | Show a previous operation, newest first. |
| 9 · Newer | Move toward the live calculation. |
| 10 · Recall | Insert the selected result as the current operand. |
| 11 · Erase history | Clear all history entries. The clear key alone resets the current calculation. |
| 12 · Copy | Write the displayed number into the transfer buffer for the host. |
| 13 · Paste | Read a number supplied by the host into the current operand. |

Calculator stores the [last ten completed operations](https://github.com/tasc-run/core/tree/main/examples/calculator#history-and-clipboard). Its live calculation resets on a new launch.

### State and permissions

The host mediates persistence of the private 32-bit word and any private bytes. `data.read` is mandatory. A read-only guest can run and change its in-memory state. Restarting restores the last confirmed value. Saving requires both a `data.write` request and an owner grant for the release. A Timer grant has no effect on Notes.

When writes are allowed, checkpoint changes on user actions, suspension and completion. Skip intermediate running ticks to limit flash writes. A sudden loss of power can lose time since the last checkpoint. A restarted Timer always resumes paused. A failed commit or unconfirmed readback must block further writes until recovery.

Firmware keeps the word and optional 512-byte buffer in the event app’s slot record alongside its ID, package digest and grant. With [SQL1, SQL2 or SQL3](0007-private-sqlite.md), a [private SQLite file reference](0007-private-sqlite.md#format-4-storage-reference) replaces the saved buffer. Its block map and file digest remain private to the host. A guest with up to 64 logical pages still addresses only its current 512-byte window. The [App Manager](0004-local-app-manager.md) stages and validates an update against the **saved** state. Keep the ID and ABI, increase the revision and start the replacement read-only. The replacement must understand the previous encoding. Choose **Enable saving** in the monitor after each install or update to commit new changes. Reboot and relaunch restore the last saved record. Removing the app discards its private record. The separate shared note survives. There is no secure erase guarantee.

### Portability and trust

The same package bytes run under both Rust and TinyGo Core. The [countdown adapter](https://github.com/tasc-run/core/blob/main/simulator/core/events.ts) runs two pinned Timer releases. It compares the header and module digest against the reviewed pin and trailer, then instantiates the guest with browser WebAssembly. Both releases use the same local storage key, `tasc.app.timer.v1`, with write access tied to the package digest. Selecting a release in this preview is separate from installing a revision on firmware. Browser storage and QEMU flash do not synchronize.

A separate [grid adapter](https://github.com/tasc-run/core/blob/main/simulator/core/widgets.ts) loads the pinned Rust and Go Calculator releases for the [UI catalog](https://ui.tasc.run/) and [System Core](https://sim.tasc.run/core/?app=calculator). The reviewed Calculator releases automatically save history to `tasc.app.calculator.data.v1` when local storage is available. Local storage is scoped to the origin and simulated device. In System Core, [portable history](0011-portable-sqlite.md) can bind Calculator to a cartridge instead. A browser clipboard can outlive the emulated device.

The [firmware interpreter](https://github.com/tasc-run/core/blob/main/firmware/main/notes_vm.c) runs a separate event VM with a 64 KiB linear memory limit, a 256-element table limit and a shared budget of one million interpreter gas units per event and its layout and view queries. Browser execution has no equivalent instruction budget. Application-level record separation does not protect data from the local device owner. Only run trusted packages. Publisher authentication and isolation for arbitrary third-party code remain open.

## Verification

- From Core, run `node --test test/timer-package.test.ts`. Check the package layout, common transitions, state restoration in both language directions and rejection of Notes permissions and imports.
- From Workspace, run `pnpm firmware:test`. Install Rust Timer, allow writes, pause partway through a countdown, restart and update the same ID to Go. Verify the saved time, reset write access, private state separation and unchanged Notes data on both cores.
- In [System Core](https://sim.tasc.run/core/), compare the same releases and disable the timer service in the browser lab. Confirm that availability follows the session. Battery, GNSS, link and refresh scenarios are synthetic. Virtual cartridge insertion and ejection belong to the separate [Cartridges prototype](https://sim.tasc.run/).
- On already built, compatible images run `pnpm firmware:widgets` from Workspace. The [Calculator regression](https://github.com/tasc-run/core/blob/main/tools/emulator/widgets.mjs) compares native frames on each Core during Rust v5 installation, Go v6 update, input, rejected updates and relaunch. It checks the firmware artifacts and running code partition for changes and verifies removal after restart.
- Test physical input, timing, power, e-paper and removable media on the [reference board](https://github.com/tasc-run/core/issues/1) when available. Hardware and real cartridge handling remain unverified.
