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

### Typed query import

A version 1 event package can import `tasc.query(i32, i32, i32, i64, i32) -> i32` when it exports SQL2, grid and data descriptors. The generated Rust or Go function fixes the table, field and comparison. Arguments in order are the zero-based table index, zero-based field index (255 for position), comparison, signed value and nonnegative match offset. Comparison codes 0 through 5 mean equal, unequal, less, less or equal, greater and greater or equal. Values must fit the declared type. Positions use signed i32 parameters.

The host selects nonempty rows in ascending position order. It returns physical position plus one on a match, zero when no row matches and −1 on failure. An event including its views permits eight calls. Core binds values and offsets and uses an in-memory SQLite table built from the caller’s live window. Queries can see pending edits without persisting them. Browser hosts mirror the comparisons on packed rows. No SQL string, storage path or cross-app selector crosses the ABI.

Calculator keeps ten operations in `history` and adds `stats.completed` at version 2. A new counter starts empty and counts completions from migration or the last clear. Selecting **Older** or **Newer** uses an operator filter. An unavailable query and an empty history have different messages.

## Lifetime and failure cases

- Install and update start read-only. **Enable saving** imports compatible legacy bytes and creates the first image. An existing database requires an exact schema match or a compatible additive migration. Read-only inspection leaves the committed image intact.
- Core selects storage by installed app slot and validates the package identity. It checks the reference and digest on restore. A failed stage leaves the previous committed image authoritative. An uncertain commit requires a reboot to resolve the selected bank.
- A successful removal retires both banks. Reinstalling an ID starts empty. Logical isolation assumes trusted local packages and a trusted monitor. Flash and backups are unencrypted. Removal offers no forensic erasure guarantee.
- The package header is unchanged. Earlier firmware can ignore an optional export but cannot link the new query import. The browser uses its own per-origin storage, and SDK preview data is temporary. Neither validates firmware persistence.

## Verification

Run `pnpm firmware:sqlite` from Workspace on compatible frozen builds. Set `TASC_DB_STRESS=1` to exercise 100 saves per guest and Core. The [firmware test](https://github.com/tasc-run/core/blob/main/tools/emulator/sqlite.mjs) opens the saved databases independently, checks exact rows and integrity, and exercises migration, incompatible updates, isolation, slot reuse and reboot. See [measurements and remaining hardware work](https://github.com/tasc-run/core/blob/main/docs/sqlite.md).
