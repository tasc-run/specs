# 0003 · Bundled WebAssembly Notes apps

**Status** · Experimental on the ESP32-S3 QEMU target, 24 December 2026.

## Decision

Link one [system Core](0002-selectable-core.md) and a shared wasm3 interpreter into each firmware image. Embed the same Rust and Go Notes modules in both images. This lets us exercise the same compiled apps across cores without requiring an installer or a separate guest toolchain on every development machine. The cost includes interpreter code, guest memory and enough headroom to validate a new instance before releasing the old one.

Boot into the Rust implementation of Notes. Selecting Go or Rust replaces the app on the running Core. Rebooting resets app selection and preserves the note. Switching cores starts a new QEMU process on compatible flash.

## Experimental interface

- A trusted module exports one memory and `buffer() -> i32`, `load() -> i32` and `save(length: i32) -> i32`. The Go build also requires one call to `_initialize()`.
- All offsets and lengths refer to bytes. A 512-byte buffer must fit in the 64 KiB memory page. Limit calls with an execution budget. Allow only `tasc.note_read` and `tasc.note_write` with two i32 parameters and one i32 result.
- Read through the guest on boot, app replacement and post-commit verification. A replacement must restore the exact current note before taking over. Keep the existing instance if activation fails.
- An edit must pass Core validation. A changed note must also pass the app's validation and invoke the matching write import exactly once. Only commit the approved bytes after the guest returns the expected length. Empty input clears the note. A trap or a negative result cannot authorize a write.
- NVS, navigation, display and final readback checks stay in the firmware. Node drives the serial monitor and provides a separate reference host for module tests.

This experiment trusts two reviewed build inputs. It does not define a stable app ABI, a public SDK, a cartridge format or a sandbox for third-party code.

## Verification

Run `pnpm firmware:apps` from Workspace for all four combinations. Verify the embedded bytes, active module, app rejection checks, guest reads and writes, UTF-8 limits, saved contents and framebuffer. Check both software reset and fresh processes on disposable flash. Run `pnpm firmware:test` to include I/O fault tests and Core navigation. Keep hardware claims separate until the first-board protocol has been completed.
