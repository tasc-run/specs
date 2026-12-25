# 0008 · Shared device time, appointments and reminders

Superseded by [0009 · Installable Organizer apps and shared scheduling](0009-organizer.md) · 25 December 2026

This document records the original built-in Calendar and its legacy NVS format. Use 0009 for the current package, migration, permission and reminder contracts.

## Decision

Both [Core implementations](0002-selectable-core.md) provide the same time and agenda operations. Calendar is a system client on Home. It runs alongside the selected app. This lets Core signal reminders after leaving Calendar and keeps the agenda separate from a guest’s [private database](0007-private-sqlite.md).

## Clock

- Represent an instant in unsigned minutes since the Unix epoch. The supported Gregorian date range is 2000–2099. Zero marks an unavailable or invalid instant. Use 16 ASCII bytes for `YYYY-MM-DD HH:MM`.
- Derive automatic time from a validated receiver sample if sensor policy permits. Use host UTC when no sample is available. The labs inject synthetic data. An uninitialized serial session has no wall time until synchronization.
- Derive the offset at the appointment’s UTC instant. The offline resolver accepts signed latitude and longitude in millionths of a degree. For the six supported test areas it returns minutes east of UTC. The value 1440 requests the configured fallback. Unknown location and missing UTC are independent.
- For manual time, store the difference from the host in whole minutes and a separate offset in 15-minute steps from −720 through +840. Restore both on reboot. Never change host time or persist coordinates.
- Reject a local time that cannot round-trip through UTC at a seasonal transition. Preserve the stored UTC on a title-only edit, even if a fix disappears or the local hour occurs twice.

## Agenda

The 512-byte version-one store contains 16 slots of 32 bytes. Slots are numbered 1–16 and an unused slot contains only zeros. The first 16 bytes encode UTC. The next 14 contain a nonblank printable ASCII title padded with zeros. Byte 30 is the lead in minutes, one of 0, 10 or 60, or 255 to disable the reminder. Byte 31 records acknowledgement as 0 or 1.

Allocate the lowest free slot. Browse by UTC timestamp and then slot, wrapping at both ends. Validate the entire store before changes and preserve existing data if it fails validation. Submit a complete replacement only after confirmation and check readback before publishing the new in-memory state.

## Notifications

Select the earliest unacknowledged alarm at or before the current instant. Break ties by slot. Recompute pending alarms after synchronization, edits, acknowledgement, restart and wake. Acknowledgement persists until the appointment changes time or lead. No periodic writes are needed. Sleep defers presentation until wake. The virtual device does not schedule notifications in the host operating system.

## Verification and limits

[Try Calendar](https://sim.tasc.run/core/?app=calendar) and follow the [clock and reminder guide](https://github.com/tasc-run/core/blob/main/docs/calendar.md). Run `pnpm firmware:calendar` in Workspace with frozen images to compare the simulator and QEMU, including a GNSS change during an edit, leap day, manual clock persistence, cross-Core acknowledgement and removal.

These trusted system interfaces do not grant installable guests access to the agenda. A future guest API needs explicit read, write and notification permissions. Global zone boundaries, historical rules, recurrence, encryption, physical GNSS and RTC behavior, hardware wake and power consumption remain open.
