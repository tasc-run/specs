# 0002 · App packages and permissions

**Draft** · Local experiment with trusted Notes apps on two cores in QEMU. Public review and hardware validation remain open.

## Motivation

A developer should be able to build a single offline file and inspect what the app wants to do before it runs. The device needs a bounded way to read that file and reduce the app's access. A [cartridge](0001-cartridge-manifest.md) still lists symbolic IDs. Reading a cartridge never locates, downloads or authorizes a package.

## Manifest

A packer takes one WebAssembly module and a UTF-8 JSON object with exactly these five fields. Reject duplicate keys, unknown fields, unsupported versions and unknown permissions. The reference CLI limits the JSON input to 4096 bytes.

```json
{
  "format": "tasc.app.v0",
  "id": "notes-rust",
  "revision": 1,
  "abi": "tasc.notes.v0",
  "permissions": ["notes.read", "notes.write"]
}
```

The ID follows the [cartridge identifier rule](0001-cartridge-manifest.md#decoded-json-rules). It starts with a lowercase ASCII letter and contains 1–32 bytes of lowercase letters, digits or single internal hyphens. Revision is an integer from 1 through 4294967295. The Notes ABI requires read access and optionally requests write access. Permissions are unique and unordered.

## Binary layout

A `.tasc` file contains a 48-byte header, one module and a 32-byte trailer. Integers use unsigned little-endian encoding. JSON field order, whitespace and source paths do not enter the file.

| Offset | Bytes | Meaning |
| ---: | ---: | --- |
| 0 | 4 | ASCII `TASC` |
| 4 | 1 | Format version 0 |
| 5 | 1 | ABI 1 for `tasc.notes.v0` |
| 6 | 1 | Requested permissions. Bit 0 means `notes.read` and bit 1 means `notes.write`. Only 1 and 3 are valid. |
| 7 | 1 | ID length |
| 8 | 4 | Module length N from 8 through 65536 |
| 12 | 4 | Revision |
| 16 | 32 | ASCII ID followed by zero padding |
| 48 | N | WebAssembly v1 module |
| 48 + N | 32 | SHA-256 of bytes 0 through 47 + N inclusive |

Reject nonzero padding, inconsistent lengths, extra bytes and mismatched digests. The entire package is at most 65616 bytes. The ABI requires the imports, exports and call contract in [decision 0003](../decisions/0003-bundled-notes.md). The reference inspector validates WebAssembly and checks names and kinds without instantiation. The firmware checks function signatures, memory and startup behavior before accepting an app.

## Device policy

A matching digest alone cannot establish publisher identity. Bundled releases use approved ID and digest pairs in the firmware build. A local owner can also authorize one specific ID and digest through the [App Manager](../decisions/0004-local-app-manager.md). The loader must verify the package against the expected identity and digest before passing the module to the interpreter. Rejecting a replacement must preserve the previous instance and note.

### Local lifecycle

- Inspect the file without running it. Show its ID, revision, byte count, requested permissions and digest. Require explicit approval before starting a transfer. Bind approval to the inspected bytes and the current device state.
- Install only an absent ID. Update only an existing ID with a strictly higher revision. An installed package can replace a bundled release. A filename change has no effect on identity or ordering.
- Verify the staged bytes and load the saved note through the candidate before committing the change. Every new installation and update starts read-only, even for an ID previously granted write access.
- Removing an app releases its slot and discards its grant. Removal survives reboot, including for built-in IDs. Keep the shared note even if no app remains. A subsequent fresh install can use any valid revision. This rule does not provide permanent rollback protection.

### Grants

For approved packages, intersect the requested permissions with the device grant. The application cannot change this grant. Only the local device controls can change it. The two built-in releases initially keep the existing editing behavior. Store each choice separately by package ID and bind it to the approved digest. A stored choice for different bytes or an unreadable record limits the current trusted app to reading. Grant updates must commit and read back before enabling writes.

| Requested | Device grant | Effective behavior |
| --- | --- | --- |
| Read | Read or read and write | Read only. Refuse an attempt to enable writes. |
| Read and write | Read | Read only. Refuse edits and deletion without disabling storage. |
| Read and write | Read and write | Read, edit and delete the shared note. |
| Any | No read grant | Refuse activation. |

All running Notes apps see the same note. A user who restricts one app can still edit the note in another authorized app. The local console is a trusted control surface. Restricting the app does not protect data from someone with direct access to that console or the unencrypted device image. Keep note data, user choices and credentials out of packages.

## Tradeoffs and validation

The fixed header permits bounded parsing on the device. An archive with multiple files could carry fonts and icons, but would need separate extraction, path and resource rules. New ABIs, publisher signatures, distribution and user-directed rollback need further decisions. There is no third-party sandbox or guarantee of compatibility with future revisions.

Use Core's `node --test test/package.test.ts` to check binary layout, digest coverage, malformed inputs and package approval. From Workspace run `pnpm app:bundle`, inspect both outputs and run `pnpm firmware:test`. The two cores must agree on access, rejected operations, note contents and persistence after an app change, reset or cold boot. Test a read-only request separately from a user revocation.
