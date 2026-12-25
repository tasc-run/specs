# 0010 · Virtual media for two independent devices

Experimental implementation · 25 December 2026

This implements a bounded subset of [RFC 0003](../rfcs/0003-portable-cartridges.md). The [v0 profile manifest](../rfcs/0001-cartridge-manifest.md) remains a separate demo. A virtual cartridge carries complete [v1 packages](../rfcs/0002-app-package.md). It can run without changing the installed inventory.

## Device and mount lifetime

Device A and Device B have independent local storage. Rust and TinyGo are alternate engines on either device. Only one device mounts the active image at a time. In the browser an exclusive Web Lock protects the mount. In QEMU the local monitor serializes requests, checks client revisions and holds a screen lock. These controls do not lock copies on other computers.

Insertion chooses the executable source for Calendar, Clock and Tasks and selects the note and [Organizer](0009-organizer.md) store independently. Each unchecked source uses its device counterpart. At least one cartridge source must be selected. A read-only flag prevents changes to portable data. An installed app keeps its slot when an identically named cartridge app is in use. Installation, removal and updates of local copies are separate decisions. QEMU requires ejection for those operations.

A fresh insertion gives no Organizer grants for portable categories or applications. The owner approves each category and release again. The device keeps its local grants and preferences. The portable note uses the existing bundled Notes access policy. Unmount closes the guest, invalidates the mount, clears transient permissions and restores local records and local reminder delivery. An absent cartridge cannot generate reminders. Unselected collections remain available from the active device.

## Transfer format

[Decision 0011](0011-portable-sqlite.md) extends this format for Calculator. The following fields describe the version 1 base image.

A `.tascart` image is at most 3 MiB including framing. It has an ASCII `TASCART/1` line, a line of 64 lowercase SHA-256 hex characters and the exact UTF-8 bytes of one JSON object. The first two lines end with LF. The digest covers the JSON bytes only. No trailing newline follows the object. Readers require a lossless round trip through JSON.parse and JSON.stringify, including member order, and reject unexpected members. Binary values use canonical padded base64.

| Field | Meaning |
| --- | --- |
| `id` | Stable lowercase UUID allocated on creation |
| `generation` | Nonnegative safe integer. Each successful data change increments the revision. |
| `apps` | Exactly `calendar`, `clock` and `tasks`. Each value contains a complete reviewed package. |
| `note` | One string of up to 512 UTF-8 bytes, with the Core control-character rules |
| `organizer` | 32 rows of 96 bytes, in slot order. Empty slots are zero-filled. No permissions or preference records travel. |
| `files` | Up to 32 entries with a unique normalized `name`, a `kind` of `photo`, `map` or `database` and base64 `data`. Up to 1.5 MiB per file within the total encoded limit. |

The [shared codec](https://github.com/tasc-run/core/blob/main/simulator/media.ts) checks lengths, fields, checksums and package pins. A checksum detects changes in transit. Authenticity depends on independent release pins in Core and the monitor. An imported file cannot extend the trust list. User files are opaque attachments with no executable permission or host paths. A SQLite attachment needs the SQLite 3 header and a plausible length. It must be a self-contained export. The reader does not import it into another app or check its schema.

The portable agenda stores logical rows. A local firmware agenda retains its own SQLite database in internal flash. This avoids transferring the device’s NVS selector, other applications’ data or device permissions.

## QEMU driver

The [bridge](https://github.com/tasc-run/core/blob/main/tools/emulator/cartridge.mjs) validates the image before transferring selected content through the existing App Manager UART. The [firmware driver](https://github.com/tasc-run/core/blob/main/firmware/main/cartridge.c) validates each selected package and data buffer, keeps the three selected executable images in RAM and starts only the foreground guest on demand. No internal installation bank is used. Attachment bytes remain in the host file area.

A transfer begins with `pm cart begin <flags>`. Bits 0 to 3 select apps, portable note, portable agenda and read-only access. Bit 4 selects Calculator history. Each file has an identifier, length and digest. Chunks contain up to 384 bytes. The package digest excludes the trailer. The data digest covers the entire note or agenda. A missing note represents an empty string. Incomplete transfers cannot mount. Abort discards staging. Mount and eject return to Home.

The firmware emits a complete changed note or agenda to the driver. Before confirming a save to the monitor, the driver checks the previous image, stages and flushes the new file, verifies its bytes, renames it and checks the published copy. An unconfirmed write blocks further edits until ejection and revalidation. A crash before confirmation can lose the in-flight change. Browser storage uses a single replacement under the mount lock and verifies readback. A browser save has the durability guarantees of browser storage only.

The active image rejects an older generation of the same ID and conflicting contents at the same generation. Exporting is a copy operation. Keep a single editing history, since a higher counter alone cannot prove ancestry. Importing a different image replaces the active one. Back up the browser image first. The monitor saves a private backup before replacement.

## Verification and limits

Run `pnpm firmware:portable` from Workspace with both frozen firmware builds. [The trace](https://github.com/tasc-run/core/blob/main/tools/emulator/portable.mjs) checks Rust A → TinyGo B → Rust A and the reverse. It also executes an edit in the browser Wasm implementation, checks a standalone SQLite attachment and compares complete flash contents around portable-only sessions.

Physical media, arbitrary guest loading, multiple simultaneous calendars, retained local reminders, live access to arbitrary private app databases, file viewers, network sync, encryption and conflict resolution remain open. No physical driver is claimed.
