# 0002 · Selectable Core implementations

**Status** · Applied to the ESP32-S3 QEMU firmware on 24 December 2026. Hardware validation is open.

## Decision

Rust is the reference implementation. TinyGo is experimental. Build one implementation into each firmware image. Default to Rust and reject unknown selections. Switching in the monitor starts another QEMU process on the same virtual device. A normal restart keeps the current implementation.

Both implementations own boot state, command dispatch, navigation, input validation, note edits and the decision to accept or reject a write. C owns the ESP-IDF integration, UART framing, pixel drawing and flash operations. The linked implementation returns its own identity. The build, boot report and monitor must agree.

An app's source language is independent of this choice. Rust and Go WebAssembly examples currently execute on Node.js and access the emulated firmware over UART. On-device WebAssembly remains a separate decision.

## Compatibility

- Both implementations use the same event, action and state layout in Core's `firmware/main/core.h`. Keep that interface internal until it is versioned.
- Keep the same NVS namespace `notes`, string key `text`, 512-byte UTF-8 limit and LF line breaks. Only a verified readback of a changed note permits a success response. On uncertain storage state, block further writes until a fresh boot.
- Keep the same visible navigation and deterministic frames for the same state. Compare identity and live heap separately.
- A change to persistent storage needs a migration plan before either implementation can use it. The launcher rejects incompatible flash sizes and partition tables.

## Verification

Run `pnpm firmware:test` from Workspace with no Core selection. Both implementations must pass the shared driver tests, the individual boot and restart tests, and alternating Rust and TinyGo boots with an edit and a deletion. Maintain a single test contract as behavior evolves. Keep TinyGo experimental until its behavior, resource use and recovery are validated on a physical board.
