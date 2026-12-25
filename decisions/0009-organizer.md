# 0009 · Installable Organizer apps and shared scheduling

Experimental implementation · 25 December 2026

Supersedes [0008](0008-calendar.md) for the Calendar client, zone data, records, reminders and guest access. The underlying Gregorian time and clock preference contracts remain in use.

## Decision

Keep time, persistence, permission checks, scheduling and notification review in Core. Ship Calendar, Clock and Tasks as [event packages](0006-event-apps.md) with IDs `calendar`, `clock` and `tasks`. Home opens the system Organizer launcher. A missing package can be installed from App Manager. A compatible runtime accepts later packages without recompiling either firmware. The three reference packages share [Rust source](https://github.com/tasc-run/core/blob/main/examples/organizer/main.rs). Their language is independent of the selected Rust or TinyGo Core.

A system-owned database lets reminders continue while a different app is running and preserves user data after package removal. Only the system chooses database locations, validates writes and tracks acknowledgments. This is separate from the [per-app SQLite service](0007-private-sqlite.md).

## Guest boundary

The [SDK](https://github.com/tasc-run/core/blob/main/sdk/services.ts) generates Rust or Go bindings from a `services.json` containing a single `kind` field. Supported values are `calendar`, `clock` and `tasks`. Service guests request `data.read` and `data.write`. A package request alone grants no Organizer access.

- The guest exports `tasc_service_kind()`, `tasc_services()` and `tasc_step_service(action)`. The fixed 4,096-byte window must fit in the guest’s single Wasm memory page. A service guest cannot combine this window with the current private checkpoint, clipboard or SQLite query/page interfaces.
- The first 3,200 bytes carry UTC and local minutes, uptime in seconds, locale and grants, the prior result, typed input, five world clocks and 32 filtered records. Clock sees alarms and timers. Calendar sees appointments. Tasks sees checklist items. Unrelated slots are zeroed. System recurrence anchors and acknowledgment timestamps stay outside the record copy.
- The remaining 896 bytes contain one proposed record, a target slot, input mode and twelve lines of 64 bytes each. A guest may render, request an upsert, request a deletion or exit. A zero upsert target requests allocation. Existing targets are 1-based and must belong to the same category.
- Core uses the installed package fingerprint and category to evaluate permissions. The owner can allow read, write and notifications, choose read only, or decline. Each category retains one approved fingerprint. A new fingerprint requires a new decision. Revoking read clears dependent grants. The fingerprint checks a reviewed release and makes no claim about the publisher.
- Only a foreground action may submit one mutation. The result pass cannot submit another. Read and write are required for changes. A nonsilent reminder also needs notification access. Failed persistence restores the prior record. Background ticks may redraw the view but cannot mutate it.

## Time, scheduling and notifications

Use unsigned UTC minutes since the Unix epoch for 2000–2099. The selected Core resolves local offsets offline using [444 reference points](https://github.com/tasc-run/core/blob/main/docs/time-zones.md) with transition schedules. Coverage is approximate. Outside known areas use the configured fallback offset. Manual mode uses a fixed offset. The labs inject simulated GPS samples.

Reject nonexistent local times. Resolve a newly entered ambiguous local time to its earliest UTC instant. Preserve the existing instant if its current local representation is unchanged. For daily, weekly and monthly repeats, advance on acknowledgment to the next valid occurrence after any missed intervals. Use the original local day for a shortened month and preserve the original recurrence anchor. A silent item does not automatically advance. Views show the stored occurrence, without expanding an entire series.

Use a 0, 10 or 60 minute lead, or 255 for silent. Promote the selected priority category first, then choose the earliest eligible pending alert, with slot order as the tie-breaker. Acknowledged, completed, silent and undated records do not trigger alerts. A revoked notification grant suppresses banners for the category. Quiet mode suppresses banners and wake. The owner can inspect due records from the system inbox even while banners are suppressed. History retains the latest acknowledgment per surviving record. Wake is a simulated transition while the runtime is active.

Preferences cover language (English or Italian), 12/24-hour display, date order, week start, quiet mode, wake, priority and grants. Localization is partial outside Organizer. Input uses an eight-digit date and 24-hour time regardless of display preference.

## Persistence and migration

The [firmware store](https://github.com/tasc-run/core/blob/main/docs/organizer-storage.md) uses one SQLite table with 32 shared records. Each wire row is 96 bytes, including a zero-padded UTF-8 title of at most 79 bytes. Tasks may omit their deadline when silent and nonrecurring. The device keeps a release-specific permission record in NVS and rotates eight 16 KiB snapshots on a dedicated 128 KiB partition. It verifies the staged image before publishing its NVS reference.

On upgrade, validate the original `calendar/agenda_v1` with `tasc_agenda` before importing it. Preserve its slot numbers, UTC timestamps, titles, leads and acknowledgment bits. Keep the legacy blob intact. Once a database is committed, even an empty database takes precedence over that blob. Refuse to overwrite unknown flash space or unreadable records. The browser has separate local storage. Neither store synchronizes or encrypts personal data.

## Verification and limits

Run `pnpm firmware:calendar` in Workspace with compatible frozen QEMU builds. The [host service suite](https://github.com/tasc-run/core/blob/main/firmware/test/organizer_test.c) exercises both Core libraries with a scripted guest. The [storage suite](https://github.com/tasc-run/core/blob/main/firmware/test/organizer_store_test.c) injects interrupted writes, failed NVS commits, bad digests and unknown versions. [Guest tests](https://github.com/tasc-run/core/blob/main/examples/organizer/organizer.test.ts) exercise the installable apps.

Use trusted examples and synthetic data. There is no OS push service, guaranteed delivery while powered off, complete geographic zone map, signed publisher trust chain or cross-device sync. Measure physical wake, clock drift, GNSS, battery use, write latency and erase endurance on the [first board](https://github.com/tasc-run/core/issues/1).
