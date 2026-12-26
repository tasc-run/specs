# Tasc Find · Relay interoperability kit

Build or test a forwarding node without Tasc OS, a radio, an account or Docker. This experimental kit exercises the **relay boundary**. A relay sees an opaque report and decides whether to forward it. It has no owner key and never opens a location.

[Try the browser relay](https://tasc.run/find/#relay) · [Packet format](../docs/find-network.md) · [International and regional guides](https://docs.tasc.run/find/guide/)

## Run locally

Use Node.js 22.23.4 or newer. From a checkout of this repository, run the tests without installing any packages.

```sh
node --test find/*.test.ts
```

To try your own implementation, replace the `createRelay` import in [relay.test.ts](relay.test.ts) or replay [vectors.json](vectors.json) in another language. The reference [relay.ts](relay.ts) uses no Node-specific APIs.

```ts
import { createRelay } from './find/relay.ts';
import vectors from './find/vectors.json' with { type: 'json' };

const relay = createRelay();
const packet = vectors.packets.device;
relay('enable R1', 0);                       // status R1
relay('receive 5 0 ' + packet, 0);           // forward 5 1 <same packet>
relay('receive 6 1 ' + packet, 1);           // drop policy (duplicate)
relay('disable', 2);                         // status off
```

## Replay the vectors

Start a fresh, disabled relay with an empty cache for each case. Process its steps in order. Pass the expanded `send` line and `at` (monotonic local uptime in whole seconds) to the relay. Compare its entire reply with the expanded `expect` line, including every forwarded byte.

- Replace each `{name}` in either line with the corresponding lowercase hex string from `packets`.
- For `repeat`, run the step that many times at the same uptime. Replace `{numbered}` with the zero-based iteration index encoded as 32 lowercase hex digits followed by `packets.device` from character offset 32. This fills the cache with distinct synthetic IDs.
- The device and witness samples were sealed and opened using [Link](https://github.com/tasc-run/link/blob/26e6116f518a3643df2f02399b6afd9f968a9407/src/find.ts) with synthetic data. Modified fixtures test framing and duplicate handling only. No keys are included.

## What must agree

1. The input is one printable ASCII command without LF. The serial fixture permits a trailing CR and up to 287 bytes before LF. Use `status`, `enable R1`, `enable R2` and `disable`. R1 and R2 are labels with identical rules. Disabling preserves recent IDs. A reboot clears them.
2. In `receive <age> <hops> <hex>`, both numbers are unsigned 32-bit decimal integers without leading zeros. Check envelope length, version, kind and uncompressed key prefix for witness packets against the [packet layout](../docs/find-network.md#packet-format-under-test). Reject malformed input before policy checks.
3. Refuse forwarding when disabled, when the reported age reaches 900 seconds, when two hops have already occurred or when the first 16 bytes repeat a cached ID. Cache up to 32 IDs for 900 seconds of **local uptime from acceptance**. A full cache rejects new IDs without eviction. A duplicate cannot refresh the lifetime.
4. Return `forward <age> <hops+1> <hex>` with the original age and envelope. For a second relay, change the verb to `receive` and account for any elapsed time in the age. These text lines belong to the [serial bench](https://github.com/tasc-run/core/tree/main/firmware/relay). Radio framing remains unspecified.

The operator supplies age and hop count. Passing these tests establishes agreement on synthetic forwarding cases only. Radio framing, admission, anti-tracking safeguards and real-world interoperability remain open. See the [international hardware guide](https://docs.tasc.run/find/) before choosing a board.

[Apache 2.0](../LICENSE) covers the code and tests. [CC BY 4.0](../LICENSES/CC-BY-4.0.txt) covers the guide and vectors.
