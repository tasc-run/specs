# 0013 · Secure Storage for devices and portable media

Experimental · Browser simulator and local QEMU on Rust and TinyGo

## Decision

The user controls a separate random recovery secret for each device and each cartridge. A cartridge can move from A to B without sharing A's device secret. Core alone handles the storage keys. Existing plaintext profiles remain distinct. A plaintext image must never be treated as an encrypted one or silently converted in place.

Apps can require `storage.protected` at feature bit 19. Hosts must check availability against the active storage provider before exposing protected data. The feature grants no data access by itself. Package identity, selected data source, the database owner, write permission and read-only mounts still apply. Reject an update dropping an existing mandatory protection requirement. See the [Rust and Go contract](https://github.com/tasc-run/core/blob/main/sdk/secure-storage.md).

## Multiple devices

The emulators support 26 independent local profiles, A through Z. Slot labels are local identifiers. Selecting B or C never requires A's device code. The user can open a private profile and separately unlock the cartridge, or choose a guest session using only the cartridge code. In guest mode, leave all private profiles closed, keep local writes temporary, and reject attempts to replace an unreadable cartridge. Only the authenticated portable sources travel. No background sync or merging of private records is implied.

## Portable format

The encrypted file uses the usual `.tascart` extension. Decode its fields in this order.

| Bytes | Field |
| --- | --- |
| 0–9 | ASCII `TASCSEC/1` plus LF |
| 10–21 | 96-bit AES-GCM nonce |
| 22–61 | Fresh 256-bit data key wrapped under the 256-bit recovery key using AES-KW |
| 62 through the byte before the tag | Ciphertext of one complete [cartridge image](0012-portable-contacts.md) |
| Last 16 | AES-GCM authentication tag |

Additional authenticated data is the exact UTF-8 header including LF followed by `cartridge`. Browser device snapshots use `device-a` through `device-z` instead. Each save uses a fresh data key and nonce. The recovery key comes from 32 random bytes displayed as 64 hexadecimal digits. User passwords and short PINs are outside this version.

Check the envelope and size first. Authenticate before parsing or acting on inner bytes. Run the existing media, package, revision and SQLite consistency checks on the authenticated image. Refuse an unreadable input without replacing a confirmed copy. Stage only encrypted replacements and keep any persistent import backups encrypted. A stale revision can be rejected relative to the currently available history. The format does not detect rollback of the complete storage medium.

## Device boundary

The ESP-IDF firmware authenticates private values and database records. It also unwraps the cartridge key and authenticates the complete portable image before exposing any of its sources to apps. This path is shared by Rust and TinyGo. Browser profiles, firmware flash and portable media are distinct. To move data between environments, transfer the encrypted `.tascart` file.

In local QEMU, the host sends the sealed image over emulated UART. The firmware uses a temporary FAT volume in PSRAM and returns encrypted saves to the host. The host and UART remain trusted. The monitor handles recovery codes and can read unlocked data. Encryption at rest does not protect a running session from the host.

The board development build requires its own device code on a trusted UART before accepting a separate cartridge code. Guest boot is currently limited to the browser and QEMU.

On the T-Deck Pro, the [SDSPI driver](https://github.com/tasc-run/core/tree/main/firmware/drivers/cartridge) expects an existing FAT microSD card and the same encrypted bytes in `TASC.SEC` at its root. Select V1.0 or V1.1 explicitly. The driver must never format the card. Test the board revision, PSRAM, shared SPI bus, key handling, interrupted saves and recovery on [physical hardware](https://github.com/tasc-run/core/issues/1) before relying on this path.

## Reproduce

Follow the [browser walkthrough](https://docs.tasc.run/#secure-storage) with sample data. Save a contact on A, edit the same cartridge as a guest on B and C, then verify the last edit on A. Confirm that each device's private records remain unchanged.

Run `node --test` in Core. In Workspace run `pnpm firmware:test` to prepare both images, then `pnpm firmware:secure` against frozen firmware. Follow the [device and cartridge guide](https://github.com/tasc-run/core/blob/main/docs/secure-storage.md) for the UI, backup procedure, security boundary and known limitations.
