# 0007 · Private SQLite tables

**Experimental** · Rust and TinyGo firmware in local QEMU

## Context

Calculator needs a history that survives app updates and a change of Core. Each release must see the same rows while another installation with a different app ID must start empty. A WebAssembly guest has one 64 KiB memory page. Loading a separate database engine into each guest would compete with its code and working data.

## Decision

Core owns SQLite. An [event app](0006-event-apps.md) can opt into one private database with up to four typed tables. The [SDK](https://github.com/tasc-run/core/tree/main/sdk#versioned-tables-and-typed-queries) compiles `sqlite.json` into a descriptor and Rust or Go row helpers. The guest supplies values through its existing 512-byte `tasc_data` window. It cannot supply SQL, another app ID, a file path or a database handle.

The optional export `tasc_sqlite() -> i32` points to a 164-byte descriptor in guest memory. It requires both `tasc_ui` and `tasc_data`. Firmware validates and copies the descriptor before the first event.

### SQL1 single-table descriptor

| Offset | Bytes | Contents |
| --- | ---: | --- |
| 0 | 4 | ASCII `SQL1` |
| 4 | 1 | Column count, 1–8 |
| 5 | 1 | Row capacity, 1–64 |
| 6 | 2 | Zero |
| 8 | 16 | Table name |
| 24 | 136 | Eight 17-byte entries, each a 16-byte column name and one type tag. Zero unused entries. |
| 160 | 4 | Zero |

Names match `[a-z][a-z0-9_]{0,14}` followed by zero padding. Reserve the `sqlite_` prefix and the implicit primary key `position`. Column names must be distinct. Tags 1, 2 and 3 encode u8, i32 and i64. Pack fields little-endian in declaration order. The total capacity times row width must fit in 512 bytes. Keep unused tail bytes zero. Each all-zero row represents an absent position. Include a presence field if zero is a meaningful record.

### SQL2 versioned descriptor

The descriptor remains 164 bytes. Bytes 0–3 contain ASCII `SQL2`, byte 4 holds the current schema version, byte 5 holds the table count (1–4), and bytes 6–7 are zero. From offset 8, encode each table in declaration order.

1. Write three bytes for the introduction version (`since`), capacity (1–64 rows) and column count (1–8).
2. Write the ASCII table name and one zero terminator. For each column write its type tag, name and a zero terminator. Use the same identifier and type rules as SQL1. Table names must be distinct.
3. Pad the unused descriptor tail with zeros. Concatenate the tables in the data window without alignment padding. Their combined row capacity must fit in 512 bytes.

Start at version 1. Each table may retain the preceding version or advance by one. The final introduction version must match byte 4. Keep every previously committed table definition and its introduction version unchanged. The first new table must advance the version. Several new tables may share that version. A package may include all intervening steps in a single update. SQL1 supplies the original version 1 table and keeps SQLite’s historical `user_version=0` until migration.

On the first write grant Core applies schema changes and sets `PRAGMA user_version` in one transaction. An interrupted migration before publication preserves the previous reference. A same-version rename, removal, reorder, change of type or capacity, gap or downgrade is incompatible. The app package revision increases independently of the schema version.

### SQL3 paged descriptor

The [SDK](https://github.com/tasc-run/core/tree/main/sdk#paged-tables) selects SQL3 when a versioned schema includes a top-level integer `pages` from 2 to 64. Keep the SQL2 descriptor layout, replace bytes 0–3 with ASCII `SQL3`, store `pages` at byte 6 and keep byte 7 zero. Each logical page repeats all table definitions. The capacity of each table is per page. Their combined packed width must fit in the same 512-byte window on every page. At 64 pages the logical capacity is 32 KiB. Earlier runtimes that support only 2–8 pages reject larger descriptors.

The guest addresses rows by a zero-based page and a zero-based local position. Core stores the SQLite primary key as `page * table.rows + local_position`, using each table’s own capacity. Empty rows occupy no SQL record. Row helpers, prepending and filtering operate within the selected page. Prepending drops the last row there without shifting records on other pages.

An existing SQL1 or SQL2 database may adopt paging with the same normalized tables and version, or append tables under the SQL2 migration rules. Existing rows become page zero. Other pages and added tables start empty. The first write grant publishes the migration. Once SQL3 is committed, retain the page count, layout and introduction versions of existing tables. Reject a return to a single window, a page count change or a schema downgrade. SQLite `user_version` holds the schema version, independent of the page count and package revision.

### Page selection import

A version 1 grid guest with `tasc_data` and an SQL3 descriptor may import `tasc.page(i32) -> i32` with or without `tasc.query`. A fresh guest starts on page zero. The cursor is volatile.

| Argument | Result and effect |
| --- | --- |
| −1 or the current index | Return the selected index. Preserve edits and the page budget. |
| Another index in range, with a clean window and remaining budget | Load all tables for that page into the same window and return the new index. |
| Invalid index, unsaved edits, exhausted budget or failed read | Return −1. Preserve both the selected index and the window. |

Core permits four page loads per event, including its views, independently of the eight query calls. Firmware charges a load when it starts reading another page, even if the read fails. Changing pages never saves edits. A dirty window must match its last checkpoint again or reach a successful checkpoint before switching. In read-only mode the owner can enable saving or restart the device and launch the app again to discard edits. Reopening the running app resumes its current page.

### Flash layout and migration

SQL1, SQL2 and SQL3 use the same [firmware VFS](https://github.com/tasc-run/core/blob/main/firmware/main/app_pager.c). SQLite’s file pages are 1 KiB each. The complete file, including the schema and B-tree overhead, must fit in 64 KiB. A dense set of narrow rows can reach this limit before all logical positions are occupied. Overflow leaves the last confirmed checkpoint available after restart. The guest’s 512-byte window excludes the clean copy used for paging, cached page-zero data, SQLite state and working buffers.

The [4 MiB QEMU layout](https://github.com/tasc-run/core/blob/main/firmware/partitions.csv) keeps the original package banks and NVS offsets. Each of the eight app slots owns separate regions in two data partitions.

| Partition | Start | Size | Slot allocation |
| --- | ---: | ---: | --- |
| `appdb` (0x41) | `0x220000` | 256 KiB | Two legacy 16 KiB banks, selectors 1 and 2 |
| `appblocks` (0x42) | `0x260000` | 1,536 KiB | Two 96 KiB zones, selectors 3 and 4 |

When upgrading an image with the original `appdb` table, the [QEMU launcher](https://github.com/tasc-run/core/blob/main/tools/emulator/flash.mjs) verifies the partition layout and erased tail, creates a private `.pre-appblocks` recovery copy, and preserves NVS, installed packages and both legacy banks. Unknown layouts, occupied space or a conflicting backup stop migration. This step only extends the partition table. Each legacy SQL1, SQL2 or SQL3 file remains readable until its first successful database write promotes it to the mapped format. Physical promotion does not change the app’s schema version, logical page count or grants.

### Format 4 storage reference

The NVS namespace is `app_store` and the key is `s0` through `s7`. All offsets below are bytes from the start of the slot record. The mapped record is 340 bytes. Its first 276 bytes share the legacy field positions. Select the interpretation of the length and cursor from byte 274.

| Offset | Bytes | Contents |
| --- | ---: | --- |
| 0 | 76 | Format 4, package bank, grants, app ID, package digest, package length and private state word |
| 76 | 164 | SQL1, SQL2 or SQL3 descriptor |
| 240 | 32 | SHA-256 of the entire SQLite file in logical block order |
| 272 | 2 | Unsigned little-endian length. For selectors 3 and 4 this is 1–64 blocks. For selectors 1 and 2 this is the file size in bytes, a positive multiple of 1,024 up to 16,384. |
| 274 | 1 | Database selector, independent of the package bank |
| 275 | 1 | One past the last allocated physical block, 1–96. Legacy records require zero. |
| 276 | 64 | Physical block indices in logical file order. Zero unused entries. Absent in 276-byte legacy records. |

For slot `s` and selector `b` in 3–4, the zone starts at `0x260000 + s * 0x30000 + (b - 3) * 0x18000`. Logical block `i` starts at that address plus `map[i] * 1024`. Every live index must be unique and strictly below the cursor. Block zero is valid. Only the logical block count determines which map entries are live. Reject inconsistent lengths, invalid selectors, out-of-range or duplicate live entries, nonzero unused entries and digest mismatches.

### Checkpoint and recovery

Core compares the selected rows with their saved values. It inserts, replaces or deletes only changed rows across the tables in one transaction. The [storage driver](https://github.com/tasc-run/core/blob/main/firmware/main/app_store.c) compares each SQLite block offered for writing with the saved block. It appends changed blocks to erased positions, verifies them by readback and retains the old map entries for unchanged blocks. A single row change may also change the SQLite header or other B-tree blocks.

When the active zone fills, the driver switches to the other zone and copies the live blocks needed to reconstruct the complete file there. Rotation and the initial promotion from a legacy bank are the only cases that require copying unchanged blocks. An interrupted write can leave occupied positions beyond the last committed cursor. A retry skips those positions.

Core hashes the reconstructed file and publishes the new map by committing the NVS record. The committed map remains authoritative until then. After confirming the new record by readback, the driver can erase the previous zone or retire the legacy banks. Reboot after an uncertain commit before allowing further edits.

The `SQLITE` status line includes `programmed` and `erased` in bytes and `rotations` in zone switches. These counters accumulate across all app databases since boot. They exclude NVS and package writes. Compare deltas within a single boot. They describe driver activity in the database partitions and cannot establish physical flash lifetime.

### Typed query import

A version 1 event package can import `tasc.query(i32, i32, i32, i64, i32) -> i32` when it exports an SQL2 or SQL3 descriptor, grid and data window. The generated Rust or Go function fixes the table, field and comparison. Arguments in order are the zero-based table index, zero-based field index (255 for position), comparison, signed value and nonnegative match offset. Comparison codes 0 through 5 mean equal, unequal, less, less or equal, greater and greater or equal. Values must fit the declared type. Positions use signed i32 parameters.

The host selects nonempty rows in ascending local position order. It returns local position plus one on a match, zero when no row matches and −1 on failure. An event including its views permits eight calls. Core binds values and offsets and uses an in-memory SQLite table built from the caller’s live window. Queries can see pending edits without persisting them. Browser hosts mirror the comparisons on packed rows. No SQL string, storage path or cross-app selector crosses the ABI.

Calculator keeps ten operations in `history` and adds `stats.completed` at version 2. A new counter starts empty and counts completions from migration or the last clear. Selecting **Older** or **Newer** uses an operator filter. An unavailable query and an empty history have different messages.

## Lifetime and failure cases

- Install and update start read-only. **Enable saving** imports compatible legacy bytes and creates the first image. An existing database requires an exact schema match or a compatible additive migration. Read-only inspection leaves the committed image intact.
- Core selects storage by installed app slot and validates the package identity. It checks the reference and digest on restore. A failed stage leaves the previous committed image authoritative. An uncertain commit requires a reboot to resolve the selected bank.
- A successful removal retires both legacy banks and both mapped zones. Reinstalling an ID starts empty. Logical isolation assumes trusted local packages and a trusted monitor. Flash and backups are unencrypted. Removal offers no forensic erasure guarantee.
- The package header is unchanged. Earlier firmware can ignore an optional export but cannot link an unsupported query or page import. Local browser storage is scoped to the origin and SDK preview data is temporary. [Portable Calculator history](0011-portable-sqlite.md) shares a SQLite file with firmware. Local previews do not validate firmware persistence.

## Verification

The [Ledger fixture](https://github.com/tasc-run/core/tree/main/examples/ledger) declares eight pages of 32 entries, each with two i32 fields and one i64 field. The first eight descriptor bytes in hexadecimal are `53 51 4c 33 01 01 08 00`. After filling the eighth page (index 7), local positions 0 and 31 occupy SQLite keys 224 and 255. Filtering for positive sequence numbers with match offsets 0 and 31 returns 1 and 32 through the raw import. Check that editing one entry leaves the others intact, that restart selects page zero, and that reselecting page 7 restores the edit after a Rust-to-Go package update. From Core run `node --test sdk/sqlite.test.ts examples/ledger/ledger.test.ts` to check the bindings and guest behavior.

From Workspace, use compatible frozen builds for the local QEMU checks.

- Run `pnpm firmware:contacts` with disposable flash to exercise [Contacts](https://github.com/tasc-run/core/tree/main/examples/contacts) beyond the first 16-record page. Set `TASC_DB_STRESS=1` to fill all four pages, reject overflow, update the guest, edit and reuse a slot. Check that search and cancelled edits preserve the file. The guest packs two 16-byte fields into four `i64` values per row and scans the pages itself. The application-specific layout and matching rules add no SQL3 opcodes.
- Run `pnpm firmware:pages` for Ledger on Rust and TinyGo Core. Verify page selection and persistence after switching guests and rebooting.
- Run `pnpm firmware:capacity` for the [64-page fixture](https://github.com/tasc-run/core/tree/main/examples/ledger/capacity). The descriptor begins with `53 51 4c 33 01 01 40 00`. Fill 2,048 entries, update the guest from Rust to Go and edit the first entry on page 33 repeatedly to force rotation. Check the first, middle and last pages after reboot. The [capacity test](https://github.com/tasc-run/core/blob/main/tools/emulator/capacity.mjs) reconstructs the file from NVS and flash, checks every row and runs an independent integrity check. Compare programmed bytes against the cost of a full snapshot on each edit. Verify that navigation and queries leave the database partitions and write counters unchanged.
- Run `pnpm firmware:sqlite` for Calculator. Set `TASC_DB_STRESS=1` to exercise 100 saves per guest and Core. The [firmware test](https://github.com/tasc-run/core/blob/main/tools/emulator/sqlite.mjs) opens the saved databases independently, checks exact rows and integrity, and exercises migration, incompatible updates, isolation, slot reuse and reboot.

See [measurements and remaining hardware work](https://github.com/tasc-run/core/blob/main/docs/sqlite.md).
