# 0012 · Paged SQLite address books on virtual cartridges

Experimental · 25 December 2026 · [Try it](https://sim.tasc.run/core/#cartridge-lab) · [Walkthrough](https://github.com/tasc-run/core/blob/main/docs/virtual-cartridges.md#take-contacts-to-another-device)

## Decision

Extend the [portable SQLite contract](0011-portable-sqlite.md) to a second, paged owner. Selecting **Contacts** at insertion binds the reviewed Rust v1 or Go v2 guest to a private address book for the duration of that mount. Its executable remains on each device. A new book starts empty. Ejecting restores the local book and releases write grants. Neither local records nor permissions move with the cartridge.

## File and page layout

- A cartridge with a Contacts database uses `TASCART/3`. The [existing envelope](0010-virtual-cartridges.md#transfer-format), checksum and generation rules still apply. The first Contacts write promotes a v1 or v2 image. An export without Contacts keeps its previous format. Back up the image first. Older readers reject v3.
- `databases.contacts` holds one base64-encoded, standalone SQLite image with schema version 1. `databases.calculator` may coexist and remains independent. Each owner has a separate 16 KiB limit. A SQLite attachment never becomes an app database.
- The [Contacts descriptor](https://github.com/tasc-run/core/blob/main/examples/contacts/sqlite.json) defines four 512-byte logical windows with 16 rows each. SQLite manages its own 1,024-byte file pages. The guest sees one window at a time. Core maps window and row to a zero-based `people.position` from 0 to 63. Empty slots have no row. Deletion leaves other positions unchanged.
- Each row holds a name and a number packed into four little-endian 64-bit integers (`n0`, `n1`, `p0`, `p1`). Fields are zero-padded to 16 bytes. Names are trimmed printable ASCII, nonempty and distinct from the placeholder `_`. Numbers accept digits with an optional leading plus sign. No hidden bytes after a terminator are allowed.
- The host validates the reviewed owner, descriptor, rows and canonical SQLite image. On save the driver replaces only the selected database and advances the generation. The codec supports multiple windows, while access remains restricted to the two reviewed app schemas. Migration of arbitrary databases and larger applications such as Ledger remain open.

## Access and failure handling

The simulator saves confirmed edits on writable media. In local QEMU **Enable saving** applies to the selected app until ejection or revocation. A read-only insertion allows browsing, searching and downloading the database. Keep one current copy. After a failed save, reopen and inspect the last confirmed state. Use invented records only. Images, exports and browser storage are unencrypted. Physical media, power loss on hardware, synchronization and merging divergent edits remain unverified.

## Reproduce

Run `pnpm firmware:portable-contacts` with both firmware builds frozen. The [QEMU trace](https://github.com/tasc-run/core/blob/main/tools/emulator/portable-contacts.mjs) fills four windows using the browser guest, inserts at slot 17 on A, changes slot 64 and deletes slot 16 on B. It checks the returned file on a cold boot of A and again through WebAssembly, then repeats with the two Cores reversed. It checks all occupied rows and SQLite integrity independently, compares flash images and rejects stale generations. [Browser tests](https://github.com/tasc-run/core/blob/main/simulator/core/cartridge.test.ts) exercise both directions, read-only media, local isolation and storage errors.
