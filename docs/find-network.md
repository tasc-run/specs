# Tasc Find · Local experiment

**Status** · Tested with synthetic data, the browser and local QEMU. No radio profile or supported physical repeater has been released. This document describes the experiment and the questions a radio specification must resolve.

[Run it](https://sim.tasc.run/core/?app=finder) · [Device walkthrough](https://github.com/tasc-run/core/blob/main/docs/find-network.md) · [International setup and regional guides](find-relay.md) · [Italiano](find-relay.it.md) · [Serial bench](https://github.com/tasc-run/core/tree/main/firmware/relay)

## Implement a relay independently

Start with the [open protocol project](https://tasc.run/find/) or clone just [Specs](../find/). A repeater implementation can run on a different operating system and use its own transport. Use the [test vectors](../find/vectors.json) to check the packet bytes, expiry and forwarding decisions. Forward the envelope unchanged, increment the separate hop count and preserve elapsed age. The test harness uses UART text for those fields. It defines no over-the-air framing.

## Actors and paths

```text
A with fix ────────────────┐
A without fix → B witness ─┴─→ R1 → R2 ─┬─→ E · owner's Link
                                         └─→ G · queue → E
C opts out. D holds a different owner session.
```

A and its paired virtual phone opt into Tasc Find on the device. R1 and R2 independently start disabled. In the interactive lab each node uses the active Core's policy. The frozen QEMU test runs eight different device profiles per Core. Host software supplies the graph, sample fixes, virtual time, encrypted envelopes and queue. In the separate Tasc Node test two serial sessions actually receive and forward the envelopes. No shell command exposes an owner key.

A device fix is a claim from A's simulated session. In the absence of a fresh fix, A makes a single-use public ticket available to a direct witness. B can submit **its own** location. The path model prevents a relay from being treated as B. The protocol cannot prove where B is or whether it heard A directly. B's reported uncertainty describes its own fix. The owner's UI must keep witness and device fixes distinct. Silence never implies delivery.

## Building an independent network

A community operator should be able to run a forwarding node without a Tasc handheld, an owner key or an Internet connection. The [bench](https://github.com/tasc-run/core/tree/main/firmware/relay#uart-exercise) implements local opt-in per boot. A production node still needs a visible operating state, a reliable way to stop forwarding and a regional airtime limit. A fixed installation must not publish the operator’s coordinates by default.

A solar Find Node would listen and forward. A separate Find Gateway could connect the local network to an owner-operated service. Federation and a standalone Find Tag are design proposals. A tag would need physical controls, audible alerts, detection and safe disablement of unknown trackers. Community participation must never imply consent to share a location. A public coverage map would need a separate opt-in and must exclude sightings and private routes.

## Packet format under test

Each signal uses a fresh 16-byte random ID. The owner holds the per-ticket keys in memory and retires the ticket after the first successful open, session reset or expiry. The test beacon carries the ID and an uncompressed 65-byte P-256 public key. The sealing function stays with the simulated device.

| Offset in bytes | Field |
| --- | --- |
| 0–15 | Disposable ticket ID |
| 16 | Version 1 |
| 17 | Kind 1 for the device or 2 for a witness |
| 18–29 | AES-GCM nonce |
| 30–94, witness only | Ephemeral sender public key |
| Next 14 | Encrypted timestamp, latitude, longitude and source accuracy |
| Final 16 | Authentication tag |

The encrypted fields use big-endian unsigned seconds, two signed 32-bit coordinates in 1/100000 degree units, then unsigned 16-bit metres. [Link](https://github.com/tasc-run/link/blob/main/docs/index.md#tasc-find) binds the header as associated data. A device report is 60 bytes. A witness report is 125 bytes. The serial bench represents each byte with two lowercase hex digits. These sizes exclude radio headers.

Relays reject expired reports at 900 seconds, refuse a third hop and suppress duplicates. A Tasc Node session remembers up to 32 IDs in RAM. The [Gateway](https://github.com/tasc-run/gateway/blob/main/docs/index.md#tasc-find) holds up to eight encrypted packets. It refuses additional packets when full and removes delivered entries after acknowledgement. Clock rollback is rejected. Reconnection cannot recover a packet lost before it reached G. The lab advances time explicitly. Restarting clears the experiment.

In the prototype, the owner generates a fresh 256-bit AES key per device ticket. For a witness report, each side derives a 256-bit P-256 ECDH shared secret using the ticket and ephemeral sender keys. HKDF-SHA-256 uses the 16 raw ticket ID bytes as salt and the UTF-8 bytes of `tasc-find-witness-v1` as info to derive the 256-bit AES key. Both report types use the 12-byte nonce and authenticate the full header (30 or 95 bytes) as AES-GCM additional data. The authentication tag is 128 bits. The test clock uses unsigned whole seconds. Latitude is within ±90 degrees, longitude within ±180 and accuracy ranges from 1 to 65,535 metres. The device timestamp equals issuance time. The owner accepts witness timestamps from issuance through receipt and rejects reports at or beyond ticket expiry. Provisioning real devices remains open.

## Trust boundaries

- Anyone with the witness ticket can make a claim. A malicious early report could consume the ticket before a legitimate one. The experiment has no sender reputation, detection of forged proximity, or durable ownership recovery.
- Packet sizes, timing, IDs within a single transmission and radio metadata may be observable. Rotating application IDs alone cannot provide radio anonymity. A shared simulation process has access to synthetic inputs and role objects. The encrypted packet test does not provide process isolation.
- The serial fixture trusts the operator's hop count and age. It has no authenticated management, network admission, physical presence check or persistent replay history.
- A production design must establish consent, clock and key provisioning, revocation after loss or resale, resistance to abuse, audible safety controls and independent review. No anti-tracking certification, Apple Find My or Google Find Hub participation is implied.

## Before transmitting

A matching radio chip is insufficient. Verify exact board and module revisions, antenna path, pin mapping, oscillator, RF switch, power and recovery procedure. Agree a versioned transport profile with regional settings, framing, channel access, packet sizes, retries, congestion budget and energy measurements. Validate source → repeater → receiver with synthetic data and a negative control where the repeater is disabled.

Meshtastic [rebroadcast settings](https://meshtastic.org/docs/configuration/radio/device/) and MeshCore [channel datagrams](https://github.com/meshcore-dev/MeshCore/blob/main/docs/companion_protocol.md#6-send-channel-data-datagram) are possible transport building blocks. Neither provides automatic Tasc Find enrollment. The two meshes use distinct protocols. The Tasc [companion bridge](https://github.com/tasc-run/core/tree/main/tools/board/mesh) handles separate text experiments.

For the emergency and location-sharing boundaries, see [Location and safety](location.md).
