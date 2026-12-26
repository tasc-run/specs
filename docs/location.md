# Location sharing, distress alerts and lost devices

**Find Me cannot call 112 or alert a rescue centre.** It shares one position with a selected mesh. The satellite and device-finding systems below are separate. Tasc has no integration or certification for them.

| Goal | Who can act | Tasc status |
| --- | --- | --- |
| Share a position with a group | Someone on the same compatible radio network who receives and reads the message | [Find Me](https://github.com/tasc-run/core/tree/main/examples/find-me/) works with synthetic coordinates in the simulator and QEMU. The physical path requires a radio companion and awaits testing. |
| Alert search and rescue away from mobile coverage | A rescue coordination centre reached through a dedicated distress system | No Cospas-Sarsat transmitter. Use an appropriate approved and registered beacon independently of Tasc. |
| Test nearby device recovery | A virtual phone approved in Settings | [Tasc Link · Nearby](https://sim.tasc.run/core/?app=finder) simulates discovery and ringing in the browser and local QEMU. |
| Locate a missing T-Deck remotely | The owner using an enrolled finding network | Apple Find My and Google Find Hub are feasibility studies. Neither service is enabled. |

## Sharing one position

Find Me presents a position for review. Cancelling, losing a fix or changing coordinates before the final check prevents that pending send. The [USB bridge](https://github.com/tasc-run/core/tree/main/tools/board/mesh/) requests separate permission for a real location message and checks the fix again after the operator prompt. A serial write proves only that bytes went to the adapter. A virtual peer proves only the simulated route. Neither proves another person saw a message. Treat coordinates on the selected channel as public.

The [LILYGO T-Deck Pro](https://wiki.lilygo.cc/products/t-deck-series/t-deck-pro/) combines a GNSS receiver and SX1262 LoRa radio. The GNSS receiver obtains location and time. The onboard radio bench reads status only. The physical mesh path still uses an external Meshtastic or MeshCore companion. There is no periodic beacon or background location upload.

## Cospas-Sarsat

A personal locator beacon (PLB) is a dedicated distress transmitter. Its coded 406 MHz alert can reach satellites and be routed to rescue authorities. See [the Italian satellite station's transmitter guide](https://www.cospas-sarsat-italy.it/i-trasmettitori) and the [system overview](https://www.sarsat.noaa.gov/cospas-sarsat-system-overview/). In the EU, [112](https://digital-strategy.ec.europa.eu/en/policies/112) is the telephone emergency number.

The T-Deck can display coordinates, time, battery information when available and offline instructions. This does not give its LoRa radio the signalling, RF performance, beacon identity or type approval of a PLB. An [example Cospas-Sarsat certificate](https://oceansignal.com/wp-content/uploads/2023/09/PLB3_RLS-Cospas-Sarsat-Certificate-TAC366.pdf) identifies the specific model tested. Equipment approval and [registration of a particular beacon](https://www.cospas-sarsat-italy.it/perche-registrare-il-trasmettitore-406-mhz) serve different purposes.

For remote use, keep an appropriate approved PLB independently powered and operable even if Tasc, its battery, the cartridge or a phone fails. A future Tasc screen could hold local reminders for battery service and registration. It must not imply that an alert was transmitted or received. Never transmit a trial distress alert. Simulate Tasc workflows with fictional coordinates. For the PLB follow its manufacturer's self-test instructions and applicable national guidance. [Why live tests cause false alerts](https://www.sarsat.noaa.gov/emergency_beacon-testing/).

## Finding a lost T-Deck

### Local simulation

The optional [Tasc Find lab](https://github.com/tasc-run/find/blob/main/docs/find-network.md) adds two independently enabled repeaters and an offline queue after pairing. It uses synthetic coordinates and temporary keys. See the [international repeater guide](https://find.tasc.run/guide/) and its regional checklists.

[Find my device](https://sim.tasc.run/core/?app=finder) is a Core setting. Its two test phones are local inputs. The Nearby exercise alone exchanges no radio packets, keys, identifiers or positions. The phone slots model roles and provide no authentication. Opening the page leaves discovery off.

| Event | Observable result |
| --- | --- |
| Pair, then Request | The device identifies the requesting slot. Reject has focus. Only Allow on the device completes the association within the original 60-second window. |
| Scan, then Ring | Only the nearby owner can scan. A ring ends on local Stop, 12 seconds or scan expiry after 15 seconds, whichever comes first. |
| Move away | After 30 seconds the second phone can check for a separation warning and ring the virtual device. It cannot scan as the owner. Return cancels the alert. |
| Sleep, block sensors or enable battery saver | Pending approval is cancelled. A paired session stays paused until local Resume. |
| Forget, restart or switch device | The phone association disappears. Guest and mounted-cartridge sessions cannot enroll a device. |

The separation timer is accelerated for testing. There is no motion detection or certified unwanted-tracking protection. [Run the same scenarios](https://github.com/tasc-run/core/blob/main/docs/nearby.md) on both cores. The [Link CLI](https://github.com/tasc-run/link/blob/main/docs/index.md#find-a-simulated-device) addresses only the ordinary local QEMU monitor.

### Commercial finding networks

The [ESP32-S3](https://www.espressif.com/en/products/socs/esp32-s3) includes Bluetooth Low Energy. That makes a local prototype plausible. Joining a commercial finding network requires approval for the product. A phone app alone cannot enroll arbitrary firmware.

- **Apple Find My.** The [Find My accessory program](https://developer.apple.com/find-my/) provides the specifications through MFi. Confirm product eligibility, hardware requirements and the [MFi certification process](https://mfi.apple.com/en/how-it-works.html) before committing to a design.
- **Google Find Hub.** Follow the [embedded device partner process](https://developers.google.com/nearby/fast-pair/landing-page-find-hub). It covers proposal approval, a Model ID, firmware integration, self-tests, third-party lab certification and activation. The [accessory specification](https://developers.google.com/nearby/fast-pair/specifications/extensions/fmdn) requires unwanted-tracking protections, audible ringing and only one active finding network on a switchable product.

### Proposed behaviour, pending approval

1. Keep device recovery off by default. Put setup in Core Settings, separate from Find Me. Only the owner can enroll the device. Offer an equal choice between approved networks. Never run both at once.
2. Keep network credentials and ownership on the device. Never copy them with a cartridge, include them in debug traces or expose them to apps. A guest mounting a cartridge cannot enroll the host. Require owner removal and reset before switching or transferring ownership.
3. Make the current state visible. Support ringing, identification by a non-owner, clear disablement instructions and unwanted-tracking alerts. Verify an audible transducer is actually fitted and meets the chosen program's requirements. A connector or headphone output alone gives no such assurance. See the [V1.0 schematic](https://github.com/Xinyuan-LilyGO/T-Deck-Pro/blob/e3246046972716edd5f264a6047ba3572a851b23/hardware/T-Deckpro%20v1.0%2024-05-16/T-DeckPro%20V1.0%2024-05-16.pdf) and [V1.1 schematic](https://github.com/Xinyuan-LilyGO/T-Deck-Pro/blob/02b3e82a64926a1d9f907f3b5538a40d1e48795c/hardware/T-Deckpro%20v1.1%2025-09-15/H693%20H779%20T-DeckPro%20V1.1%2025-09-15.pdf), pages 5–6.
4. Repeat the simulated pairing, separation, reset and owner removal checks on the target board. Measure BLE reception, power draw during sleep, ring audibility, key isolation and reset behaviour. Make no off-power claim without a separately powered and tested subsystem.

Actual Bluetooth proximity remains untested. The simulator cannot provide remote location through participating phones. No partner enrollment or hardware approval has been initiated.
