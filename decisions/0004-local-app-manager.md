# 0004 · Local App Manager

**Status** · Experimental on the ESP32-S3 QEMU target, 24 December 2026.

## Context

The [bundled Notes experiment](0003-bundled-notes.md) required a firmware build to change application code. We want an owner to try another trusted release without replacing the operating system. This decision extends the boot and trust rules in 0003 and keeps its guest interface. The [package proposal](../rfcs/0002-app-package.md) remains a draft.

## Decision

Run the same manager in both firmware images. The owner selects a local file in the monitor. After inspection and confirmation the monitor streams the approved package over UART. The device checks the ID, size, requested access, digest, revision and compatibility. Only firmware runs the app. A successful install or update starts the new guest immediately.

Keep eight slots on a 4 MiB virtual flash, including the two factory defaults. Give each slot two 68 KiB banks so the current package stays intact during an update. Each slot has a single NVS record identifying the selected bank, length, ID, digest and grant. Missing records allow factory defaults. An explicit removal record suppresses a factory default. The shared note has its own NVS key.

Write the inactive bank and read it back directly. Validate the package and instantiate the candidate while keeping the previous VM alive. Require the candidate to load the same saved bytes. Then commit and read back the slot record before switching the running VM. A restart before commit selects the earlier record. If persistence becomes uncertain, suspend edits and catalog changes until restart. A damaged installed package keeps its slot until explicit removal.

On boot prefer the ID `notes-rust`, then try other runnable slots in order. Removing the active app starts the first other runnable app. With no runnable apps, keep the manager available and the note inaccessible. A fresh install can recover the note.

## Consequences

Updates require room for both VMs and both live modules. Double banking reserves 1,114,112 bytes for app packages. The [private database regions](0007-private-sqlite.md#flash-layout-and-migration) occupy separate partitions. A package update keeps the existing database reference and resets the write grant. We accept the fixed capacity to keep the commit boundary small. Erasing the only copy in place would make an interrupted transfer destructive. Uninstallation releases the slot logically. The device image remains unencrypted.

This design assumes trusted local code and an owner-controlled console. It provides no publisher authentication, public distribution, isolation for hostile modules or hardware durability guarantee. The Rust and Go examples share one note and one experimental ABI.

## Verification

From Workspace run `pnpm app:examples` for two releases of `field-notes` and `pnpm firmware:manager` for the disposable QEMU suite. Check both cores, an interrupted upload, a damaged package, an incompatible guest, repeated or older revisions, full storage, removal of every app and reinstall. Verify a Rust install, TinyGo update, Rust removal and TinyGo restart on one shared flash. Compare the firmware partition and ELF with their starting bytes.
