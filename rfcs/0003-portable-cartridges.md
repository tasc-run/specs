# 0003 · Launch from cartridge and take your data with you

**Draft for review · Partial virtual implementation.** [Decision 0010](../decisions/0010-virtual-cartridges.md) documents the implemented subset. [Try the two-device lab](https://sim.tasc.run/core/#cartridge-lab) with Calendar, Clock, Tasks, a portable note, an agenda, [Calculator’s private SQLite database](../decisions/0011-portable-sqlite.md), [a paged Contacts address book](../decisions/0012-portable-contacts.md) and file attachments. The remaining sections describe the broader proposal.

The current [v0 manifest](0001-cartridge-manifest.md) contains symbolic IDs only. The [v1 app package](0002-app-package.md) and [Organizer](../decisions/0009-organizer.md) keep their current contracts. This proposal does not authorize an application to open a file from a manifest.

## User story

I keep Calendar, Tasks and a project database on a cartridge. I create an appointment on my pocket device, safely eject the cartridge and insert it into a second compatible Tasc device. I can open the same application and see my saved appointment offline, without installing a copy or logging in. I decide separately whether the first device may retain the next reminder.

## Two choices

App Manager should present the source of the executable separately from where the user keeps each data set.

| Executable source | Availability |
| --- | --- |
| Cartridge | A compatible package is available while mounted. Launch reads the verified module into bounded working memory on demand. No internal installation slot is consumed. |
| Device | An explicit local install remains available after ejection. Copying the executable never implicitly copies the database. |

| Data location | Authoritative copy | After removal |
| --- | --- | --- |
| Portable | The cartridge holds the private database and files. | Close handles and clear transient content. An installed copy shows “Insert cartridge” for that data set. |
| Device | The device holds that app’s local data. | Keep the local data and owner-approved reminders. The same cartridge on another device opens that device’s independent data set. |
| Mixed | The cartridge holds portable data. The user selects individual local data classes. | Keep only the approved local items, such as a device preference or a minimal alarm. No automatic mirror of the database. |

The author declares supported combinations and storage requirements. The owner chooses among compatible options at first use. Show the choice, capacity, read-only status and the effect of ejecting **before** the first write. A missing, locked or damaged database must never appear to be a new empty database. Moving an existing database is an explicit, verified operation with rollback and a separate decision about deleting the source.

## Discovery and trust

1. A driver reports a mounted volume, media identity, write protection, capacity, stable flush and removal events. Core creates a new mount generation. Reusing the slot does not restore stale handles.
2. App Manager reads a bounded, versioned catalog from that mount. A future format must bind a package ID, revision, digest, byte extent, ABI and requirements. Reject invalid extents, duplicate IDs, overlapping entries, unsupported formats and catalog aliases outside the mounted volume. List incompatible apps with a reason. Insertion never starts code.
3. Before launch, recheck the mount generation, the selected package bytes, available capabilities and user grants. A hash checks integrity. Establishing publisher identity requires a separate trust decision. A matching name alone grants no access to an existing data set.
4. Distinguish device and cartridge entries even when their IDs match. Show both sources, versions and data locations. A newer package must never silently replace a local one. Local installation is optional. Reinsert the same trusted cartridge without reinstalling.
5. Keep device grants, device credentials and physical hardware settings local. A second device checks compatibility and requests its own permissions. Opening portable data requires an approved application identity and the selected data set, independently of access to sensors or notifications.

## Database ownership and safe removal

The SDK should expose logical data handles scoped to a mount generation, a data-set identifier and a verified application identity. Core selects the storage backend. Guests receive neither raw paths nor cross-app access. A portable Organizer database belongs to the selected profile, with separate Calendar, Clock and Tasks grants. Keep it separate from the existing system agenda unless the owner explicitly imports or moves data.

- Keep one writer for each portable database. Treat read-only media as read-only throughout the session. Do not copy data to internal flash to bypass write protection or space limits.
- A commit must be recoverable on another compatible device with the cartridge alone. Keep database pages and all recovery metadata on the same volume. Select a journaling strategy only after testing the driver’s atomicity and flush guarantees. A host-only NVS pointer cannot be the recovery authority.
- On safe eject, refuse new work, finish or roll back transactions, flush, close databases, release handles and remove the cartridge entries. Offer to keep editing if a save fails. On unexpected removal, cancel outstanding requests, clear borrowed buffers and stop dependent guests. Report unconfirmed writes and check integrity before reopening.
- Verify format version, schema version, required space and recovery support before migration. Preserve a recoverable prior version. An older reader should offer supported read-only access or explain the incompatibility. Never auto-downgrade.
- Device A must never overwrite edits made on device B from a stale cache. Remount from the cartridge’s committed generation. Concurrent editing, network sync and merge behavior are outside this draft.

## Calendars, notebooks and task lists

Keep **Install on device** in App Manager. A user can carry only the data and use a compatible local app on each device. Local installation, removal or an update must leave the selected data sets intact. A cartridge can also supply both a package and its data.

Choose storage **per collection**, independently of the executable. Use a stable collection identifier, a visible label and a location indicator. Make the save destination explicit when several writable collections are open. Names can coincide. A missing collection stays unavailable until remounted. Saving must never silently create a homonymous local collection.

| Example | On device A | On device B |
| --- | --- | --- |
| Notes installed on both devices | Keep a personal notebook locally and a work notebook on the cartridge. | Open the work notebook with Notes. Device A’s personal notes stay on A. |
| Calendar installed locally | Show a local calendar and a portable project calendar together. Keep only a chosen generic alarm on A. | Open the project calendar with its recurrence rules, time-zone semantics and reminder definitions. Choose alert permissions independently. |
| Tasks launched from cartridge | Check off an item in a portable list. | Read the completion state and add an item. Remount on A to see the updated list. |

An app can present a combined view without merging databases. Portable records include their attachments, stable IDs and links within that collection. Core must resolve references relative to the collection, including after a change of device. Device notification history, permissions and personal settings stay local by default. Local reminders refer to the collection ID, record ID and revision. Reconcile them after remount without replaying obsolete alerts.

Moving existing notes or a calendar onto a cartridge requires an explicit export or move. Show record and attachment counts and check the destination can be reopened before offering source deletion. Detect duplicates on import and allow cancellation. The current single-note storage and shared 32-slot Organizer store do not implement multiple collections. A future adapter must preserve existing data until a move is confirmed.

## Portable photo libraries and offline maps

The same cartridge can hold an app, a private database and several collections of files. A data-only cartridge should also work with a compatible app already installed on the device. Changing or uninstalling a viewer never deletes the collection.

- **Photos.** Camera can add originals to a selected album. Gallery can browse the same album with a separate read grant. An editor needs an explicit write grant to replace an original or can save a new version. Keep metadata, edits and the album index on the cartridge. Thumbnails are rebuildable. Purge any device cache on eject unless the owner explicitly keeps a local copy.
- **Offline maps.** Carry named regions with coverage, source, attribution, format, version and integrity metadata. A viewer can request a tile or a byte range without downloading or loading an entire region into RAM. A read-only cartridge can serve maps. Bookmarks, tracks and location history are separate private data sets with their own placement decisions.
- **Other files.** Use the same collection model for documents, audio or other large assets. Expose bounded streaming reads and writes through Core. A collection grant is scoped to the app, collection, operation and current mount. It never gives arbitrary filesystem access. Show the collection and requesting app on each new device before access.

Keep large originals in files and use a portable index for stable object IDs and metadata. No hard-coded mount paths or device-local database keys should be needed to find an original. Before publishing a new object, stage and verify its bytes, flush them and commit the catalog change. Keep the prior version readable until the new generation is durable. Interrupted transfers must leave either a complete prior generation or a complete new one. Recovery can discard unreferenced staging files. Reject an update before modifying the active copy if space is insufficient.

For example, take a photo on A, eject and open Gallery on B. Only the album grant is needed. A separate installed map viewer on B can use a read-only region from the same cartridge without permission to see the photos. Changes made to that album on B appear on A after remount. There is no automatic cloud account or background replication.

## Alerts, privacy and loss

Portable-only data leaves no persistent title, database, search index, recent item or alarm on the device. Cancel outstanding alarms and clear on-screen previews at ejection. In mixed mode offer an explicit choice to keep a local reminder. Default to an opaque event reference, a due instant and a generic message, with an expiry and a way to forget it. A disconnected device cannot know about a later edit on another device. Label retained reminders with the last known update and reconcile on reinsertion. Never mark an absent portable database as edited.

Storage confidentiality, unlocking on a new device, lost-cartridge recovery and backups require a separate design and real media tests. Portability does not provide a backup. Do not place device secrets in the portable catalog or assume the current unencrypted prototype is suitable for personal data.

## Validation before adoption

- Mount one synthetic cartridge on Rust and TinyGo in the simulator and local QEMU. Launch without changing the firmware, installed package inventory or app partitions.
- Create Unicode records on A. Eject, open on B with new grants, edit and return to A. Check the same logical rows, schema versions and database integrity. Confirm that the local-only data set on each device is unchanged.
- Repeat with mixed reminders, revoked grants, absent media, same-ID unrelated packages, expired handles, insufficient space, read-only media, interrupted writes, rollback and incompatible migrations. Inspect the remaining local storage for unapproved copies.
- With Notes installed on A and B, use two notebooks with the same label. Remove the cartridge mid-edit, check that the local copy was untouched and reopen the portable one on B. Repeat with calendar recurrences, due reminders, completed tasks and attachments. Uninstall and reinstall the viewer without losing either collection.
- Take a sample photo on A, open it on B and compare the original bytes. Confirm that read-only Gallery cannot overwrite it and a map viewer cannot list the album. Read a region larger than device RAM offline with bounded memory. Check attribution and image metadata on both devices.
- Interrupt a photo save and a region update during staging and catalog commit. Verify recovery on B, no partial files visible, no silent fallback to internal storage and no stale thumbnails or track history on A.
- Repeat on the actual driver before claiming safe removal or wake support. Measure startup time, memory, write amplification and recovery time.

An install-only design would consume local storage and require repeated setup. An always-portable design would tie system availability to removable media. The independent choices above accommodate both offline use cases. Catalog encoding, trust roots, storage media and recovery mechanisms are still open for review.
