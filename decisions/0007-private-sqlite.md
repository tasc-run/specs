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

On the first write grant Core encodes all tables into the inactive bank in one transaction, including the new `PRAGMA user_version`. An interrupted migration before publication preserves the previous reference. A same-version rename, removal, reorder, change of type or capacity, gap or downgrade is incompatible. The app package revision increases independently of the schema version.

### SQL3 paged descriptor

The [SDK](https://github.com/tasc-run/core/tree/main/sdk#paged-tables) selects SQL3 when a versioned schema includes a top-level integer `pages` from 2 to 8. Keep the SQL2 descriptor layout, replace bytes 0–3 with ASCII `SQL3`, store `pages` at byte 6 and keep byte 7 zero. Each logical page repeats all table definitions. The capacity of each table is per page. Their combined packed width must fit in the same 512-byte window on every page.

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

### SQL3 flash layout

Logical pages are distinct from SQLite’s 1 KiB file pages. The [firmware VFS](https://github.com/tasc-run/core/blob/main/firmware/main/app_pager.c) reads the selected app’s bank. A checkpoint replaces the selected range of each table in one transaction. The [store](https://github.com/tasc-run/core/blob/main/firmware/main/app_store.c) keeps the committed bank immutable, writes changed blocks to the inactive bank and copies unchanged blocks in 1 KiB steps. It verifies the staged bytes and computes a digest before committing the new bank reference in nonvolatile storage (NVS). Only that commit publishes the image. A logical page edit can therefore write a complete file to flash.

The entire file, including schema and B-tree overhead, must fit in one 16 KiB bank. A sparse database can fit even when every declared position could not be populated. On overflow, staging fails and the last confirmed checkpoint remains available after restart. The guest’s 512-byte window does not bound total firmware RAM use. Core also keeps a clean copy, cached page-zero data, SQLite state and working buffers.

### Typed query import

A version 1 event package can import `tasc.query(i32, i32, i32, i64, i32) -> i32` when it exports an SQL2 or SQL3 descriptor, grid and data window. The generated Rust or Go function fixes the table, field and comparison. Arguments in order are the zero-based table index, zero-based field index (255 for position), comparison, signed value and nonnegative match offset. Comparison codes 0 through 5 mean equal, unequal, less, less or equal, greater and greater or equal. Values must fit the declared type. Positions use signed i32 parameters.

The host selects nonempty rows in ascending local position order. It returns local position plus one on a match, zero when no row matches and −1 on failure. An event including its views permits eight calls. Core binds values and offsets and uses an in-memory SQLite table built from the caller’s live window. Queries can see pending edits without persisting them. Browser hosts mirror the comparisons on packed rows. No SQL string, storage path or cross-app selector crosses the ABI.

Calculator keeps ten operations in `history` and adds `stats.completed` at version 2. A new counter starts empty and counts completions from migration or the last clear. Selecting **Older** or **Newer** uses an operator filter. An unavailable query and an empty history have different messages.

## Lifetime and failure cases

- Install and update start read-only. **Enable saving** imports compatible legacy bytes and creates the first image. An existing database requires an exact schema match or a compatible additive migration. Read-only inspection leaves the committed image intact.
- Core selects storage by installed app slot and validates the package identity. It checks the reference and digest on restore. A failed stage leaves the previous committed image authoritative. An uncertain commit requires a reboot to resolve the selected bank.
- A successful removal retires both banks. Reinstalling an ID starts empty. Logical isolation assumes trusted local packages and a trusted monitor. Flash and backups are unencrypted. Removal offers no forensic erasure guarantee.
- The package header is unchanged. Earlier firmware can ignore an optional export but cannot link an unsupported query or page import. The browser uses its own per-origin storage, and SDK preview data is temporary. Neither validates firmware persistence.

## Verification

The [Ledger fixture](https://github.com/tasc-run/core/tree/main/examples/ledger) declares eight pages of 32 entries, each with two i32 fields and one i64 field. The first eight descriptor bytes in hexadecimal are `53 51 4c 33 01 01 08 00`. After filling the eighth page (index 7), local positions 0 and 31 occupy SQLite keys 224 and 255. Filtering for positive sequence numbers with match offsets 0 and 31 returns 1 and 32 through the raw import. Check that editing one entry leaves the others intact, that restart selects page zero, and that reselecting page 7 restores the edit after a Rust-to-Go package update. From Core run `node --test sdk/sqlite.test.ts examples/ledger/ledger.test.ts` to check the bindings and guest behavior.

From Workspace, use compatible frozen builds for both local QEMU checks.

- Run `pnpm firmware:pages` for Ledger on Rust and TinyGo Core. Verify page selection and persistence after switching guests and rebooting.
- Run `pnpm firmware:sqlite` for Calculator. Set `TASC_DB_STRESS=1` to exercise 100 saves per guest and Core. The [firmware test](https://github.com/tasc-run/core/blob/main/tools/emulator/sqlite.mjs) opens the saved databases independently, checks exact rows and integrity, and exercises migration, incompatible updates, isolation, slot reuse and reboot.

See [measurements and remaining hardware work](https://github.com/tasc-run/core/blob/main/docs/sqlite.md).
