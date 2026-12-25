# 0005 · Device profiles and app requirements

**Status** · Experimental in the browser and local QEMU, 24 December 2026.

## Context

A board may include a radio that has no working driver yet. A device may boot without persistent storage. Applications need an answer about the current session without knowing the board name, revision, or choice of Core.

## Decision

The [driver](https://github.com/tasc-run/core/tree/main/firmware/drivers) owns the model ID, display name, revision if known, panel geometry and supported services. Version 1 describes the LILYGO T-Deck Pro family. A virtual adapter supplies only services implemented in that environment. Keep unknown hardware revisions explicit and optional components disabled until identified.

Rust and TinyGo use the same two operations on unsigned 32-bit masks.

```text
enabled = supported & ready & allowed
missing = required & ~enabled
```

A driver reports readiness when initialization succeeds. System policy can restrict this set. A failed storage startup or unconfirmed firmware write removes storage for the rest of that boot. In contrast, denying one guest permission to write leaves the storage service available to other authorized guests.

Apps declare [required and optional features](../rfcs/0002-app-package.md#device-features). Block a launch if any required service is missing. Identify missing features before confirming a transfer and validate the package again on the device. Activation of an incompatible replacement must leave the installed app and its note intact. An app can query its declared services individually with `tasc.feature`. Each data operation still needs an appropriate API and grant.

## Consequences

The [Core simulator](https://sim.tasc.run/core/) and local QEMU provide a virtual panel, keyboard, touch, [timer service](0006-event-apps.md), [device clock](0008-calendar.md) and storage when available. The QEMU clock becomes ready on synchronization. Simulated GNSS fixes remain subject to sensor policy. The [Cartridges prototype](https://sim.tasc.run/) adds a browser clock. It allows a temporary Notes draft in memory. The packaged Notes ABI requires persistent storage. The two environments keep their notes separate.

The simulated display remains 240 × 320 at one bit per pixel. A [panel adapter](https://github.com/tasc-run/core/blob/main/firmware/main/panel.md) fits this logical image to a different geometry, handles quarter turns and projects input back to logical pixels. Packing two tones in grayscale or RGB565 leaves the application color capabilities unchanged. The browser Hardware lab can simulate GNSS readiness, battery states and a Wi-Fi link. The emulators have no physical sensor or radio access. A physical implementation needs revision detection, initialization, failure handling and tests on the [reference device](https://github.com/tasc-run/core/issues/1). A new board can reuse the feature IDs and negotiation rule.

### Display capabilities

Keep panel technology, input and rendering modes independent. An e-paper panel can have touch, grayscale or color. Declare the controller in the driver and query touch separately. The [T-Deck Pro](https://wiki.lilygo.cc/products/t-deck-series/t-deck-pro/#product-parameters) profile identifies the [GDEQ031T10](https://www.good-display.com/product/959.html) and CST328. Its portrait target reports `epaper`, `monochrome` and virtual `touch`. The default adapter exposes full frames at one bit per pixel. The panel lists four gray levels. The browser lab can enable simulated region updates. After five partial updates, the next change forces a full refresh. The target does not support color. Leave physical refresh times unknown until measured.

### Power and sensor policy

**Settings → Device** exposes four cases in priority order. A feature outside the profile is unsupported. A supported feature without a working adapter is not ready. An initialized service denied by policy is blocked. All other initialized services are ready. Each guest still needs its own declaration.

Rust and TinyGo derive policy from the same manual saver and sensor switches, a battery reading, charging status and a transient sleep flag. The adapter persists only the two manual switches and verifies them after writing. A failed preference read blocks sensors. An unknown battery level cannot trigger automatic saving. A known charge at or below 10% while unplugged, manual saver or simulated sleep disables GNSS and IMU. Sleep also masks clock, timer and radios. Wake recomputes policy without overriding prior denials or restoring failed services.

The browser adds virtual `buttons` and `trackball` only when attached. A trackball swipe maps its dominant axis to navigation and a press opens the selected item. Keyboard input, buttons and touch hit areas resolve to the same Core actions. The physical key mapping, sleep current and panel refresh timings are unverified.

## Verification

Run `pnpm firmware:test` from Workspace. On each Core, exercise the guest query, an unavailable optional service, rejection of a required GNSS service, compatibility with v0 packages and preservation of the active note. Inspect the UART output of `features` and `feature gnss`. Compare it with the local monitor. Deny browser storage and confirm that Settings remains accessible when Core cannot start Notes.
