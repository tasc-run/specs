# 0011 · Private SQLite databases on a virtual cartridge

Experimental · 25 December 2026 · [Try it](https://sim.tasc.run/core/#cartridge-lab) · [Walkthrough](https://github.com/tasc-run/core/blob/main/docs/virtual-cartridges.md#take-calculator-history-to-another-device)

## Decision

An app can use its existing SDK database on removable media without changing its package. Core binds a verified app identity to a specific database for the duration of a mount. The user chooses the data location independently of the executable. The first owner is Calculator, installed on each device or provided by the browser simulator. The [Organizer packages](0010-virtual-cartridges.md) on the cartridge keep their own transport and permissions.

The reviewed Rust revision 5 and Go revision 6 use the same [SQL2 schema](https://github.com/tasc-run/core/blob/main/examples/calculator/sqlite.json). It holds ten history rows and one completed-operation counter. The user can switch app implementations and either Core without converting the history. Core checks both release identity and schema. An app cannot supply paths, SQL or a schema to open another app’s database. [Decision 0012](0012-portable-contacts.md) covers the paged SQL3 address book. Further owners and schema migrations require separate decisions and compatibility tests.

## Storage contract

- With **Calculator history** clear, the local app uses the current device’s private store. With it selected, Calculator reads the cartridge. An absent database means a fresh, empty history. A malformed image fails closed. Neither case imports local rows.
- The [v1 virtual image](0010-virtual-cartridges.md#transfer-format) is unchanged until the first portable database write. A database-bearing image starts with `TASCART/2` and LF. The digest line, overall size limit, canonical JSON rules and existing fields are unchanged. Version 2 additionally requires `databases`, currently an object with exactly one key, `calculator`. Its value is canonical base64 for the complete SQLite file. The file is independent of the attachment list. A mismatched header or unrecognized database owner is invalid.
- The reviewed descriptor is 164 bytes. The SDK window is 512 bytes. The current database is 3,072 bytes with 1,024-byte pages and SQLite user version 2. The single-window image limit is 16 KiB. Readers decode with the known layout, reconstruct canonical bytes with the same pinned SQLite encoder and compare the entire image. A checksum by itself gives no authority. A file produced by arbitrary SQL tools is outside this contract.
- On change, the host validates and publishes one new generation. The browser replaces one storage item under the exclusive mount lock. The monitor flushes a staged image and renames it after checking the prior revision. If publication fails, stop writing and recover from the last confirmed cartridge. Expired handles cannot edit a later mount.
- Older readers reject version 2. Export a backup before enabling the portable database. Ejection restores the local binding. Replacing, upgrading or removing an installed package while ejected leaves the cartridge unchanged. Normal export includes all data on the medium even when a source was not selected.

## Access and implementation

The simulator uses the selected, content-pinned Calculator guest. Selecting history allows automatic saving unless **Read only** is checked. The [Wasm bridge](https://github.com/tasc-run/core/blob/main/simulator/wasm/sqlite.ts) uses the same encoder and decoder as the firmware. It loads on demand and operates offline after its assets are present. The browser query adapter still evaluates typed predicates on the guest window.

In QEMU, bit 4 (16) of `pm cart begin` selects the app database. The optional `calculator` file carries an image with its byte length and digest. After mount, `pm launch calculator` selects the reviewed local executable. Read access is immediate. The owner grants writes per insertion. Granting access can create the initial empty database. Firmware emits a `CART WRITE calculator` record with the complete encoded bytes when rows change. The bridge keeps payloads out of diagnostics. The monitor supports standalone download of the mounted database.

Read-only mode permits calculations and browsing. It prevents saving results and clearing the log. Private device grants, the clipboard, unfinished calculations, installation slots and other databases remain separate. Only synthetic data should be used. The file is unencrypted. This experiment provides neither concurrent editing nor synchronization.

## Verification

Run `pnpm firmware:portable-db` from Workspace on frozen builds. [The cross-device test](https://github.com/tasc-run/core/blob/main/tools/emulator/portable-db.mjs) seeds different local histories, writes on A and B, cold-boots A, checks read-only behavior and brings a browser edit back to firmware. It repeats with the two Cores swapped and verifies the actual SQLite tables, integrity, local data and all firmware hashes. The physical cartridge driver, power interruption during removal and T-Deck Pro measurements are still open.
