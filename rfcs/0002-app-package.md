# 0002 · App packages and permissions

**Draft** · Trusted Notes, Timer and Calculator packages run on two cores in local QEMU. The browser also runs pinned Timer and Calculator releases. Public review and hardware validation remain open.

## Motivation

A developer should be able to build a single offline file and inspect what the app wants to do before it runs. The device needs a bounded way to read that file and reduce the app's access. A [cartridge](0001-cartridge-manifest.md) still lists symbolic IDs. Reading a cartridge never locates, downloads or authorizes a package.

## Manifest

A v1 packer takes one WebAssembly module and a UTF-8 JSON object with exactly these seven fields. Reject duplicate keys, unknown fields, unsupported versions and unknown permissions. The reference CLI limits the JSON input to 4096 bytes.

```json
{
  "format": "tasc.app.v1",
  "id": "notes-rust",
  "revision": 1,
  "abi": "tasc.notes.v0",
  "permissions": ["notes.read", "notes.write"],
  "requires": ["display", "storage"],
  "optional": ["keyboard", "touch"]
}
```

The ID follows the [cartridge identifier rule](0001-cartridge-manifest.md#decoded-json-rules). It starts with a lowercase ASCII letter and contains 1–32 bytes of lowercase letters, digits or single internal hyphens. Revision is an integer from 1 through 4294967295. Both ABIs require read access and optionally request write access. Permissions are unique and unordered. Reject permissions from another ABI.

An [event app](../decisions/0006-event-apps.md) can keep one private state word and an optional 512-byte window into private data. This Timer manifest declares the additional service that delivers elapsed seconds.

```json
{
  "format": "tasc.app.v1",
  "id": "timer",
  "revision": 1,
  "abi": "tasc.events.v1",
  "permissions": ["data.read", "data.write"],
  "requires": ["display", "storage", "timer"],
  "optional": ["keyboard", "touch"]
}
```

## Device features

Both arrays are mandatory in v1. A known feature name may occur only once across both lists. Both ABIs require at least `display` and `storage`. An empty optional array is valid. Each bit below identifies a service across all boards. Preserve bit positions when adding services.

| Bit | Name | Bit | Name |
| ---: | --- | ---: | --- |
| 0 | `display` | 6 | `wifi` |
| 1 | `keyboard` | 7 | `bluetooth` |
| 2 | `touch` | 8 | `gnss` |
| 3 | `storage` | 9 | `lora` |
| 4 | `clock` | 10 | `imu` |
| 5 | `timer` | 11 | `battery` |
| 12 | `epaper` | 15 | `color` |
| 13 | `monochrome` | 16 | `partial-refresh` |
| 14 | `grayscale` | 17 | `buttons` |
| | | 18 | `trackball` |

`epaper` identifies an electronic paper target. `monochrome` means a two-tone rendering path. `grayscale` means more than two achromatic levels. `color` requires a chromatic rendering path and `partial-refresh` requires working region updates. Query `touch` separately. Declare `display` even if an app requires a specific panel feature. An app with an optional color path can use a monochrome fallback when bit 15 is disabled.

`buttons` means a navigation pad that emits discrete commands. `trackball` means a directional controller with a press action. Neither bit follows from the presence of a keyboard or touch controller. Both are optional simulated accessories in the browser lab. The baseline T-Deck Pro profile leaves them unset.

Use the [device profile decision](../decisions/0005-device-capabilities.md) to compute the enabled mask. Reject unknown bits, overlapping masks or a missing ABI requirement. Before installation, update and launch, reject a package if any required bit is disabled. A missing optional bit must allow activation. Repeat the check on boot. Keep incompatible installed apps in the catalog.

Either ABI in a v1 package may import `tasc.feature` with signature `(i32) -> i32`. Grid apps may also import the SQLite functions defined below. Notes also requires `tasc.note_read` and `tasc.note_write`. Pass a mask containing exactly one bit. Return 1 when the package declared that bit in either array and the service is currently enabled. Return 0 for all other inputs. For example, a guest declaring optional GNSS can call `feature(1 << 8)` and skip location controls on a zero result. This query grants no access to data or peripherals.

## Binary layout

A v1 `.tasc` file contains a 56-byte header, one module and a 32-byte trailer. Integers use unsigned little-endian encoding. JSON field order, whitespace and source paths do not enter the file.

| Offset | Bytes | Meaning |
| ---: | ---: | --- |
| 0 | 4 | ASCII `TASC` |
| 4 | 1 | Format version 1 |
| 5 | 1 | ABI 1 selects `tasc.notes.v0`. ABI 2 selects `tasc.events.v1`. |
| 6 | 1 | Requested permissions. Bit 0 means read, bit 1 means write. Use `notes.read` and `notes.write` for ABI 1 or `data.read` and `data.write` for ABI 2. Only masks 1 and 3 are valid. |
| 7 | 1 | ID length |
| 8 | 4 | Module length N from 8 through 65536 |
| 12 | 4 | Revision |
| 16 | 32 | ASCII ID followed by zero padding |
| 48 | 4 | Required feature mask |
| 52 | 4 | Optional feature mask |
| 56 | N | WebAssembly v1 module |
| 56 + N | 32 | SHA-256 of bytes 0 through 55 + N inclusive |

Reject nonzero padding, inconsistent lengths, extra bytes and mismatched digests. The entire v1 package is at most 65,624 bytes. Follow the [Notes call contract](../decisions/0003-bundled-notes.md) or the [event and view contract](../decisions/0006-event-apps.md#calls-and-rendering) selected by byte 5. The reference inspector validates WebAssembly and checks names and kinds without instantiation. The firmware checks function signatures, memory and startup behavior before accepting an app.

Legacy `tasc.app.v0` accepts only ABI 1. It keeps the first five JSON fields, format byte 0 and its original 48-byte header. The module starts at offset 48, followed immediately by the digest of that header and module. The maximum is 65,616 bytes. Treat these packages as requiring display and storage with no optional bits. They cannot import `tasc.feature`. Never rewrite an existing digest or transfer a grant between formats.

For ABI 2, the optional Wasm export `tasc_ui() -> i32` selects the [TUI1 button grid](../decisions/0006-event-apps.md#button-grid-view). Its layout is part of the module and covered by the same digest. The package header is unchanged. A runtime must support this extension to render [Calculator](https://github.com/tasc-run/core/tree/main/examples/calculator). Guests without this export retain countdown semantics. Grid guests may also export [private data and clipboard buffers](../decisions/0006-event-apps.md#private-data-and-clipboard) via `tasc_data` and `tasc_clipboard`. Only the private record can be persisted. A grid guest with `tasc_data` may also export `tasc_sqlite() -> i32` to describe [private SQLite tables](../decisions/0007-private-sqlite.md). SQL2 and SQL3 guests may import [`tasc.query`](../decisions/0007-private-sqlite.md#typed-query-import). Only SQL3 may import [`tasc.page`](../decisions/0007-private-sqlite.md#page-selection-import). The two imports are independent. Require a compatible descriptor, grid and data window for either. SQL3 declares 2–64 logical pages in the descriptor. The [flash block map](../decisions/0007-private-sqlite.md#format-4-storage-reference) belongs to the installed app’s local record and stays outside the package. Verify host support separately because older hosts can ignore an optional export.

## Device policy

A matching digest alone cannot establish publisher identity. Bundled releases use approved ID and digest pairs in the firmware build. A local owner can also authorize one specific ID and digest through the [App Manager](../decisions/0004-local-app-manager.md). The loader must verify the package against the expected identity and digest before passing the module to the interpreter. Rejecting a replacement must preserve the previous instance and saved data.

### Local lifecycle

- Inspect the file without running it. Show its ID, revision, byte count, requested permissions, required and optional features, availability and digest. Require explicit approval before starting a transfer. Bind approval to the inspected bytes and the current device state.
- Install only an absent ID. Update only an existing ID with the same ABI and a strictly higher revision. An installed package can replace a bundled release. A filename change has no effect on identity or ordering.
- Verify the staged bytes before committing the change. A Notes candidate must load the same saved note. An event candidate must restore a paused countdown or a valid grid and text fields using the saved word and any private data. Every new installation and update starts read-only, even for an ID previously granted write access.
- Removing an app releases its slot and discards its grant and any private event state. Removal survives reboot, including for built-in IDs. Keep the shared note even if no app remains. A subsequent fresh install can use any valid revision. This rule does not provide permanent rollback protection.

### Grants

For approved packages, intersect the requested permissions with the device grant. The application cannot change this grant. Only the local device controls can change it. The two built-in releases initially keep the existing editing behavior. Store each choice separately by package ID and bind it to the approved digest. A stored choice for different bytes or an unreadable record limits the current trusted app to reading. Grant updates must commit and read back before enabling writes.

| Requested | Device grant | Effective behavior |
| --- | --- | --- |
| Read | Read or read and write | Read only. Refuse an attempt to enable writes. |
| Read and write | Read | Refuse edits to the shared note. An event guest can change its in-memory state but cannot persist it. |
| Read and write | Read and write | Notes may change the shared note. An event app may persist only its own state word and its private buffer or SQLite database. |
| Any | No read grant | Refuse activation. |

All running Notes apps see the same note. A user who restricts one app can still edit the note in another authorized app. The local console is a trusted control surface. Restricting the app does not protect data from someone with direct access to that console or the unencrypted device image. Keep note data, user choices and credentials out of packages.

## Tradeoffs and validation

The fixed header permits bounded parsing on the device. An archive with multiple files could carry fonts and icons, but would need separate extraction, path and resource rules. New ABIs, publisher signatures, distribution and user-directed rollback need further decisions. There is no third-party sandbox or guarantee of compatibility with future revisions.

Use Core's `node --test test/package.test.ts test/timer-package.test.ts` to check binary layout, digest coverage, malformed inputs, package approval and cross-language event transitions. From Workspace run `pnpm app:bundle`, inspect both Notes outputs and run `pnpm firmware:test`. The two cores must agree on access, rejected operations, private state, note contents and persistence after an app change, reset or cold boot. Test a read-only request separately from a user revocation. Run `pnpm firmware:widgets` on compatible prebuilt images to check Calculator across both cores, including malformed updates that must leave the working release usable.
